import { FORMALITIES, type Formality } from './item'

export interface Weather {
  summary: string
  minC: number
  maxC: number
  feelsLikeC: number
  rainChance: number // 0-100
}

export interface DayEvent {
  title: string
  time: string // "14:30", or "All day"
}

function requireNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`"${key}" must be a number`)
  return value
}

export function parseWeather(value: unknown): Weather {
  if (typeof value !== 'object' || value === null) throw new Error('Weather must be an object')
  const record = value as Record<string, unknown>
  const summary = record['summary']
  if (typeof summary !== 'string') throw new Error('"summary" must be text')
  const rainChance = requireNumber(record, 'rainChance')
  if (rainChance < 0 || rainChance > 100) throw new Error('"rainChance" must be 0-100')
  return {
    summary: summary.trim(),
    minC: requireNumber(record, 'minC'),
    maxC: requireNumber(record, 'maxC'),
    feelsLikeC: requireNumber(record, 'feelsLikeC'),
    rainChance,
  }
}

/** Ready-made conditions for when the forecast can't be fetched: the user taps the one that fits. */
export const MANUAL_WEATHER: ReadonlyArray<{ label: string; weather: Weather }> = [
  { label: 'Cold', weather: { summary: 'cold', minC: 0, maxC: 6, feelsLikeC: 3, rainChance: 0 } },
  { label: 'Cool', weather: { summary: 'cool', minC: 8, maxC: 14, feelsLikeC: 11, rainChance: 0 } },
  { label: 'Mild', weather: { summary: 'mild', minC: 14, maxC: 21, feelsLikeC: 18, rainChance: 0 } },
  { label: 'Warm', weather: { summary: 'warm', minC: 20, maxC: 27, feelsLikeC: 24, rainChance: 0 } },
  { label: 'Hot', weather: { summary: 'hot', minC: 26, maxC: 34, feelsLikeC: 31, rainChance: 0 } },
]

// Words in event titles that raise how dressed-up the day should be. Most formal wins.
const DRESS_WORDS: Record<Exclude<Formality, 'casual'>, readonly string[]> = {
  formal: ['wedding', 'interview', 'gala', 'funeral', 'ceremony', 'black tie', 'court', 'graduation'],
  smart: ['meeting', 'client', 'dinner', 'presentation', 'office', 'date', 'theatre', 'theater', 'conference', 'party', 'concert'],
}

export function dressLevelFor(events: readonly DayEvent[]): { level: Formality; because: DayEvent | null } {
  for (const level of ['formal', 'smart'] as const) {
    const match = events.find((e) => DRESS_WORDS[level].some((word) => e.title.toLowerCase().includes(word)))
    if (match) return { level, because: match }
  }
  return { level: 'casual', because: null }
}

export function formalityDistance(a: Formality, b: Formality): number {
  return Math.abs(FORMALITIES.indexOf(a) - FORMALITIES.indexOf(b))
}

/** The local calendar date, never UTC: "2026-12-20". */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function daysBetween(fromKey: string, toKey: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y!, m! - 1, d!)
  }
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86_400_000)
}
