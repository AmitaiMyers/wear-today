import { isHex } from './colour'

export const CATEGORIES = ['top', 'bottom', 'outerwear', 'dress', 'shoes', 'accessory'] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  top: 'Tops',
  bottom: 'Bottoms',
  outerwear: 'Outerwear',
  dress: 'Dresses',
  shoes: 'Shoes',
  accessory: 'Accessories',
}

export const FORMALITIES = ['casual', 'smart', 'formal'] as const
export type Formality = (typeof FORMALITIES)[number]

export const FORMALITY_LABELS: Record<Formality, string> = {
  casual: 'Casual',
  smart: 'Smart casual',
  formal: 'Formal',
}

export const PATTERNS = ['solid', 'striped', 'checked', 'printed', 'textured', 'other'] as const
export type Pattern = (typeof PATTERNS)[number]

export const WARMTH_LEVELS = [1, 2, 3, 4, 5] as const
export type Warmth = (typeof WARMTH_LEVELS)[number]

export interface ItemColour {
  name: string
  hex: string
}

/** Everything describing a garment, as read from its photos or typed by the user. */
export interface ItemDetails {
  name: string
  category: Category
  subtype: string
  colours: ItemColour[]
  pattern: Pattern
  material: string
  warmth: Warmth
  formality: Formality
  brand: string
  size: string
  fit: string
  care: string
  productCode: string
  price: string
  madeIn: string
}

/**
 * Where an item's photos live: saved on this device, or bundled with the app (the example). URLs are ready to show.
 * An item added by hand has no photo (null) and is shown as a drawing in its colours.
 */
export type ItemSource =
  | { kind: 'saved'; photoId: string | null; labelPhotoIds: string[]; photoUrl: string | null; labelPhotoUrls: string[] }
  | { kind: 'example'; photoUrl: string; labelPhotoUrls: string[] }

export interface ClothingItem {
  id: string
  details: ItemDetails
  source: ItemSource
  createdAt: number
}

export function emptyDetails(): ItemDetails {
  return {
    name: '',
    category: 'top',
    subtype: '',
    colours: [],
    pattern: 'solid',
    material: '',
    warmth: 3,
    formality: 'casual',
    brand: '',
    size: '',
    fit: '',
    care: '',
    productCode: '',
    price: '',
    madeIn: '',
  }
}

export function cloneDetails(details: ItemDetails): ItemDetails {
  return { ...details, colours: details.colours.map((c) => ({ ...c })) }
}

/** A short line for tiles and screen readers, e.g. "Olive ankle pants". */
export function describeItem(details: ItemDetails): string {
  const firstColour = details.colours[0]
  const label = details.name || details.subtype || CATEGORY_LABELS[details.category]
  return firstColour ? `${capitalise(firstColour.name)} · ${label}` : label
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// ---- Validation: data from storage and from photo reading is untrusted, so check it before use. ----

const STRING_FIELDS = [
  'name',
  'subtype',
  'material',
  'brand',
  'size',
  'fit',
  'care',
  'productCode',
  'price',
  'madeIn',
] as const

function requireRecord(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${what} must be an object`)
  }
  return value as Record<string, unknown>
}

function requireString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  if (typeof value !== 'string') throw new Error(`"${key}" must be text`)
  return value.trim()
}

function requireOneOf<T extends string | number>(value: unknown, allowed: readonly T[], key: string): T {
  if (!allowed.includes(value as T)) throw new Error(`"${key}" must be one of ${allowed.join(', ')}`)
  return value as T
}

function parseColours(value: unknown): ItemColour[] {
  if (!Array.isArray(value)) throw new Error('"colours" must be a list')
  return value.map((entry, index) => {
    const record = requireRecord(entry, `colours[${index}]`)
    const hex = requireString(record, 'hex').toLowerCase()
    if (!isHex(hex)) throw new Error(`colours[${index}].hex is not #rrggbb`)
    return { name: requireString(record, 'name').toLowerCase(), hex }
  })
}

export function parseDetails(value: unknown): ItemDetails {
  const record = requireRecord(value, 'Item details')
  const strings = Object.fromEntries(STRING_FIELDS.map((key) => [key, requireString(record, key)])) as Record<
    (typeof STRING_FIELDS)[number],
    string
  >
  return {
    ...strings,
    category: requireOneOf(record['category'], CATEGORIES, 'category'),
    colours: parseColours(record['colours']),
    pattern: requireOneOf(record['pattern'], PATTERNS, 'pattern'),
    warmth: requireOneOf(record['warmth'], WARMTH_LEVELS, 'warmth'),
    formality: requireOneOf(record['formality'], FORMALITIES, 'formality'),
  }
}
