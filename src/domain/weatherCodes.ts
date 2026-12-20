// WMO weather codes, as Open-Meteo reports them, in a few everyday words.
const SUMMARIES: ReadonlyArray<[codes: readonly number[], summary: string]> = [
  [[0], 'clear sky'],
  [[1, 2], 'partly cloudy'],
  [[3], 'overcast'],
  [[45, 48], 'fog'],
  [[51, 53, 55, 56, 57], 'drizzle'],
  [[61, 63, 80, 81], 'rain'],
  [[65, 82], 'heavy rain'],
  [[66, 67], 'freezing rain'],
  [[71, 73, 75, 77, 85, 86], 'snow'],
  [[95, 96, 99], 'thunderstorms'],
]

export function weatherSummary(code: number): string {
  const match = SUMMARIES.find(([codes]) => codes.includes(code))
  if (match === undefined) throw new Error(`Unknown weather code ${code}`)
  return match[1]
}
