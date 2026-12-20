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

    <nav class="filters" aria-label="Filter by type">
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
      <h3>Nothing here yet</h3>
      <p class="muted">Scan your first item: a photo of it, then its tag.</p>
    </div>

    <div class="cta">
      <button class="btn block" type="button" @click="emit('scan')"><span aria-hidden="true">＋</span> Scan an item</button>
    </div>
  </div>
</template>

<style scoped>
.closet { display: flex; flex-direction: column; gap: var(--s4) }
.head { display: flex; justify-content: space-between; align-items: end }
.notice { background: var(--stone); border-radius: 12px; padding: var(--s3) var(--s4) }
.filters { display: flex; gap: var(--s2); overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--s4)); padding: 0 var(--s4) }
.filters .chip { flex: none }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--s4) var(--s3) }
@media (max-width: 420px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) } }
.empty { text-align: center; padding: var(--s7) var(--s4); display: grid; gap: var(--s2) }
.cta {
  position: sticky; bottom: calc(var(--tab-h) + env(safe-area-inset-bottom) + var(--s3));
  margin-top: var(--s2);
}
.cta .btn { box-shadow: 0 10px 30px rgb(0 0 0 / .18) }
</style>
