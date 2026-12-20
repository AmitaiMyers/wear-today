import { isHex } from './colour'

// How the drawn figure looks: chosen once in Me, used on every outfit.

export const SKIN_TONES = ['#f4d9c6', '#e8bc9a', '#cf9a72', '#a86e48', '#7c4c31', '#4d3022'] as const

export const HAIR_COLOURS: ReadonlyArray<readonly [label: string, hex: string]> = [
  ['Black', '#1c1a19'],
  ['Dark brown', '#3b2a20'],
  ['Brown', '#6b4831'],
  ['Auburn', '#8c3f22'],
  ['Blonde', '#cda86c'],
  ['Grey', '#a5a29d'],
]

export const HAIR_STYLES = ['buzz', 'short', 'curly', 'medium', 'long', 'bun'] as const
export type HairStyle = (typeof HAIR_STYLES)[number]

export const BUILDS = ['slim', 'regular', 'broad'] as const
export type Build = (typeof BUILDS)[number]

export interface Look {
  skin: string
  hair: string
  hairStyle: HairStyle
  build: Build
}

export const DEFAULT_LOOK: Look = { skin: '#cf9a72', hair: '#3b2a20', hairStyle: 'short', build: 'regular' }

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.some((entry) => entry === value)

/** A look saved in settings; null when the user has not set one up yet. */
export function parseLook(value: unknown): Look | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object') throw new Error('"look" must be an object')
  const record = value as Record<string, unknown>
  const { skin, hair, hairStyle, build } = record
  if (typeof skin !== 'string' || !isHex(skin)) throw new Error('look.skin is not #rrggbb')
  if (typeof hair !== 'string' || !isHex(hair)) throw new Error('look.hair is not #rrggbb')
  if (!isOneOf(HAIR_STYLES, hairStyle)) throw new Error(`look.hairStyle is not one of ${HAIR_STYLES.join(', ')}`)
  if (!isOneOf(BUILDS, build)) throw new Error(`look.build is not one of ${BUILDS.join(', ')}`)
  return { skin, hair, hairStyle, build }
}
