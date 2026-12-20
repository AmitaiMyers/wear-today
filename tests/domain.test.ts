import { describe, expect, it } from 'vitest'
import { hexToRgb, nearestColourName, rgbToHex, rgbToHsl } from '../src/domain/colour'
import { EXAMPLE_ITEM } from '../src/domain/example'
import { parseDetails } from '../src/domain/item'

describe('colour', () => {
  it('round-trips hex and rgb', () => {
    expect(rgbToHex(hexToRgb('#5e634f'))).toBe('#5e634f')
  })
  it('rejects malformed hex', () => {
    expect(() => hexToRgb('olive')).toThrow('#rrggbb')
  })
  it('names common garment colours', () => {
    expect(nearestColourName('#1e2a46')).toBe('navy')
    expect(nearestColourName('#606650')).toBe('olive')
    expect(nearestColourName('#fbfbfb')).toBe('white')
  })
  it('converts to hsl', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 1, l: 0.5 })
  })
})

describe('parseDetails', () => {
  it('accepts the example item', () => {
    expect(parseDetails(EXAMPLE_ITEM.details)).toEqual(EXAMPLE_ITEM.details)
  })
  it('trims text and lower-cases colours', () => {
    const parsed = parseDetails({ ...EXAMPLE_ITEM.details, name: '  Pants ', colours: [{ name: 'Olive', hex: '#5E634F' }] })
    expect(parsed.name).toBe('Pants')
    expect(parsed.colours).toEqual([{ name: 'olive', hex: '#5e634f' }])
  })
  it('fails fast on an unknown category', () => {
    expect(() => parseDetails({ ...EXAMPLE_ITEM.details, category: 'hat' })).toThrow('"category"')
  })
  it('fails fast on a missing field', () => {
    const { brand: _brand, ...rest } = EXAMPLE_ITEM.details
    expect(() => parseDetails(rest)).toThrow('"brand"')
  })
  it('fails fast on warmth out of range', () => {
    expect(() => parseDetails({ ...EXAMPLE_ITEM.details, warmth: 7 })).toThrow('"warmth"')
  })
})
