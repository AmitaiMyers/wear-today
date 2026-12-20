// Colour helpers shared by on-device extraction, naming, and (round 3) outfit matching.

export interface Rgb {
  r: number
  g: number
  b: number
}

export interface Hsl {
  h: number // 0-360
  s: number // 0-1
  l: number // 0-1
}

const HEX_PATTERN = /^#[0-9a-f]{6}$/

export function isHex(value: string): boolean {
  return HEX_PATTERN.test(value.toLowerCase())
}

export function hexToRgb(hex: string): Rgb {
  if (!isHex(hex)) throw new Error(`Not a #rrggbb colour: "${hex}"`)
  const n = Number.parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const part = (v: number) => Math.round(v).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const sector = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
  return { h: (sector * 60 + 360) % 360, s, l }
}

/** Squared distance in RGB weighted for human perception ("redmean"). */
export function colourDistance(a: Rgb, b: Rgb): number {
  const rMean = (a.r + b.r) / 2
  const dr = a.r - b.r
  const dg = a.g - b.g
  const db = a.b - b.b
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
}

// Fashion-friendly names; the list order does not matter.
const NAMED_COLOURS: ReadonlyArray<readonly [string, string]> = [
  ['black', '#141414'],
  ['charcoal', '#3a3a3c'],
  ['grey', '#8a8f98'],
  ['light grey', '#c8c9cc'],
  ['white', '#f6f6f4'],
  ['cream', '#efe6d2'],
  ['beige', '#d6c3a3'],
  ['camel', '#b88a5a'],
  ['brown', '#6b4a33'],
  ['navy', '#1f2a44'],
  ['blue', '#2f5fb3'],
  ['light blue', '#9cc1e6'],
  ['denim', '#4a6587'],
  ['teal', '#1f6f6f'],
  ['green', '#3f7a4f'],
  ['forest green', '#2f4a36'],
  ['olive', '#5e634f'],
  ['khaki', '#a39b74'],
  ['yellow', '#e7c53c'],
  ['mustard', '#c9a23a'],
  ['orange', '#e0782f'],
  ['rust', '#a54b2a'],
  ['red', '#c0302b'],
  ['burgundy', '#6e1f2e'],
  ['pink', '#e8a3b5'],
  ['purple', '#6a4c93'],
  ['lilac', '#b9a7d6'],
]

export function nearestColourName(hex: string): string {
  const target = hexToRgb(hex)
  let best = NAMED_COLOURS[0]!
  let bestDistance = Number.POSITIVE_INFINITY
  for (const entry of NAMED_COLOURS) {
    const distance = colourDistance(target, hexToRgb(entry[1]))
    if (distance < bestDistance) {
      best = entry
      bestDistance = distance
    }
  }
  return best[0]
}

/** Blend two colours: t = 0 gives `from`, t = 1 gives `to`. */
export function mixHex(from: string, to: string, t: number): string {
  if (t < 0 || t > 1) throw new Error(`Mix amount must be 0-1, got ${t}`)
  const a = hexToRgb(from)
  const b = hexToRgb(to)
  return rgbToHex({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t })
}

/** True when dark lines read better on this colour than light ones. */
export function isLightColour(hex: string): boolean {
  return rgbToHsl(hexToRgb(hex)).l > 0.55
}
