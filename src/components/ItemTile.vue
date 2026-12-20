<script setup lang="ts">
import { computed } from 'vue'
import { describeItem, type ClothingItem } from '../domain/item'
import ColourDots from './ColourDots.vue'

const props = defineProps<{ item: ClothingItem }>()
defineEmits<{ open: [id: string] }>()
const label = computed(() => describeItem(props.item.details))
</script>

<template>
  <button class="tile" type="button" :aria-label="`Open ${label}`" @click="$emit('open', item.id)">
    <span class="photo"><img :src="item.source.photoUrl" alt="" loading="lazy" /></span>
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
.photo img { width: 100%; height: 100%; object-fit: cover }
.badge {
  position: absolute; top: 8px; left: 8px;
  padding: 2px 8px; border-radius: 999px;
  background: var(--paper); color: var(--ink); font-size: 11px; font-weight: 600;
}
.meta { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500 }
.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
</style>
