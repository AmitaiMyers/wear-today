<script setup lang="ts">
import { computed, useId } from 'vue'
import type { DressedFigure } from '../domain/garment'
import type { Look } from '../domain/look'
import { drawFigure } from '../drawing/figure'

// The drawn figure, as inline SVG. Each instance gets its own ids so several can share a page.
const props = defineProps<{ look: Look; dressed: DressedFigure; label: string }>()
const uid = `fig${useId().replace(/[^a-zA-Z0-9]/g, '')}`
const svg = computed(() => drawFigure(props.look, props.dressed, uid))
</script>

<template>
  <div class="figure" role="img" :aria-label="label" v-html="svg" />
</template>

<style scoped>
.figure { width: 100%; height: 100% }
/* The SVG fills the frame and keeps its proportions, centred (the default preserveAspectRatio). */
.figure :deep(svg) { display: block; width: 100%; height: 100% }
</style>
