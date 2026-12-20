import type { ClothingItem, ItemDetails, Pattern } from './item'

// Which drawing each closet item gets on the figure, read from its category, type and name.

export type TopKind = 'tee' | 'shirt' | 'sweater' | 'hoodie'
export type BottomKind = 'trousers' | 'jeans' | 'cropped' | 'wide' | 'shorts' | 'skirt'
export type OuterKind = 'jacket' | 'blazer' | 'coat'
export type ShoeKind = 'sneakers' | 'boots' | 'smart' | 'sandals'
export type DressKind = 'dress'

export interface Garment<K extends string> {
  kind: K
  colour: string
  accent: string | null // the second colour, used for stripes, checks and prints
  pattern: Pattern
}

/** Everything the figure wears. Empty slots are drawn as plain basics. */
export interface DressedFigure {
  top: Garment<TopKind> | null
  bottom: Garment<BottomKind> | null
  dress: Garment<DressKind> | null
  outer: Garment<OuterKind> | null
  shoes: Garment<ShoeKind> | null
}

export const EMPTY_FIGURE: DressedFigure = { top: null, bottom: null, dress: null, outer: null, shoes: null }

/** Items saved without a colour are drawn in this neutral. */
export const NO_COLOUR = '#9a968f'

const mentions = (text: string, words: readonly string[]) => words.some((word) => text.includes(word))
const describe = (details: ItemDetails) => `${details.subtype} ${details.name}`.toLowerCase()

export function topKind(details: ItemDetails): TopKind {
  const text = describe(details)
  if (mentions(text, ['hood', 'sweatshirt'])) return 'hoodie'
  if (mentions(text, ['t-shirt', 'tshirt', 'tee', 'tank', 'polo'])) return 'tee'
  if (mentions(text, ['shirt', 'blouse', 'oxford', 'flannel', 'button'])) return 'shirt'
  if (mentions(text, ['sweater', 'knit', 'jumper', 'pullover', 'cardigan', 'merino', 'cashmere'])) return 'sweater'
  return details.warmth >= 3 ? 'sweater' : 'tee'
}

export function bottomKind(details: ItemDetails): BottomKind {
  const text = describe(details)
  if (mentions(text, ['short'])) return 'shorts'
  if (mentions(text, ['skirt'])) return 'skirt'
  if (mentions(text, ['jean', 'denim'])) return 'jeans'
  if (mentions(text, ['wide', 'palazzo', 'culotte'])) return 'wide'
  if (mentions(text, ['ankle', 'crop'])) return 'cropped'
  return 'trousers'
}

export function outerKind(details: ItemDetails): OuterKind {
  const text = describe(details)
  if (mentions(text, ['coat', 'parka', 'trench'])) return 'coat'
  if (mentions(text, ['blazer', 'suit'])) return 'blazer'
  return 'jacket'
}

export function shoeKind(details: ItemDetails): ShoeKind {
  const text = describe(details)
  if (mentions(text, ['boot'])) return 'boots'
  if (mentions(text, ['sandal', 'slide', 'flip'])) return 'sandals'
  if (mentions(text, ['sneaker', 'trainer', 'running'])) return 'sneakers'
  if (mentions(text, ['loafer', 'oxford', 'derby', 'brogue', 'heel', 'pump', 'flat', 'dress shoe'])) return 'smart'
  return details.formality === 'casual' ? 'sneakers' : 'smart'
}

function garment<K extends string>(details: ItemDetails, kind: K): Garment<K> {
  const [main, second] = details.colours
  return { kind, colour: main?.hex ?? NO_COLOUR, accent: second?.hex ?? null, pattern: details.pattern }
}

/** The first item of each category dresses the figure; accessories are not drawn. */
export function dressFigure(items: readonly ClothingItem[]): DressedFigure {
  const first = (category: ItemDetails['category']) => items.find((item) => item.details.category === category)?.details
  const top = first('top')
  const bottom = first('bottom')
  const dress = first('dress')
  const outer = first('outerwear')
  const shoes = first('shoes')
  return {
    top: top ? garment(top, topKind(top)) : null,
    bottom: bottom ? garment(bottom, bottomKind(bottom)) : null,
    dress: dress ? garment(dress, 'dress' as const) : null,
    outer: outer ? garment(outer, outerKind(outer)) : null,
    shoes: shoes ? garment(shoes, shoeKind(shoes)) : null,
  }
}
