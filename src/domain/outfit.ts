import { hexToRgb, rgbToHsl } from './colour'
import { daysBetween, formalityDistance, type Weather } from './day'
import { capitalise, type ClothingItem, type Formality, type ItemColour } from './item'

export interface Conditions {
  weather: Weather
  dressLevel: Formality
  today: string // local date key
  lastWorn: ReadonlyMap<string, string> // item id -> date key
}

export interface OutfitCandidate {
  itemIds: string[] // outerwear, top/dress, bottom, shoes order
  score: number
  reason: string
}

/** What the closet still needs before any outfit can be made, as category labels. */
export function missingForOutfit(items: readonly ClothingItem[]): string[] {
  const has = (category: string) => items.some((i) => i.details.category === category)
  if (has('dress') || (has('top') && has('bottom'))) return []
  return [!has('top') && 'a top', !has('bottom') && 'a bottom'].filter((x): x is string => x !== false)
}

const NEUTRAL_NAMES = new Set([
  'black', 'charcoal', 'grey', 'gray', 'light grey', 'white', 'cream', 'beige', 'camel',
  'brown', 'navy', 'denim', 'olive', 'khaki', 'stone', 'ivory', 'tan',
])

export function isNeutral(colour: ItemColour): boolean {
  if (NEUTRAL_NAMES.has(colour.name)) return true
  const { s, l } = rgbToHsl(hexToRgb(colour.hex))
  return s < 0.18 || l < 0.12 || l > 0.92
}

function hueGap(a: ItemColour, b: ItemColour): number {
  const gap = Math.abs(rgbToHsl(hexToRgb(a.hex)).h - rgbToHsl(hexToRgb(b.hex)).h)
  return Math.min(gap, 360 - gap)
}

/** Total layer warmth (1-5 per piece, a dress counts twice) that suits the feels-like temperature. */
export function warmthTarget(feelsLikeC: number): number {
  if (feelsLikeC >= 25) return 3
  if (feelsLikeC >= 18) return 4
  if (feelsLikeC >= 12) return 6
  if (feelsLikeC >= 6) return 8
  return 10
}

export function needsOuterwear(weather: Weather): boolean {
  return weather.feelsLikeC < 16 || weather.rainChance >= 50
}

interface ColourVerdict {
  score: number
  note: string
}

function judgeColours(items: readonly ClothingItem[]): ColourVerdict {
  const mains = items.map((i) => i.details.colours[0]).filter((c): c is ItemColour => c !== undefined)
  const accents = mains.filter((c) => !isNeutral(c))
  const [first, second] = accents
  if (first === undefined) return { score: 2, note: 'an all-neutral palette that always works' }
  if (second === undefined) return { score: 3, note: `neutrals with ${first.name} as the one accent` }
  if (accents.length > 2) return { score: -5, note: 'too many strong colours at once' }
  const gap = hueGap(first, second)
  if (gap < 35) return { score: 2, note: `${first.name} and ${second.name} sit side by side on the colour wheel` }
  if (gap > 150) return { score: 1, note: `${first.name} and ${second.name} are a bold complementary pair` }
  return { score: -3, note: `${first.name} and ${second.name} clash` }
}

function lightnessContrast(top: ClothingItem | undefined, bottom: ClothingItem | undefined): number {
  const a = top?.details.colours[0]
  const b = bottom?.details.colours[0]
  if (a === undefined || b === undefined) return 0
  return Math.abs(rgbToHsl(hexToRgb(a.hex)).l - rgbToHsl(hexToRgb(b.hex)).l)
}

/** How warm the worn layers are together; shoes and accessories don't count, a dress counts twice. */
function layerWarmth(pieces: readonly ClothingItem[]): number {
  const layers = pieces.filter((p) => p.details.category !== 'shoes' && p.details.category !== 'accessory')
  return layers.reduce((sum, p) => sum + p.details.warmth * (p.details.category === 'dress' ? 2 : 1), 0)
}

const WARMTH_SLACK = 2 // this far from the target still feels right

function score(pieces: ClothingItem[], conditions: Conditions): { score: number; colourNote: string } {
  const { weather, dressLevel, today, lastWorn } = conditions
  let total = 0

  for (const piece of pieces) {
    total += [1, -1, -4][formalityDistance(piece.details.formality, dressLevel)]!
    const worn = lastWorn.get(piece.id)
    if (worn !== undefined) {
      const ago = daysBetween(worn, today)
      if (ago <= 2) total -= 3
      else if (ago <= 6) total -= 1
    }
  }

  total -= 1.5 * Math.abs(layerWarmth(pieces) - warmthTarget(weather.feelsLikeC))

  if (needsOuterwear(weather) && !pieces.some((p) => p.details.category === 'outerwear')) total -= 3

  const colours = judgeColours(pieces.filter((p) => p.details.category !== 'shoes'))
  total += colours.score
  const top = pieces.find((p) => p.details.category === 'top')
  const bottom = pieces.find((p) => p.details.category === 'bottom')
  if (lightnessContrast(top, bottom) > 0.15) total += 1

  return { score: total, colourNote: colours.note }
}

export function weatherNote(pieces: readonly ClothingItem[], weather: Weather): string {
  const outer = pieces.find((p) => p.details.category === 'outerwear')
  const feels = `${Math.round(weather.feelsLikeC)}°`
  const gap = layerWarmth(pieces) - warmthTarget(weather.feelsLikeC)
  if (outer === undefined && needsOuterwear(weather)) {
    const why = weather.rainChance >= 50 ? `rain and a ${feels} feel` : `a ${feels} feel`
    return `With ${why}, add a coat or jacket to your closet: there's none to layer on yet.`
  }
  if (gap < -WARMTH_SLACK) return `It's on the light side for a ${feels} feel. Warmer pieces in your closet would help.`
  if (outer && weather.rainChance >= 50) return `The ${outer.details.name.toLowerCase() || 'jacket'} covers the rain and the ${feels} chill.`
  if (outer) return `The ${outer.details.name.toLowerCase() || 'jacket'} handles a ${feels} feel.`
  if (gap > WARMTH_SLACK) return `A warm pick for a ${feels} feel.`
  return `Light enough for a ${feels} day.`
}

/** Every sensible outfit from the closet, best first. */
export function rankOutfits(items: readonly ClothingItem[], conditions: Conditions, limit = 6): OutfitCandidate[] {
  const by = (category: string) => items.filter((i) => i.details.category === category)
  const tops = by('top')
  const bottoms = by('bottom')
  const outerwear = by('outerwear')
  const shoes = by('shoes')

  const bases: ClothingItem[][] = [
    ...tops.flatMap((t) => bottoms.map((b) => [t, b])),
    ...by('dress').map((d) => [d]),
  ]
  const wantsLayer = needsOuterwear(conditions.weather)
  const layerOptions: (ClothingItem | null)[] = wantsLayer && outerwear.length ? outerwear : [null, ...(conditions.weather.feelsLikeC < 20 ? outerwear : [])]
  const shoeOptions: (ClothingItem | null)[] = shoes.length ? shoes : [null]

  const candidates: OutfitCandidate[] = []
  for (const base of bases) {
    for (const layer of layerOptions) {
      for (const shoe of shoeOptions) {
        const pieces = [layer, ...base, shoe].filter((p): p is ClothingItem => p !== null)
        const { score: total, colourNote } = score(pieces, conditions)
        candidates.push({
          itemIds: pieces.map((p) => p.id),
          score: total,
          reason: `${capitalise(colourNote)}. ${weatherNote(pieces, conditions.weather)}`,
        })
      }
    }
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, limit)
}
