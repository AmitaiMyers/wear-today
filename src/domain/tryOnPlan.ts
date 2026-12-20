import type { ClothingItem } from './item'

export type GarmentType = 'upper_body' | 'lower_body' | 'dresses'

export interface TryOnStep {
  item: ClothingItem
  garment: GarmentType
  // Leffa's VITON-HD model is best for tops; its DressCode model also covers bottoms and dresses.
  model: 'viton_hd' | 'dress_code'
}

/**
 * Which pieces of an outfit the try-on model puts on the person, in order: a dress alone,
 * or the top then the bottom. Shoes and accessories are left out: the model can't draw them,
 * and outerwear stays beside the picture, since an open jacket over a top is beyond it.
 */
export function tryOnSteps(outfit: readonly ClothingItem[]): TryOnStep[] {
  // Items added without a photo have nothing to show the model, so they stay out of the picture.
  const find = (category: ClothingItem['details']['category']) =>
    outfit.find((i) => i.details.category === category && i.source.photoUrl !== null)
  const dress = find('dress')
  if (dress !== undefined) return [{ item: dress, garment: 'dresses', model: 'dress_code' }]
  const top = find('top') ?? find('outerwear')
  const bottom = find('bottom')
  const steps: TryOnStep[] = []
  if (top !== undefined) steps.push({ item: top, garment: 'upper_body', model: 'viton_hd' })
  if (bottom !== undefined) steps.push({ item: bottom, garment: 'lower_body', model: 'dress_code' })
  return steps
}

/** The id the try-on picture is kept under, so the same avatar in the same outfit is drawn only once. */
export function tryOnPhotoId(avatarPhotoId: string, steps: readonly TryOnStep[]): string {
  return `${tryOnPrefix(avatarPhotoId)}${steps.map((s) => s.item.id).join('+')}`
}

export function tryOnPrefix(avatarPhotoId: string): string {
  return `tryon-${avatarPhotoId}-`
}
