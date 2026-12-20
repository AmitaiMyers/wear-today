import { computed, ref, watch } from 'vue'
import { dressLevelFor, localDateKey, type DayEvent, type Weather } from '../domain/day'
import type { ClothingItem } from '../domain/item'
import { missingForOutfit, rankOutfits } from '../domain/outfit'
import { placeLabel } from '../domain/place'
import { currentOutfit, lastWornDates, type DayPlan } from '../domain/plan'
import { calendarConfigured, fetchTodayEvents } from '../services/calendar'
import { fetchWeather } from '../services/weather'
import { useCloset } from './useCloset'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

export function useToday() {
  const closet = useCloset()
  const now = new Date()
  const todayKey = localDateKey(now)
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)

  const planning = ref(false)
  const progress = ref('')
  const problem = ref('')
  const needsManualWeather = ref(false)
  const calendarNote = ref('')

  const placeName = computed(() => closet.state.settings.place?.name ?? '')

  // Today's forecast is shown as soon as a city is set, before any outfit can be made.
  const forecast = ref<Weather | null>(null)
  const forecastProblem = ref('')
  let forecastFor = ''
  // Watched by its label, not the object: every save reloads settings as new objects, and the same place needs no new fetch.
  watch(
    () => (closet.state.settings.place === null ? '' : placeLabel(closet.state.settings.place)),
    (key) => {
      forecast.value = null
      forecastProblem.value = ''
      const place = closet.state.settings.place
      if (place === null) return
      forecastFor = key
      fetchWeather(place)
        .then((weather) => {
          if (forecastFor === key) forecast.value = weather
        })
        .catch((error: unknown) => {
          if (forecastFor === key) forecastProblem.value = `The forecast for ${place.name} didn't load (${errorText(error)}).`
        })
    },
    { immediate: true },
  )
  const plan = computed<DayPlan | null>(() => {
    const place = closet.state.settings.place
    if (place === null) return null
    return closet.state.plans.find((p) => p.date === todayKey && p.city === placeLabel(place)) ?? null
  })
  const missing = computed(() => missingForOutfit(closet.visibleItems.value))

  /** The pieces of today's outfit that are still in the closet, in layer order. */
  const outfit = computed<{ items: ClothingItem[]; reason: string } | null>(() => {
    if (plan.value === null) return null
    const { itemIds, reason } = currentOutfit(plan.value)
    const items = itemIds.map((id) => closet.findItem(id)).filter((i): i is ClothingItem => i !== undefined)
    return { items, reason }
  })

  async function loadEvents(): Promise<DayEvent[]> {
    if (!calendarConfigured) {
      calendarNote.value = "Google Calendar isn't connected to this app yet, so I planned a casual day."
      return []
    }
    progress.value = 'Reading your Google Calendar…'
    return fetchTodayEvents(now).catch((error: unknown) => {
      calendarNote.value = `Google Calendar couldn't be read (${errorText(error)}), so I planned a casual day.`
      return []
    })
  }

  async function makePlan(manualWeather?: Weather) {
    const place = closet.state.settings.place
    if (place === null) throw new Error('Set where you are first')
    planning.value = true
    problem.value = ''
    calendarNote.value = ''

    // The calendar comes first: Google's consent window may only open straight after a tap.
    const events = await loadEvents()

    progress.value = `Checking the forecast for ${place.name}…`
    const weather =
      manualWeather ??
      forecast.value ??
      (await fetchWeather(place).catch((error: unknown) => {
        problem.value = `The forecast didn't come through (${errorText(error)}). Pick how it feels outside instead.`
        return null
      }))
    needsManualWeather.value = weather === null
    if (weather === null) {
      planning.value = false
      progress.value = ''
      return
    }

    const dress = dressLevelFor(events)
    progress.value = 'Matching colours across your closet…'
    const candidates = rankOutfits(closet.visibleItems.value, {
      weather,
      dressLevel: dress.level,
      today: todayKey,
      lastWorn: lastWornDates(closet.state.plans),
    })
    if (candidates.length === 0) throw new Error('The closet has no complete outfit yet')

    await closet.savePlan({
      date: todayKey,
      city: placeLabel(place),
      weather,
      events,
      dressLevel: dress.level,
      choices: candidates.map((c) => c.itemIds),
      reasons: candidates.map((c) => c.reason),
      choiceIndex: 0,
      worn: false,
    })
    planning.value = false
    progress.value = ''
  }

  async function swap() {
    const current = plan.value
    if (current === null) throw new Error('There is no plan to swap yet')
    const next = (current.choiceIndex + 1) % current.choices.length
    await closet.savePlan({ ...current, choiceIndex: next, worn: false })
  }

  async function wearIt() {
    const current = plan.value
    if (current === null) throw new Error('There is no plan to wear yet')
    await closet.savePlan({ ...current, worn: true })
  }

  return {
    closet,
    dateLabel,
    placeName,
    forecast,
    forecastProblem,
    plan,
    outfit,
    missing,
    planning,
    progress,
    problem,
    needsManualWeather,
    calendarNote,
    makePlan: (manual?: Weather) =>
      makePlan(manual).catch((error: unknown) => {
        planning.value = false
        progress.value = ''
        problem.value = `I couldn't plan today: ${errorText(error)}`
      }),
    swap,
    wearIt,
  }
}
