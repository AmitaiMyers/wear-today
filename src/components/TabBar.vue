<script setup lang="ts">
import type { Tab } from '../navigation'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z' },
  { id: 'closet', label: 'Closet', icon: 'M12 5a2 2 0 112 2c-1 .5-2 1-2 2v1L3 16.5a1 1 0 00.6 1.8h16.8a1 1 0 00.6-1.8L12 10' },
  { id: 'me', label: 'Me', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
]

const active = defineModel<Tab>({ required: true })
</script>

<template>
  <nav class="tabs" aria-label="Main">
    <button
      v-for="t in TABS"
      :key="t.id"
      type="button"
      :aria-current="active === t.id ? 'page' : undefined"
      :class="{ on: active === t.id }"
      @click="active = t.id"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="t.icon" /></svg>
      {{ t.label }}
    </button>
  </nav>
</template>

<style scoped>
.tabs {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 10;
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  height: calc(var(--tab-h) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
  background: color-mix(in srgb, var(--paper) 88%, transparent);
  backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  border-top: 1px solid var(--line);
  /* On wide screens the tabs stay together under the 560px app column instead of spreading to the edges. */
  padding-left: max(0px, calc((100vw - 560px) / 2)); padding-right: max(0px, calc((100vw - 560px) / 2));
}
button {
  border: 0; background: none; cursor: pointer; color: var(--soft);
  display: grid; place-items: center; align-content: center; gap: 2px; font-size: 11px; font-weight: 500;
}
svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round }
.on { color: var(--ink); font-weight: 600 }
.on svg { stroke-width: 2.2 }
</style>
