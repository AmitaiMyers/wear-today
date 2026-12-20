<script setup lang="ts">
import { computed, ref } from 'vue'
import { CATEGORIES, CATEGORY_LABELS, type Category } from '../domain/item'
import { useCloset } from '../composables/useCloset'
import ItemTile from './ItemTile.vue'

const emit = defineEmits<{ open: [id: string]; scan: [] }>()
const { state, visibleItems } = useCloset()
const filter = ref<Category | 'all'>('all')

const counts = computed(() => {
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>
  for (const item of visibleItems.value) byCategory[item.details.category] += 1
  return byCategory
})
const usedCategories = computed(() => CATEGORIES.filter((c) => counts.value[c] > 0))
const shown = computed(() =>
  filter.value === 'all' ? visibleItems.value : visibleItems.value.filter((i) => i.details.category === filter.value),
)

const notice = computed(() => {
  switch (state.status) {
    case 'connecting':
      return 'Opening your closet…'
    case 'failed':
      return `Your closet could not load: ${state.error}`
    case 'ready':
      return ''
  }
})
</script>

<template>
  <div class="closet">
    <header class="head">
      <div>
        <h1>Your closet</h1>
        <p class="muted small">{{ visibleItems.length }} {{ visibleItems.length === 1 ? 'item' : 'items' }}</p>
      </div>
    </header>

    <p v-if="notice" class="notice small" role="status">{{ notice }}</p>

    <nav v-if="visibleItems.length" class="filters" aria-label="Filter by type">
      <button class="chip" type="button" :aria-pressed="filter === 'all'" @click="filter = 'all'">
        All {{ visibleItems.length }}
      </button>
      <button
        v-for="c in usedCategories"
        :key="c"
        class="chip"
        type="button"
        :aria-pressed="filter === c"
        @click="filter = c"
      >
        {{ CATEGORY_LABELS[c] }} {{ counts[c] }}
      </button>
    </nav>

    <div v-if="shown.length" class="grid">
      <ItemTile v-for="item in shown" :key="item.id" :item="item" @open="emit('open', $event)" />
    </div>
    <div v-else class="empty">
      <svg viewBox="0 0 120 90" aria-hidden="true"><path d="M60 14a7 7 0 117 7c-3 1.5-7 3-7 7v3L14 62a4 4 0 002.4 7.2h87.2A4 4 0 00106 62L60 31" /></svg>
      <h2>Your closet is empty</h2>
      <p class="muted">Scan your first piece: a photo of it, then its tag. Or add it without a photo. A top and a bottom are enough for a first outfit.</p>
      <button class="btn" type="button" @click="emit('scan')">Scan your first item</button>
    </div>

    <button v-if="visibleItems.length" class="fab" type="button" aria-label="Scan an item" @click="emit('scan')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      <span>Scan</span>
    </button>
  </div>
</template>

<style scoped>
.closet { display: flex; flex-direction: column; gap: var(--s4) }
.head { display: flex; justify-content: space-between; align-items: end }
.notice { background: var(--stone); border-radius: 12px; padding: var(--s3) var(--s4) }
.filters { display: flex; gap: var(--s2); overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--s4)); padding: 0 var(--s4) }
.filters .chip { flex: none }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--s4) var(--s3); padding-bottom: 72px }
@media (max-width: 420px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) } }
.empty { text-align: center; padding: var(--s6) var(--s4); display: grid; gap: var(--s3); justify-items: center }
.empty svg { width: 120px; fill: none; stroke: var(--soft); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; opacity: .6 }
.fab {
  position: fixed; z-index: 15;
  right: max(var(--s4), calc((100vw - 560px) / 2 + var(--s4)));
  bottom: calc(var(--tab-h) + env(safe-area-inset-bottom) + var(--s4));
  display: inline-flex; align-items: center; gap: 6px;
  height: 56px; padding: 0 var(--s5) 0 var(--s4); border: 0; border-radius: 28px;
  background: var(--coral); color: var(--on-coral); font-weight: 700; font-size: 15px; cursor: pointer;
  box-shadow: 0 10px 28px rgb(0 0 0 / .22); transition: transform .12s var(--ease);
}
.fab:active { transform: scale(.95) }
.fab svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round }
</style>
