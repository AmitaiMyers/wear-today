<script setup lang="ts">
import { computed } from 'vue'
import { CATEGORY_LABELS, type ClothingItem } from '../domain/item'

// An item's photo, or, for an item added by hand, a swatch of its colours with its type.
const props = defineProps<{ item: ClothingItem; alt?: string }>()
const fill = computed(() => {
  const colours = props.item.details.colours.map((c) => c.hex)
  if (colours.length === 0) return 'var(--stone)'
  if (colours.length === 1) return colours[0]
  return `linear-gradient(135deg, ${colours.join(', ')})`
})
const typeLabel = computed(() => props.item.details.subtype || CATEGORY_LABELS[props.item.details.category])
</script>

<template>
  <img v-if="item.source.photoUrl !== null" class="picture" :src="item.source.photoUrl" :alt="alt ?? ''" loading="lazy" />
  <span v-else class="picture swatch" :style="{ background: fill }" role="img" :aria-label="alt ?? `${typeLabel}, no photo`">
    <span class="type">{{ typeLabel }}</span>
  </span>
</template>

<style scoped>
.picture { display: block; width: 100%; height: 100%; object-fit: cover }
.swatch { display: grid; place-items: end start; padding: var(--s2) }
.type {
  max-width: 100%; padding: 2px 8px; border-radius: 999px; background: var(--paper); color: var(--ink);
  font-size: 11px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
</style>
