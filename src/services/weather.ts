import type { Weather } from '../domain/day'
import type { Place } from '../domain/place'
import { weatherSummary } from '../domain/weatherCodes'

// Open-Meteo is free for personal use and needs no key.
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST = 'https://api.open-meteo.com/v1/forecast'

async function getJson(url: URL): Promise<Record<string, unknown>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url.host} answered ${response.status}`)
  return (await response.json()) as Record<string, unknown>
}

interface GeoResult {
  name: string
  latitude: number
  longitude: number
  country?: string
  admin1?: string
}

/** Places matching what the user typed, best match first. */
export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL(GEOCODING)
  url.searchParams.set('name', query)
  url.searchParams.set('count', '5')
  url.searchParams.set('language', 'en')
  const results = (await getJson(url))['results'] ?? []
  if (!Array.isArray(results)) throw new Error('The place search answered in an unexpected shape')
  return (results as GeoResult[]).map((r) => ({
    name: r.name,
    region: [r.admin1, r.country].filter((part) => part !== undefined && part !== r.name).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

function firstNumber(daily: Record<string, unknown>, key: string): number {
  const list = daily[key]
  if (!Array.isArray(list) || typeof list[0] !== 'number') throw new Error(`The forecast has no "${key}"`)
  return list[0]
}

/** Today's forecast for the place, in the place's own time zone. */
export async function fetchWeather(place: Place): Promise<Weather> {
  const url = new URL(FORECAST)
  url.searchParams.set('latitude', String(place.latitude))
  url.searchParams.set('longitude', String(place.longitude))
  url.searchParams.set('daily', 'weather_code,temperature_2m_min,temperature_2m_max,apparent_temperature_max,precipitation_probability_max')
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '1')
  const daily = (await getJson(url))['daily']
  if (typeof daily !== 'object' || daily === null) throw new Error('The forecast has no daily data')
  const record = daily as Record<string, unknown>
  return {
    summary: weatherSummary(firstNumber(record, 'weather_code')),
    minC: firstNumber(record, 'temperature_2m_min'),
    maxC: firstNumber(record, 'temperature_2m_max'),
    feelsLikeC: firstNumber(record, 'apparent_temperature_max'),
    rainChance: firstNumber(record, 'precipitation_probability_max'),
  }
}
