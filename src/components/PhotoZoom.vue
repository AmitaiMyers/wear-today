<script setup lang="ts">
import { useEscape } from '../composables/useEscape'

defineProps<{ url: string }>()
const emit = defineEmits<{ close: [] }>()
useEscape(() => emit('close'))
</script>

<template>
  <div class="zoom" role="dialog" aria-label="Label photo" @click="emit('close')">
    <img :src="url" alt="Label photo, enlarged" />
    <button class="icon-btn close" type="button" aria-label="Close photo">×</button>
  </div>
</template>

<style scoped>
.zoom { position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / .9); display: grid; place-items: center; padding: var(--s4); animation: fade .2s }
.zoom img { max-height: 100%; object-fit: contain; border-radius: 8px }
.close { position: absolute; top: calc(var(--s4) + env(safe-area-inset-top)); right: var(--s4) }
</style>
