/** Where the user is, as found by the forecast's place search. */
export interface Place {
  name: string
  region: string // country, or "Region, Country"; '' when unknown
  latitude: number
  longitude: number
}

export function placeLabel(place: Place): string {
  return place.region ? `${place.name}, ${place.region}` : place.name
}

export function parsePlace(value: unknown): Place {
  if (typeof value !== 'object' || value === null) throw new Error('Place must be an object')
  const { name, region, latitude, longitude } = value as Record<string, unknown>
  if (typeof name !== 'string' || typeof region !== 'string') throw new Error('Place must have a name and region')
  if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) throw new Error('Place latitude is out of range')
  if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) throw new Error('Place longitude is out of range')
  return { name, region, latitude, longitude }
}
