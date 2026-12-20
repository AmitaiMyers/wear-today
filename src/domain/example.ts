import pantsPhoto from '../assets/example/olive-pants.jpg'
import tagPhoto from '../assets/example/tag.jpg'
import careLabelPhoto from '../assets/example/care-label.jpg'
import type { ClothingItem } from './item'

/**
 * Amitai's own Uniqlo pants, read from the hang tag and care label photos sent on Dec 20.
 * The item picture is a drawing in the pants' olive twill, since no photo of the whole pants was sent.
 */
export const EXAMPLE_ITEM: ClothingItem = {
  id: 'example-uniqlo-olive-pants',
  createdAt: 0,
  source: { kind: 'example', photoUrl: pantsPhoto, labelPhotoUrls: [tagPhoto, careLabelPhoto] },
  details: {
    name: 'Stretch easy ankle pants',
    category: 'bottom',
    subtype: 'ankle pants',
    colours: [{ name: 'olive', hex: '#5e634f' }],
    pattern: 'textured',
    material: '97% cotton, 3% polyurethane (pockets 65% polyester, 35% cotton)',
    warmth: 2,
    formality: 'casual',
    brand: 'Uniqlo',
    size: 'M',
    fit: 'Waist 76–84 cm',
    care: '',
    productCode: '372-486467 · colour 57',
    price: '¥2,990',
    madeIn: 'India',
  },
}
