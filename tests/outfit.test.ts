import { describe, expect, it } from 'vitest'
import { dressLevelFor, daysBetween, type Weather } from '../src/domain/day'
import { emptyDetails, type ClothingItem, type ItemDetails } from '../src/domain/item'
import { isNeutral, missingForOutfit, rankOutfits, warmthTarget, weatherNote } from '../src/domain/outfit'
import { lastWornDates, type DayPlan } from '../src/domain/plan'

function item(id: string, patch: Partial<ItemDetails>): ClothingItem {
  return { id, createdAt: 0, source: { kind: 'saved', photoId: id, labelPhotoIds: [], photoUrl: '', labelPhotoUrls: [] }, details: { ...emptyDetails(), name: id, ...patch } }
}
const cold: Weather = { summary: 'cold', minC: 2, maxC: 8, feelsLikeC: 4, rainChance: 10 }
const warm: Weather = { summary: 'warm', minC: 22, maxC: 28, feelsLikeC: 26, rainChance: 0 }

const closet = [
  item('white-tee', { category: 'top', warmth: 1, colours: [{ name: 'white', hex: '#f6f6f4' }] }),
  item('red-knit', { category: 'top', warmth: 4, colours: [{ name: 'red', hex: '#c0302b' }] }),
  item('olive-pants', { category: 'bottom', warmth: 2, colours: [{ name: 'olive', hex: '#5e634f' }] }),
  item('pink-shorts', { category: 'bottom', warmth: 1, colours: [{ name: 'pink', hex: '#e8a3b5' }] }),
  item('navy-coat', { category: 'outerwear', warmth: 5, colours: [{ name: 'navy', hex: '#1f2a44' }] }),
]
const conditions = (weather: Weather) => ({ weather, dressLevel: 'casual' as const, today: '2026-12-20', lastWorn: new Map<string, string>() })

describe('outfit rules', () => {
  it('needs a top and a bottom, or a dress', () => {
    expect(missingForOutfit([])).toEqual(['a top', 'a bottom'])
    expect(missingForOutfit([closet[0]!])).toEqual(['a bottom'])
    expect(missingForOutfit(closet)).toEqual([])
  })
  it('treats olive and navy as neutral, red as an accent', () => {
    expect(isNeutral({ name: 'olive', hex: '#5e634f' })).toBe(true)
    expect(isNeutral({ name: 'red', hex: '#c0302b' })).toBe(false)
  })
  it('asks for more warmth when it is colder', () => {
    expect(warmthTarget(4)).toBeGreaterThan(warmthTarget(26))
  })
  it('layers up for a cold day', () => {
    const best = rankOutfits(closet, conditions(cold))[0]!
    expect(best.itemIds).toContain('navy-coat')
    expect(best.itemIds).toContain('red-knit')
  })
  it('stays light on a warm day and avoids clashing accents', () => {
    const best = rankOutfits(closet, conditions(warm))[0]!
    expect(best.itemIds).not.toContain('navy-coat')
    expect(best.itemIds).toContain('white-tee')
    expect(best.itemIds.includes('red-knit') && best.itemIds.includes('pink-shorts')).toBe(false)
  })
  it('rotates away from what was worn yesterday', () => {
    const fresh = rankOutfits(closet, conditions(warm))[0]!
    const worn = rankOutfits(closet, { ...conditions(warm), lastWorn: new Map(fresh.itemIds.map((id) => [id, '2026-12-19'])) })[0]!
    expect(worn.itemIds).not.toEqual(fresh.itemIds)
  })
})

describe('day helpers', () => {
  it('reads the dress level from event titles', () => {
    expect(dressLevelFor([{ title: 'Dinner: Ebisu Yokocho', time: '18:45' }]).level).toBe('smart')
    expect(dressLevelFor([{ title: 'Job interview', time: '10:00' }]).level).toBe('formal')
    expect(dressLevelFor([{ title: 'Lunch: ramen', time: '11:30' }]).level).toBe('casual')
  })
  it('counts days between date keys', () => {
    expect(daysBetween('2026-12-19', '2026-12-21')).toBe(2)
  })
  it('takes the last worn date from worn plans only', () => {
    const plan = (date: string, worn: boolean): DayPlan => ({
      date, city: 'Tokyo', weather: warm, events: [], dressLevel: 'casual', choices: [['a', 'b']], reasons: ['r'], choiceIndex: 0, worn,
    })
    const map = lastWornDates([plan('2026-12-18', true), plan('2026-12-19', false)])
    expect(map.get('a')).toBe('2026-12-18')
  })
})

describe('weather note', () => {
  const piece = (id: string, category: 'top' | 'bottom' | 'outerwear', warmth: 1 | 2 | 3 | 4 | 5) => ({
    id,
    createdAt: 0,
    source: { kind: 'saved' as const, photoId: null, labelPhotoIds: [], photoUrl: null, labelPhotoUrls: [] },
    details: { ...emptyDetails(), category, warmth, name: id },
  })
  const rainy: Weather = { summary: 'rain', minC: 1, maxC: 6, feelsLikeC: 4, rainChance: 100 }

  it('asks for a coat on a cold rainy day when the closet has none', () => {
    expect(weatherNote([piece('tee', 'top', 1), piece('pants', 'bottom', 2)], rainy)).toContain('add a coat or jacket')
  })
  it('calls an outfit light only when it suits the day', () => {
    expect(weatherNote([piece('tee', 'top', 1), piece('pants', 'bottom', 2)], { ...rainy, rainChance: 0, feelsLikeC: 22 })).toContain('Light enough')
    expect(weatherNote([piece('Shell', 'outerwear', 2), piece('tee', 'top', 1), piece('pants', 'bottom', 2)], rainy)).toContain('light side')
  })
})
