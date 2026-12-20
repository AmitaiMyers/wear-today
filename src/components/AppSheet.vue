<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

defineProps<{ title: string; backLabel?: string }>()
const emit = defineEmits<{ close: [] }>()
const root = ref<HTMLElement | null>(null)

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  root.value?.focus()
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section ref="root" class="sheet" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1">
    <header class="bar">
      <button class="icon-btn" type="button" :aria-label="backLabel ?? 'Close'" @click="emit('close')">←</button>
      <h2 class="title">{{ title }}</h2>
      <slot name="action" />
    </header>
    <div class="body"><slot /></div>
    <footer v-if="$slots.footer" class="foot"><slot name="footer" /></footer>
  </section>
</template>

<style scoped>
.sheet {
  position: fixed; inset: 0; z-index: 20;
  display: flex; flex-direction: column;
  background: var(--paper);
  animation: rise .28s var(--ease);
  outline: none;
}
.bar {
  display: flex; align-items: center; gap: var(--s3);
  padding: calc(var(--s3) + env(safe-area-inset-top)) var(--s4) var(--s3);
}
.title { flex: 1; font-size: 26px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.body { flex: 1; overflow-y: auto; padding: 0 var(--s4) var(--s6); width: 100%; max-width: 560px; margin: 0 auto }
.foot {
  padding: var(--s3) var(--s4) calc(var(--s3) + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line); background: var(--paper);
  display: flex; gap: var(--s2); justify-content: center;
}
.foot > :deep(*) { flex: 1; max-width: 260px }
</style>
