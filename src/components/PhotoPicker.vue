<script setup lang="ts">
// Two ways in: the camera straight away, or a photo already in the library.
defineProps<{ cameraLabel: string; primary?: boolean }>()
const emit = defineEmits<{ picked: [file: File] }>()

function onChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file !== undefined) emit('picked', file)
}
</script>

<template>
  <div class="picker">
    <label class="btn" :class="{ secondary: !primary }">
      <span aria-hidden="true">◉</span> {{ cameraLabel }}
      <input class="visually-hidden" type="file" accept="image/*" capture="environment" @change="onChange" />
    </label>
    <label class="btn ghost">
      Choose from photos
      <input class="visually-hidden" type="file" accept="image/*" @change="onChange" />
    </label>
  </div>
</template>

<style scoped>
.picker { display: grid; gap: var(--s2) }
.btn { cursor: pointer }
.btn:focus-within { outline: 3px solid var(--coral); outline-offset: 2px }
</style>
