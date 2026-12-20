import { parseWeather, type DayEvent, type Weather } from './day'
import { FORMALITIES, type Formality } from './item'

/** One morning's outfit plan, saved so reopening the app costs nothing and "Wearing it" can be logged. */
export interface DayPlan {
  date: string
  city: string
  weather: Weather
  events: readonly DayEvent[]
  dressLevel: Formality
  choices: readonly (readonly string[])[] // ranked outfits, as item ids
  reasons: readonly string[] // one per choice
  choiceIndex: number
  worn: boolean
}

export function currentOutfit(plan: DayPlan): { itemIds: readonly string[]; reason: string } {
  const itemIds = plan.choices[plan.choiceIndex]
  const reason = plan.reasons[plan.choiceIndex]
  if (itemIds === undefined || reason === undefined) throw new Error(`Plan for ${plan.date} has no choice ${plan.choiceIndex}`)
  return { itemIds, reason }
}

/** Item id -> last date it was worn, from saved plans. */
export function lastWornDates(plans: readonly DayPlan[]): Map<string, string> {
  const map = new Map<string, string>()
  const worn = plans.filter((p) => p.worn).sort((a, b) => a.date.localeCompare(b.date))
  for (const plan of worn) for (const id of currentOutfit(plan).itemIds) map.set(id, plan.date)
  return map
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string')
}

export function parsePlan(value: Record<string, unknown>): DayPlan {
  const { date, city, events, dressLevel, choices, reasons, choiceIndex, worn } = value
  if (typeof date !== 'string' || typeof city !== 'string') throw new Error('Plan is missing its date or city')
  if (!Array.isArray(events)) throw new Error('Plan events must be a list')
  if (!FORMALITIES.includes(dressLevel as Formality)) throw new Error('Plan has an unknown dress level')
  if (!Array.isArray(choices) || !choices.every(isStringList)) throw new Error('Plan choices are broken')
  if (!isStringList(reasons) || reasons.length !== choices.length) throw new Error('Plan reasons are broken')
  if (typeof choiceIndex !== 'number' || choiceIndex < 0 || choiceIndex >= choices.length) throw new Error('Plan choice is out of range')
  if (typeof worn !== 'boolean') throw new Error('Plan "worn" must be true or false')
  return {
    date,
    city,
    weather: parseWeather(value['weather']),
    events: events.map((e) => {
      const { title, time } = e as Record<string, unknown>
      if (typeof title !== 'string' || typeof time !== 'string') throw new Error('Plan event is broken')
      return { title, time }
    }),
    dressLevel: dressLevel as Formality,
    choices,
    reasons,
    choiceIndex,
    worn,
  }
}
