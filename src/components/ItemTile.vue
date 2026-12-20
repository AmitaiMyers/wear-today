<script setup lang="ts">
import { computed } from 'vue'
import { describeItem, type ClothingItem } from '../domain/item'
import ColourDots from './ColourDots.vue'
import ItemPicture from './ItemPicture.vue'

const props = defineProps<{ item: ClothingItem }>()
defineEmits<{ open: [id: string] }>()
const label = computed(() => describeItem(props.item.details))
</script>

<template>
  <button class="tile" type="button" :aria-label="`Open ${label}`" @click="$emit('open', item.id)">
    <span class="photo"><ItemPicture :item="item" /></span>
    <span v-if="item.source.kind === 'example'" class="badge">Example</span>
    <span class="meta">
      <ColourDots :colours="item.details.colours" />
      <span class="name">{{ item.details.name || item.details.subtype }}</span>
    </span>
  </button>
</template>

<style scoped>
.tile {
  position: relative; display: flex; flex-direction: column; gap: 6px;
  padding: 0; border: 0; background: none; text-align: left; cursor: pointer;
  animation: fade .3s var(--ease);
}
.photo { aspect-ratio: 3 / 4; border-radius: var(--r-tile); overflow: hidden; background: var(--stone); transition: transform .15s var(--ease) }
.tile:active .photo { transform: scale(.97) }
.badge {
  position: absolute; top: 8px; left: 8px;
  padding: 2px 8px; border-radius: 999px;
  background: var(--paper); color: var(--ink); font-size: 11px; font-weight: 600;
}
.meta { display: flex; align-items: flex-start; gap: 6px; font-size: 13px; font-weight: 500; line-height: 1.3 }
.meta :deep(.dots) { margin-top: 3px }
/* Two lines, so names like "Stretch easy ankle pants" are read whole. */
.name { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
</style>
