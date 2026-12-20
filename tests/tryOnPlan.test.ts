import { describe, expect, it } from 'vitest'
import { emptyDetails, type Category, type ClothingItem } from '../src/domain/item'
import { tryOnPhotoId, tryOnSteps } from '../src/domain/tryOnPlan'

const item = (id: string, category: Category): ClothingItem => ({
  id,
  createdAt: 0,
  source: { kind: 'saved', photoId: id, labelPhotoIds: [], photoUrl: '', labelPhotoUrls: [] },
  details: { ...emptyDetails(), category },
})

describe('try-on steps', () => {
  it('puts on the top, then the bottom', () => {
    const steps = tryOnSteps([item('coat', 'outerwear'), item('tee', 'top'), item('chino', 'bottom'), item('shoe', 'shoes')])
    expect(steps.map((s) => [s.item.id, s.garment, s.model])).toEqual([
      ['tee', 'upper_body', 'viton_hd'],
      ['chino', 'lower_body', 'dress_code'],
    ])
  })

  it('puts on a dress alone', () => {
    const steps = tryOnSteps([item('dress', 'dress'), item('shoe', 'shoes')])
    expect(steps.map((s) => s.garment)).toEqual(['dresses'])
  })

  it('keys the picture by avatar and pieces', () => {
    const steps = tryOnSteps([item('tee', 'top'), item('chino', 'bottom')])
    expect(tryOnPhotoId('me1', steps)).toBe('tryon-me1-tee+chino')
  })
})
