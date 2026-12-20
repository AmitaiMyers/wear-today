<script setup lang="ts">
import type { ItemColour } from '../domain/item'

defineProps<{ colours: readonly ItemColour[] }>()
</script>

<template>
  <span class="dots">
    <span v-for="c in colours" :key="c.hex + c.name" class="dot" :style="{ background: c.hex }" :title="c.name" />
    <span class="visually-hidden">{{ colours.map((c) => c.name).join(', ') }}</span>
  </span>
</template>

<style scoped>
.dots { display: inline-flex; gap: 3px }
</style>
