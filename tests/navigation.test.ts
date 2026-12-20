// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { tabFromHash } from '../src/navigation'
import { isHfToken } from '../src/services/tryOn'

describe('tab addresses', () => {
  it('reads the tab from the address', () => {
    expect(tabFromHash('#closet')).toBe('closet')
    expect(tabFromHash('#/me')).toBe('me')
    expect(tabFromHash('')).toBe('today')
    expect(tabFromHash('#nowhere')).toBe('today')
  })
})

describe('Hugging Face tokens', () => {
  it('accepts a full token and refuses a bare prefix', () => {
    expect(isHfToken(`hf_${'a1B2c3D4e5'.repeat(3)}abcd`)).toBe(true)
    expect(isHfToken('hf_')).toBe(false)
    expect(isHfToken('hf_short')).toBe(false)
    expect(isHfToken(`xx_${'a'.repeat(34)}`)).toBe(false)
  })
})
