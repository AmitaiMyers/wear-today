import { isLightColour, mixHex } from '../domain/colour'
import { at, mirror, path, xy, type Pt } from './geometry'

// SVG element strings shared by the body and garment drawings.

/** The colours one garment is drawn with. */
export interface Paint {
  fill: string
  line: string // seams, folds and edges
  accent: string // stripes, checks and prints
}

export function paintFor(colour: string, accent: string | null): Paint {
  const light = isLightColour(colour)
  const line = light ? mixHex(colour, '#000000', 0.32) : mixHex(colour, '#ffffff', 0.24)
  const fallbackAccent = light ? mixHex(colour, '#000000', 0.38) : mixHex(colour, '#ffffff', 0.5)
  return { fill: colour, line, accent: accent ?? fallbackAccent }
}

/** One drawn piece: the outlines that take the garment's colour, then its seams and details on top. */
export interface Art {
  shapes: string[] // bare elements (path, circle, ellipse); the layer fills them
  details: string
}

export const shapeEl = (d: string) => `<path d="${d}"/>`

export function stroke(d: string, colour: string, width: number, opacity = 1, dash = ''): string {
  const dashing = dash === '' ? '' : ` stroke-dasharray="${dash}"`
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"${dashing}/>`
}

export const line = (points: readonly Pt[], colour: string, width: number, opacity = 1, dash = '') =>
  stroke(path(points), colour, width, opacity, dash)

/** The same line on both sides of the figure. */
export const pairOfLines = (points: readonly Pt[], colour: string, width: number, opacity = 1, dash = '') =>
  line(points, colour, width, opacity, dash) + line(points.map(mirror), colour, width, opacity, dash)

export const dot = (p: Pt, radius: number, colour: string, opacity = 1) =>
  `<circle cx="${xy(p).split(' ')[0]}" cy="${xy(p).split(' ')[1]}" r="${radius}" fill="${colour}" opacity="${opacity}"/>`

/** A curve from a to b that sags down to the given y at the centre, like a neckline or a hem. */
export const sag = (a: Pt, b: Pt, y: number) => `M ${xy(a)} Q ${xy({ x: (a.x + b.x) / 2, y })} ${xy(b)}`

export const first = <T>(list: readonly T[]) => at(list, 0)
export const last = <T>(list: readonly T[]) => at(list, list.length - 1)
