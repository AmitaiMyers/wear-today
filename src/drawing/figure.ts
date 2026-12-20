import type { DressedFigure, Garment } from '../domain/garment'
import type { Pattern } from '../domain/item'
import type { Look } from '../domain/look'
import { CX, VIEW } from './geometry'
import { PROPORTIONS, Y } from './body'
import { drawBottom, drawDress, drawOuter, drawShoes, drawTop } from './garments'
import { feet, hairBehind, hairOver, hands, head, skin } from './person'
import { paintFor, type Art, type Paint } from './svg'

// Puts the person and the outfit together as one SVG, back to front.

/** Plain pieces for an empty slot, so the figure is never undressed. */
export const BASICS = {
  top: { kind: 'tee', colour: '#e9e5de', accent: null, pattern: 'solid' },
  bottom: { kind: 'trousers', colour: '#4b4945', accent: null, pattern: 'solid' },
} as const satisfies { top: Garment<'tee'>; bottom: Garment<'trousers'> }

function patternDef(id: string, pattern: Pattern, kind: string, paint: Paint): string | null {
  const open = (size: number) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}">`
  if (pattern === 'striped') return `${open(9)}<rect width="9" height="3.2" fill="${paint.accent}"/></pattern>`
  if (pattern === 'checked')
    return `${open(14)}<rect width="14" height="4" fill="${paint.accent}" opacity=".45"/><rect width="4" height="14" fill="${paint.accent}" opacity=".45"/></pattern>`
  if (pattern === 'printed') return `${open(11)}<circle cx="3" cy="3" r="1.7" fill="${paint.accent}"/><circle cx="8.5" cy="8.5" r="1.3" fill="${paint.accent}"/></pattern>`
  if (pattern === 'textured' || kind === 'jeans')
    return `${open(5)}<path d="M0 5 L5 0" stroke="${paint.line}" stroke-width=".7" opacity=".45"/></pattern>`
  return null
}

export function drawFigure(look: Look, dressed: DressedFigure, uid: string): string {
  const p = PROPORTIONS[look.build]
  const defs: string[] = []
  const shade = `${uid}-shade`
  let layerCount = 0

  /** Fills the art's shapes, shades them as one surface, adds its pattern, then its details. */
  function layer(art: Art, fill: string, pattern: string | null): string {
    if (art.shapes.length === 0) return art.details
    const clip = `${uid}-clip${layerCount++}`
    defs.push(`<clipPath id="${clip}">${art.shapes.join('')}</clipPath>`)
    const cover = (paintRef: string) => `<rect width="${VIEW.width}" height="${VIEW.height}" fill="url(#${paintRef})" clip-path="url(#${clip})"/>`
    return `<g fill="${fill}">${art.shapes.join('')}</g>${pattern === null ? '' : cover(pattern)}${cover(shade)}${art.details}`
  }

  function wear<K extends string>(garment: Garment<K>, draw: (paint: Paint) => Art): string {
    const paint = paintFor(garment.colour, garment.accent)
    const id = `${uid}-pattern${layerCount}`
    const pattern = patternDef(id, garment.pattern, garment.kind, paint)
    if (pattern !== null) defs.push(pattern)
    return layer(draw(paint), garment.colour, pattern === null ? null : id)
  }

  const dress = dressed.dress
  const top = dress === null ? (dressed.top ?? BASICS.top) : null
  const bottom = dress === null ? (dressed.bottom ?? BASICS.bottom) : null
  const shoes = dressed.shoes
  const outer = dressed.outer
  const showFeet = shoes === null || shoes.kind === 'sandals'

  const body = [
    layer(hairBehind(look), look.hair, null),
    layer(skin(look), look.skin, null),
    showFeet ? layer(feet(look), look.skin, null) : '',
    shoes === null ? '' : wear(shoes, (paint) => drawShoes(shoes, p, paint)),
    bottom === null ? '' : wear(bottom, (paint) => drawBottom(bottom, p, paint)),
    top === null ? '' : wear(top, (paint) => drawTop(top, p, paint)),
    dress === null ? '' : wear(dress, (paint) => drawDress(dress, p, paint)),
    outer === null ? '' : wear(outer, (paint) => drawOuter(outer, p, paint)),
    layer(hands(look), look.skin, null),
    layer(head(), look.skin, null),
    layer(hairOver(look), look.hair, null),
  ].join('')

  const ground = `<ellipse cx="${CX}" cy="${Y.ground}" rx="62" ry="8" fill="url(#${uid}-ground)"/>`
  const lighting =
    `<linearGradient id="${shade}" gradientUnits="userSpaceOnUse" x1="${CX - 60}" y1="0" x2="${CX + 60}" y2="0">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset=".58" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient>` +
    `<radialGradient id="${uid}-ground"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" width="100%" height="100%"><defs>${lighting}${defs.join('')}</defs>${ground}${body}</svg>`
}
