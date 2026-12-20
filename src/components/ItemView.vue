<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  CATEGORY_LABELS,
  FORMALITY_LABELS,
  capitalise,
  cloneDetails,
  type ClothingItem,
  type ItemDetails,
} from '../domain/item'
import { useCloset } from '../composables/useCloset'
import AppSheet from './AppSheet.vue'
import ItemForm from './ItemForm.vue'

const props = defineProps<{ item: ClothingItem }>()
const emit = defineEmits<{ close: [] }>()
const closet = useCloset()

const isExample = computed(() => props.item.source.kind === 'example')
const labels = computed(() => props.item.source.labelPhotoUrls)
const zoomed = ref<string | null>(null)
const draft = ref<ItemDetails | null>(null)
const saving = ref(false)
const saveError = ref('')

const facts = computed(() => {
  const d = props.item.details
  const rows: [string, string][] = [
    ['Type', [CATEGORY_LABELS[d.category], d.subtype].filter(Boolean).join(' · ')],
    ['Dress level', FORMALITY_LABELS[d.formality]],
    ['Warmth', `${d.warmth} of 5`],
    ['Pattern', capitalise(d.pattern)],
    ['Fabric', d.material],
    ['Size', [d.size, d.fit].filter(Boolean).join(' · ')],
    ['Care', d.care],
    ['Brand', d.brand],
    ['Product code', d.productCode],
    ['Price', d.price],
    ['Made in', d.madeIn],
  ]
  return rows.filter(([, value]) => value !== '')
})

function startEdit() {
  saveError.value = ''
  draft.value = cloneDetails(props.item.details)
}

async function saveEdit() {
  if (draft.value === null) return
  saving.value = true
  saveError.value = ''
  await closet
    .update(props.item, draft.value)
    .then(() => (draft.value = null))
    .catch((e: { message: string }) => (saveError.value = e.message))
  saving.value = false
}

async function remove() {
  emit('close')
  await closet.scheduleDelete(props.item)
}

async function hideExample() {
  emit('close')
  await closet.setHideExample(true)
}
</script>

<template>
  <AppSheet :title="item.details.name || 'Item'" back-label="Back to closet" @close="emit('close')">
    <figure class="hero">
      <img :src="item.source.photoUrl" :alt="`Photo of the ${item.details.name || 'item'}`" />
      <figcaption v-if="isExample" class="badge">Example item</figcaption>
    </figure>

    <div class="swatches">
      <span v-for="c in item.details.colours" :key="c.hex" class="swatch">
        <span class="sw" :style="{ background: c.hex }" />
        <span>{{ capitalise(c.name) }}</span>
      </span>
    </div>

    <dl class="facts">
      <template v-for="[label, value] in facts" :key="label">
        <dt>{{ label }}</dt>
        <dd>{{ value }}</dd>
      </template>
    </dl>

    <section v-if="labels.length" class="labels">
      <h3>Tag and label</h3>
      <div class="label-row">
        <button v-for="(url, i) in labels" :key="url" class="label-btn" type="button" @click="zoomed = url">
          <img :src="url" :alt="`Label photo ${i + 1}, tap to enlarge`" />
        </button>
      </div>
    </section>

    <p v-if="isExample" class="muted small note">
      This example was read from the Uniqlo hang tag and care label you sent. Your own scans appear beside it.
    </p>

    <template #footer>
      <template v-if="isExample">
        <button class="btn ghost" type="button" @click="hideExample">Hide example</button>
      </template>
      <template v-else>
        <button class="btn danger" type="button" @click="remove">Delete</button>
        <button class="btn secondary" type="button" @click="startEdit">Edit</button>
      </template>
    </template>
  </AppSheet>

  <AppSheet v-if="draft" title="Edit item" back-label="Cancel editing" @close="draft = null">
    <ItemForm v-model="draft" />
    <p v-if="saveError" class="error small" role="alert">⚠ {{ saveError }}</p>
    <template #footer>
      <button class="btn" :class="{ loading: saving }" type="button" :disabled="saving" @click="saveEdit">Save changes</button>
    </template>
  </AppSheet>

  <div v-if="zoomed" class="zoom" role="dialog" aria-label="Label photo" @click="zoomed = null">
    <img :src="zoomed" alt="Label photo, enlarged" />
    <button class="icon-btn close" type="button" aria-label="Close photo">×</button>
  </div>
</template>

<style scoped>
.hero { position: relative; margin: 0 0 var(--s4); border-radius: var(--r-card); overflow: hidden; background: var(--stone); aspect-ratio: 4 / 5 }
.hero img { width: 100%; height: 100%; object-fit: cover }
.badge { position: absolute; top: 12px; left: 12px; background: var(--paper); border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 600 }
.swatches { display: flex; flex-wrap: wrap; gap: var(--s3); margin-bottom: var(--s4) }
.swatch { display: inline-flex; align-items: center; gap: var(--s2); font-weight: 500 }
.sw { width: 28px; height: 28px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgb(0 0 0 / .15) }
.facts { display: grid; grid-template-columns: 7.5em minmax(0, 1fr); gap: var(--s2) var(--s4); margin: 0 0 var(--s5) }
dt { color: var(--soft); font-size: 14px }
dd { margin: 0; font-size: 15px }
.labels { display: grid; gap: var(--s3) }
.label-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s3) }
.label-btn { padding: 0; border: 0; border-radius: var(--r-tile); overflow: hidden; aspect-ratio: 3 / 4; background: var(--stone); cursor: zoom-in }
.label-btn img { width: 100%; height: 100%; object-fit: cover }
.note { margin-top: var(--s4) }
.error { color: var(--err); margin-top: var(--s3) }
.zoom { position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / .9); display: grid; place-items: center; padding: var(--s4); animation: fade .2s }
.zoom img { max-height: 100%; object-fit: contain; border-radius: 8px }
.close { position: absolute; top: calc(var(--s4) + env(safe-area-inset-top)); right: var(--s4) }
</style>
