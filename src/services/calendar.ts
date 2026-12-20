import type { DayEvent } from '../domain/day'

// The OAuth client ID is public (it is in every Google sign-in page), so it is built into the app.
// It comes from the GOOGLE_CLIENT_ID repository variable when GitHub Actions builds the site.
const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
const SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly'
const GIS_SCRIPT = 'https://accounts.google.com/gsi/client'
const EVENTS = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'

interface TokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

interface TokenClient {
  requestAccessToken(options?: { prompt?: string }): void
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string
            scope: string
            callback: (response: TokenResponse) => void
            error_callback?: (error: { type: string }) => void
          }): TokenClient
        }
      }
    }
  }
}

export const calendarConfigured = CLIENT_ID !== ''

let scriptLoad: Promise<void> | null = null
let token: { value: string; expiresAt: number } | null = null
const TOKEN_LIFETIME_MS = 50 * 60 * 1000 // Google's tokens last an hour; renew a little early

/** Loads Google's sign-in script early, so the consent window opens straight from the tap that plans the day. */
export function loadGoogleScript(): Promise<void> {
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google sign-in did not load'))
    document.head.append(script)
  })
  return scriptLoad
}

/** Asks Google for a read-only calendar token. The first time, Google shows its own consent window. */
async function accessToken(): Promise<string> {
  if (token !== null && token.expiresAt > Date.now()) return token.value
  await loadGoogleScript()
  const oauth = window.google?.accounts.oauth2
  if (oauth === undefined) throw new Error('Google sign-in did not start')
  const value = await new Promise<string>((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (response.access_token) resolve(response.access_token)
        else reject(new Error(response.error_description ?? response.error ?? 'Google gave no access'))
      },
      error_callback: (error) => reject(new Error(error.type === 'popup_closed' ? 'the Google window was closed' : `Google sign-in failed (${error.type})`)),
    })
    client.requestAccessToken({ prompt: '' })
  })
  token = { value, expiresAt: Date.now() + TOKEN_LIFETIME_MS }
  return value
}

interface RawEvent {
  summary?: string
  start?: { dateTime?: string; date?: string }
  status?: string
}

function toDayEvent(raw: RawEvent): DayEvent {
  const title = raw.summary ?? 'Busy'
  const start = raw.start?.dateTime
  if (start === undefined) return { title, time: 'All day' }
  return { title, time: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(start)) }
}

/** Today's events from the user's primary Google Calendar, read straight from Google on this phone. */
export async function fetchTodayEvents(day: Date): Promise<DayEvent[]> {
  if (!calendarConfigured) throw new Error('Google Calendar is not set up for this app yet')
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate())
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  const url = new URL(EVENTS)
  url.searchParams.set('timeMin', start.toISOString())
  url.searchParams.set('timeMax', end.toISOString())
  url.searchParams.set('singleEvents', 'true')
  url.searchParams.set('orderBy', 'startTime')
  url.searchParams.set('maxResults', '20')
  const response = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } })
  if (response.status === 401) token = null
  if (!response.ok) throw new Error(`Google Calendar answered ${response.status}`)
  const body = (await response.json()) as { items?: RawEvent[] }
  if (!Array.isArray(body.items)) throw new Error('Google Calendar sent events in an unexpected shape')
  return body.items.filter((e) => e.status !== 'cancelled').map(toDayEvent)
}
