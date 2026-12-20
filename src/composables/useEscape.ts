import { onMounted, onUnmounted } from 'vue'

// Layers that close on Escape (sheets, an enlarged photo), newest last. Escape closes only the newest,
// so a photo opened over an item closes alone, and the item stays open.
const layers: Array<() => void> = []

function onKey(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  const top = layers.at(-1)
  if (top === undefined) return
  event.preventDefault()
  top()
}

export function useEscape(close: () => void) {
  onMounted(() => {
    if (layers.length === 0) window.addEventListener('keydown', onKey)
    layers.push(close)
  })
  onUnmounted(() => {
    const index = layers.lastIndexOf(close)
    if (index === -1) throw new Error('An Escape layer was closed twice')
    layers.splice(index, 1)
    if (layers.length === 0) window.removeEventListener('keydown', onKey)
  })
}
