import { describe, expect, it } from 'vitest'
import { bottomKind, dressFigure, outerKind, shoeKind, topKind, NO_COLOUR, EMPTY_FIGURE } from '../src/domain/garment'
import { emptyDetails, type ClothingItem, type ItemDetails } from '../src/domain/item'
import { DEFAULT_LOOK, parseLook } from '../src/domain/look'
import { drawFigure } from '../src/drawing/figure'

const details = (over: Partial<ItemDetails>): ItemDetails => ({ ...emptyDetails(), ...over })
const item = (id: string, over: Partial<ItemDetails>): ClothingItem =>
  ({ id, details: details(over), source: { kind: 'saved', photoId: id, labelPhotoIds: [] }, createdAt: 0 }) as ClothingItem

describe('garment kinds', () => {
  it('reads tops from their type and name', () => {
    expect(topKind(details({ category: 'top', subtype: 'oxford shirt' }))).toBe('shirt')
    expect(topKind(details({ category: 'top', subtype: 'T-shirt' }))).toBe('tee')
    expect(topKind(details({ category: 'top', name: 'Grey sweatshirt' }))).toBe('hoodie')
    expect(topKind(details({ category: 'top', subtype: 'crew neck knit' }))).toBe('sweater')
    expect(topKind(details({ category: 'top', subtype: '', warmth: 4 }))).toBe('sweater')
  })
  it('reads bottoms, outerwear and shoes', () => {
    expect(bottomKind(details({ subtype: 'Stretch easy ankle pants' }))).toBe('cropped')
    expect(bottomKind(details({ subtype: 'straight jeans' }))).toBe('jeans')
    expect(bottomKind(details({ subtype: 'chino shorts' }))).toBe('shorts')
    expect(outerKind(details({ subtype: 'wool overcoat' }))).toBe('coat')
    expect(outerKind(details({ subtype: 'bomber' }))).toBe('jacket')
    expect(shoeKind(details({ subtype: 'chelsea boots' }))).toBe('boots')
    expect(shoeKind(details({ subtype: '', formality: 'formal' }))).toBe('smart')
  })
  it('dresses one item per category, with its first two colours', () => {
    const figure = dressFigure([
      item('a', { category: 'top', subtype: 'tee', colours: [{ name: 'navy', hex: '#1f2a44' }, { name: 'white', hex: '#ffffff' }], pattern: 'striped' }),
      item('b', { category: 'bottom', subtype: 'jeans', colours: [] }),
      item('c', { category: 'accessory', subtype: 'scarf' }),
    ])
    expect(figure.top).toEqual({ kind: 'tee', colour: '#1f2a44', accent: '#ffffff', pattern: 'striped' })
    expect(figure.bottom?.colour).toBe(NO_COLOUR)
    expect(figure.outer).toBeNull()
  })
})

describe('look', () => {
  it('parses a saved look and treats a missing one as not set up', () => {
    expect(parseLook(undefined)).toBeNull()
    expect(parseLook({ ...DEFAULT_LOOK })).toEqual(DEFAULT_LOOK)
    expect(() => parseLook({ ...DEFAULT_LOOK, build: 'tall' })).toThrow(/build/)
  })
})

describe('drawing', () => {
  it('draws a complete SVG with ids unique to each figure', () => {
    const svg = drawFigure(DEFAULT_LOOK, EMPTY_FIGURE, 'x1')
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('id="x1-shade"')
    expect(svg).not.toContain('NaN')
  })
})
