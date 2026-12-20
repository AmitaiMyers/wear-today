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
    await wrapper.find('button[aria-label="Scan an item"]').trigger('click')
    expect(document.body.textContent).toContain('Photograph the item')
    wrapper.unmount()
  })

  it('shows the figure, place, calendar and optional try-on settings on Me', async () => {
    const wrapper = await mountOnTab('Me')
    expect(wrapper.text()).toContain('Your figure')
    expect(wrapper.find('[role="img"][aria-label="Your figure"] svg').exists()).toBe(true)
    expect(wrapper.text()).toContain('AI try-on on your photo')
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
    // The closet is shared by every test here, so bring the example back for the next ones.
    await wrapper.findAll('button').find((b) => b.text() === 'Show')!.trigger('click')
    await vi.waitFor(() => expect(wrapper.findAll('button').some((b) => b.text() === 'Hide')).toBe(true))
    wrapper.unmount()
  })
  it('adds an item without a photo', async () => {
    const wrapper = await mountOnTab('Closet')
    await wrapper.find('button[aria-label="Scan an item"]').trigger('click')
    const manual = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Add without a photo')
    expect(manual).toBeDefined()
    manual!.click()
    await flushPromises()
    expect(document.body.textContent).toContain('No photo needed')
    wrapper.unmount()
  })

  it('closes only the enlarged label photo on Escape', async () => {
    const wrapper = await mountOnTab('Closet')
    await wrapper.find('button[aria-label^="Open"]').trigger('click')
    const label = document.querySelector<HTMLButtonElement>('.label-btn')
    label!.click()
    await flushPromises()
    expect(document.querySelector('[aria-label="Label photo"]')).not.toBeNull()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(document.querySelector('[aria-label="Label photo"]')).toBeNull()
    expect(document.body.textContent).toContain('97% cotton')
    wrapper.unmount()
  })

  it('gives each tab its own address', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await flushPromises()
    window.history.replaceState(null, '', '#today')
    const me = wrapper.findAll('nav[aria-label="Main"] button').find((b) => b.text().includes('Me'))
    await me!.trigger('click')
    expect(window.location.hash).toBe('#me')
    wrapper.unmount()
  })
})
