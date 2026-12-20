import type { Category, Formality, ItemDetails, Warmth } from './item'

/**
 * Turns the text read off a hang tag or care label (English and/or Japanese) into item details.
 * Only what the text plainly shows is filled in; everything else stays for the user to tap in.
 */
export type TagFindings = Partial<Omit<ItemDetails, 'colours' | 'pattern'>>

const FIBRES: ReadonlyArray<[english: string, words: readonly string[]]> = [
  ['cotton', ['cotton', '綿', 'コットン']],
  ['polyester', ['polyester', 'ポリエステル']],
  ['polyurethane', ['polyurethane', 'ポリウレタン']],
  ['elastane', ['elastane', 'spandex']],
  ['wool', ['wool', 'ウール', '毛']],
  ['cashmere', ['cashmere', 'カシミヤ', 'カシミア']],
  ['nylon', ['nylon', 'polyamide', 'ナイロン']],
  ['rayon', ['rayon', 'レーヨン']],
  ['viscose', ['viscose']],
  ['lyocell', ['lyocell', 'tencel', 'リヨセル']],
  ['modal', ['modal', 'モダール']],
  ['linen', ['linen', 'リネン', '麻']],
  ['acrylic', ['acrylic', 'アクリル']],
  ['silk', ['silk', 'シルク', '絹']],
  ['down', ['down', 'ダウン']],
  ['feather', ['feather', 'フェザー']],
  ['leather', ['leather', '牛革', '革']],
]

// Longer phrases first, so "ankle pants" wins over "pants" and "t-shirt" over "shirt".
const GARMENTS: ReadonlyArray<[words: readonly string[], subtype: string, category: Category, formality: Formality]> = [
  [['ankle pants', 'アンクルパンツ'], 'ankle pants', 'bottom', 'casual'],
  [['t-shirt', 'tee', 'tシャツ'], 't-shirt', 'top', 'casual'],
  [['polo'], 'polo shirt', 'top', 'casual'],
  [['blazer', 'テーラードジャケット'], 'blazer', 'outerwear', 'smart'],
  [['down jacket', 'ダウンジャケット'], 'down jacket', 'outerwear', 'casual'],
  [['hoodie', 'parka', 'パーカ'], 'hoodie', 'top', 'casual'],
  [['sweatshirt', 'スウェット'], 'sweatshirt', 'top', 'casual'],
  [['cardigan', 'カーディガン'], 'cardigan', 'top', 'casual'],
  [['sweater', 'jumper', 'knit', 'セーター', 'ニット'], 'sweater', 'top', 'casual'],
  [['blouse', 'ブラウス'], 'blouse', 'top', 'smart'],
  [['shirt', 'シャツ'], 'shirt', 'top', 'smart'],
  [['jeans', 'denim', 'ジーンズ', 'デニム'], 'jeans', 'bottom', 'casual'],
  [['chino', 'チノ'], 'chinos', 'bottom', 'smart'],
  [['shorts', 'ショートパンツ'], 'shorts', 'bottom', 'casual'],
  [['skirt', 'スカート'], 'skirt', 'bottom', 'casual'],
  [['trousers', 'slacks', 'スラックス'], 'trousers', 'bottom', 'smart'],
  [['pants', 'パンツ'], 'pants', 'bottom', 'casual'],
  [['coat', 'コート'], 'coat', 'outerwear', 'smart'],
  [['jacket', 'ジャケット', 'ブルゾン'], 'jacket', 'outerwear', 'casual'],
  [['dress', 'ワンピース'], 'dress', 'dress', 'casual'],
  [['sneakers', 'trainers', 'スニーカー'], 'sneakers', 'shoes', 'casual'],
  [['boots', 'ブーツ'], 'boots', 'shoes', 'casual'],
  [['loafers', 'ローファー'], 'loafers', 'shoes', 'smart'],
  [['shoes', 'シューズ'], 'shoes', 'shoes', 'casual'],
]

const BRANDS = [
  'Uniqlo', 'GU', 'Muji', 'Zara', 'H&M', 'COS', 'Mango', 'Gap', 'Levi\'s', 'Nike', 'Adidas', 'Puma', 'New Balance',
  'Converse', 'Vans', 'Patagonia', 'The North Face', 'Columbia', 'Massimo Dutti', 'Pull&Bear', 'Bershka', 'Beams',
  'United Arrows', 'Ships', 'Journal Standard', 'Ralph Lauren', 'Tommy Hilfiger', 'Calvin Klein', 'Lacoste', 'Arket',
  'Asics', 'Onitsuka Tiger', 'Champion', 'Carhartt', 'Dickies', 'Lululemon', 'Snow Peak', 'Montbell', 'Workman',
] as const
const JAPANESE_BRANDS: Readonly<Record<string, string>> = { ユニクロ: 'Uniqlo', 無印良品: 'Muji', ジーユー: 'GU' }

const COUNTRIES: Readonly<Record<string, string>> = {
  中国: 'China', ベトナム: 'Vietnam', バングラデシュ: 'Bangladesh', インドネシア: 'Indonesia', インド: 'India',
  カンボジア: 'Cambodia', 日本: 'Japan', ミャンマー: 'Myanmar', タイ: 'Thailand', トルコ: 'Turkey', ポルトガル: 'Portugal',
  イタリア: 'Italy',
}

const CARE: ReadonlyArray<[words: readonly string[], phrase: string]> = [
  [['dry clean', 'ドライクリーニング'], 'dry clean'],
  [['hand wash', '手洗い'], 'hand wash'],
  [['machine wash', '洗濯機'], 'machine wash'],
]

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const titleCase = (text: string) => text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

const JAPANESE = '\\u3040-\\u30ff\\u4e00-\\u9fff'
// Look-alike characters the text reader often returns on small Japanese print.
const MISREADS: ReadonlyArray<[RegExp, string]> = [
  [/ボリ/g, 'ポリ'], // poly-
  [/(\d%) ?[締細錦絹]/g, '$1綿'], // cotton (綿) right after a percentage; silk (絹) is rare in everyday clothes
]

/** OCR mixes up full-width and half-width characters and puts spaces inside Japanese words; even that out first. */
export function normaliseTagText(text: string): string {
  let clean = text
    .normalize('NFKC')
    .replace(/[ \t]+/g, ' ')
    .replace(new RegExp(`(?<=[${JAPANESE}]) (?=[${JAPANESE}])`, 'g'), '')
    .replace(/ ?% ?/g, '% ')
  for (const [pattern, fix] of MISREADS) clean = clean.replace(pattern, fix)
  return clean
}

function findFibres(text: string): string {
  const lower = text.toLowerCase()
  const found = new Map<string, number>()
  for (const [english, words] of FIBRES) {
    for (const word of words) {
      const w = escape(word)
      // "97% cotton" and "綿 97%" both appear on labels.
      const match = new RegExp(`(\\d{1,3})% ?${w}|${w} ?(\\d{1,3})%`).exec(lower)
      const percent = match ? Number(match[1] ?? match[2]) : NaN
      if (percent > 0 && percent <= 100 && !found.has(english)) found.set(english, percent)
    }
  }
  const total = [...found.values()].reduce((a, b) => a + b, 0)
  if (found.size === 0 || total > 100) return '' // more than 100% means two parts (body, pocket) were mixed; let the user type it
  return [...found.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([fibre, percent]) => `${percent}% ${fibre}`)
    .join(', ')
}

function findGarment(text: string) {
  const lower = text.toLowerCase()
  for (const [words, subtype, category, formality] of GARMENTS) {
    const word = words.find((w) => new RegExp(/^[a-z]/.test(w) ? `\\b${escape(w)}\\b` : escape(w)).test(lower))
    if (word === undefined) continue
    // The product name is usually the English line that holds the garment word, e.g. "STRETCH EASY ANKLE PANTS".
    const line = text.split('\n').find((l) => l.toLowerCase().includes(word) && /^[A-Za-z][A-Za-z0-9 '&-]{2,40}$/.test(l.trim()))
    return { subtype, category, formality, name: line === undefined ? '' : titleCase(line.trim()) }
  }
  return null
}

function findBrand(text: string): string {
  const lower = text.toLowerCase()
  const english = BRANDS.find((b) => new RegExp(`(^|[^a-z])${escape(b.toLowerCase())}([^a-z]|$)`).test(lower))
  if (english !== undefined) return english
  const japanese = Object.keys(JAPANESE_BRANDS).find((b) => text.includes(b))
  return japanese === undefined ? '' : JAPANESE_BRANDS[japanese]!
}

const SIZES = '(XXS|XS|S|M|L|XL|XXL|3XL|4XL)'

function findSize(text: string): string {
  const labelled = new RegExp(`(?:size|サイズ) ?:? ?(${SIZES.slice(1, -1)}|\\d{2,3})\\b`, 'i').exec(text)
  if (labelled) return labelled[1]!.toUpperCase()
  // Japanese labels print the size first on the measurement line: "M ウエスト 76-84cm".
  const beforeMeasure = new RegExp(`^${SIZES} ?(?:ウエスト|waist|胸囲|chest|身長|height)`, 'im').exec(text)
  if (beforeMeasure) return beforeMeasure[1]!.toUpperCase()
  const alone = text.split('\n').map((l) => l.trim()).find((l) => new RegExp(`^${SIZES}$`).test(l))
  return alone ?? ''
}

function findFit(text: string): string {
  const waist = /(?:ウエスト|waist) ?(\d{2,3}) ?[-~〜] ?(\d{2,3}) ?cm/i.exec(text)
  return waist ? `Waist ${waist[1]}–${waist[2]} cm` : ''
}

function findPrice(text: string): string {
  const yen = /[¥] ?([\d,]{3,})|([\d,]{3,}) ?円/.exec(text)
  if (yen) return `¥${(yen[1] ?? yen[2])!}`
  const other = /([$€£]) ?(\d+(?:[.,]\d{2})?)/.exec(text)
  return other ? `${other[1]}${other[2]}` : ''
}

function findProductCode(text: string): string {
  // Uniqlo prints "372-486467", sometimes run together with the colour and size codes that follow.
  const uniqlo = /(?<!\d)(\d{3}-\d{6})/.exec(text)
  if (uniqlo) return uniqlo[1]!
  const labelled = /(?:art|style|item|品番)\.? ?(?:no\.?)? ?[:#]? ?([A-Z0-9][A-Z0-9-]{4,})/i.exec(text)
  return labelled ? labelled[1]! : ''
}

function findMadeIn(text: string): string {
  const english = /made in ([a-z ]{3,20})/i.exec(text)
  if (english) return titleCase(english[1]!.trim())
  const japanese = Object.keys(COUNTRIES).find((c) => text.includes(`${c}製`))
  return japanese === undefined ? '' : COUNTRIES[japanese]!
}

function warmthFor(material: string, subtype: string): Warmth | undefined {
  if (subtype === 'down jacket' || /\bdown\b/.test(material)) return 5
  if (/wool|cashmere/.test(material) || subtype === 'coat' || subtype === 'sweater') return 4
  if (subtype === 't-shirt' || subtype === 'shorts' || /linen/.test(material)) return 1
  return undefined
}

export function parseTagText(raw: string): TagFindings {
  const text = normaliseTagText(raw)
  const findings: TagFindings = {}
  const set = <K extends keyof TagFindings>(key: K, value: TagFindings[K] | '' | undefined) => {
    if (value !== '' && value !== undefined) findings[key] = value
  }
  const garment = findGarment(text)
  const material = findFibres(text)
  set('material', material)
  set('brand', findBrand(text))
  set('size', findSize(text))
  set('fit', findFit(text))
  set('price', findPrice(text))
  set('productCode', findProductCode(text))
  set('madeIn', findMadeIn(text))
  set('care', CARE.find(([words]) => words.some((w) => text.toLowerCase().includes(w)))?.[1])
  if (garment !== null) {
    set('subtype', garment.subtype)
    set('category', garment.category)
    set('formality', garment.formality)
    set('name', garment.name || garment.subtype.charAt(0).toUpperCase() + garment.subtype.slice(1))
  }
  set('warmth', warmthFor(material, garment?.subtype ?? ''))
  return findings
}
