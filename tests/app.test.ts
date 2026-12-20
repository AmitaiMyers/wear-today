// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import App from '../src/App.vue'

async function mountOnTab(label: string) {
  const wrapper = mount(App, { attachTo: document.body })
  await flushPromises()
  const tab = wrapper.findAll('nav[aria-label="Main"] button').find((b) => b.text().includes(label))
  expect(tab).toBeDefined()
  await tab!.trigger('click')
  return wrapper
}

describe('App on a phone with an empty closet', () => {
  it('opens on Today and asks where you are', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain('Where are you today?')
    wrapper.unmount()
  })

  it('shows the example item and opens it', async () => {
    const wrapper = await mountOnTab('Closet')
    expect(wrapper.text()).toContain('Stretch easy ankle pants')
    await wrapper.find('button[aria-label^="Open"]').trigger('click')
    expect(document.body.textContent).toContain('97% cotton')
    expect(document.body.textContent).toContain('Hide example')
    wrapper.unmount()
  })

  it('starts a scan from the closet', async () => {
    const wrapper = await mountOnTab('Closet')
    const scan = wrapper.findAll('button').find((b) => b.text().includes('Scan an item'))
    await scan!.trigger('click')
    expect(document.body.textContent).toContain('Photograph the item')
    wrapper.unmount()
  })

  it('shows avatar, place, calendar and try-on settings on Me', async () => {
    const wrapper = await mountOnTab('Me')
    expect(wrapper.text()).toContain('Your avatar')
    expect(wrapper.text()).toContain('Take full-body photo')
    expect(wrapper.text()).toContain("Google Calendar isn't connected to this app yet")
    expect(wrapper.text()).toContain('Hugging Face')
    wrapper.unmount()
  })

  it('saves settings on the phone', async () => {
    const wrapper = await mountOnTab('Me')
    const hide = wrapper.findAll('button').find((b) => b.text() === 'Hide')
    await hide!.trigger('click')
    // IndexedDB answers on later turns of the event loop, so wait for the saved value to come back.
    await vi.waitFor(() => expect(wrapper.findAll('button').some((b) => b.text() === 'Show')).toBe(true))
    wrapper.unmount()
  })
})
