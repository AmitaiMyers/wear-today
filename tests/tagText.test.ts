import { describe, expect, it } from 'vitest'
import { parseTagText } from '../src/domain/tagText'

// What the on-device text reader returned for the example Uniqlo pants, photographed upright (Dec 20).
const HANG_TAG = `= tad EE FA
スト レッ チ イー ジー アン クル パン ツ

M ウエ スト 76-84cm

山上 J—`

const CARE_LABEL = `Origin ' WN y/
372-48646763~15) Be A アン
8013-00BT-00FB W fd
\ 12 NE {AY
M ウエ スト 76-840m /
td
Is 本 体 /
し 97% 締
S% ボリ ウレ タン
" ボ ポケット 布 / —`

describe('reading tag text', () => {
  it('reads the example hang tag', () => {
    expect(parseTagText(HANG_TAG)).toMatchObject({
      category: 'bottom',
      subtype: 'ankle pants',
      name: 'Ankle pants',
      size: 'M',
      fit: 'Waist 76–84 cm',
    })
  })

  it('reads the example care label despite misread characters', () => {
    // "3%" came back as "S%", so only the cotton share is readable: the user fixes the rest on the review screen.
    expect(parseTagText(CARE_LABEL)).toMatchObject({
      material: '97% cotton',
      productCode: '372-486467',
      size: 'M',
    })
  })

  it('reads the country from a Japanese label', () => {
    // From the same care label photographed without contrast boost.
    expect(parseTagText('イン ド 製 7').madeIn).toBe('India')
  })

  it('reads an English label', () => {
    const found = parseTagText(`ZARA\nSLIM FIT CHINO TROUSERS\nSIZE L\n98% COTTON 2% ELASTANE\nMADE IN TURKEY\n$49.90\nMACHINE WASH COLD`)
    expect(found).toMatchObject({
      brand: 'Zara',
      category: 'bottom',
      subtype: 'chinos',
      formality: 'smart',
      name: 'Slim Fit Chino Trousers',
      size: 'L',
      material: '98% cotton, 2% elastane',
      madeIn: 'Turkey',
      price: '$49.90',
      care: 'machine wash',
    })
  })

  it('leaves the fabric for the user when two parts add up past 100%', () => {
    expect(parseTagText('body 100% cotton\npocket 100% polyester').material).toBeUndefined()
  })

  it('finds nothing in noise', () => {
    expect(parseTagText('~ — m .\n= Re a 7')).toEqual({})
  })
})
