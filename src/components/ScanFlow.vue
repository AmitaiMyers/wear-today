<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { emptyDetails, type ItemColour, type ItemDetails } from '../domain/item'
import { useCloset } from '../composables/useCloset'
import { compressPhoto, dominantColours } from '../services/photos'
import { readTags } from '../services/tagReader'
import AppSheet from './AppSheet.vue'
import ColourDots from './ColourDots.vue'
import ItemForm from './ItemForm.vue'
import PhotoPicker from './PhotoPicker.vue'

type Step = 'item' | 'labels' | 'reading' | 'review'
interface Shot {
  blob: Blob
  url: string
}

const MAX_LABELS = 3
const emit = defineEmits<{ close: []; saved: [name: string] }>()
const closet = useCloset()

const step = ref<Step>('item')
const itemShot = ref<Shot | null>(null)
const labelShots = ref<Shot[]>([])
const deviceColours = ref<ItemColour[]>([])
const details = ref<ItemDetails>(emptyDetails())
const preparing = ref(false)
const notice = ref('')
const saving = ref(false)
const saveError = ref('')
let reading: AbortController | null = null

const stepNumber = computed(() => ({ item: 1, labels: 2, reading: 2, review: 3 })[step.value])
const title = computed(() => ({ item: 'Scan an item', labels: 'Add the tag', reading: 'Reading…', review: 'Check and save' })[step.value])

async function toShot(file: File): Promise<Shot> {
  const blob = await compressPhoto(file)
  return { blob, url: URL.createObjectURL(blob) }
}

async function onItemPhoto(file: File) {
  preparing.value = true
  const shot = await toShot(file)
  if (itemShot.value) URL.revokeObjectURL(itemShot.value.url)
  itemShot.value = shot
  deviceColours.value = await dominantColours(shot.blob)
  preparing.value = false
  step.value = 'labels'
}

async function onLabelPhoto(file: File) {
  preparing.value = true
  labelShots.value.push(await toShot(file))
  preparing.value = false
}

function removeLabel(index: number) {
  const [shot] = labelShots.value.splice(index, 1)
  if (shot) URL.revokeObjectURL(shot.url)
}

function fillInMyself(message = '') {
  notice.value = message
  details.value = { ...emptyDetails(), colours: deviceColours.value.map((c) => ({ ...c })) }
  step.value = 'review'
}

function readFailureMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') return ''
  const reason = error instanceof Error ? error.message : String(error)
  return `Reading the tag didn't work this time (${reason}), so please fill it in.`
}

async function readTag() {
  step.value = 'reading'
  reading = new AbortController()
  await readTags(labelShots.value.map((s) => s.blob), deviceColours.value, reading.signal)
    .then((read) => {
      notice.value = 'Read on this device from the tag. Check the type and anything that looks wrong.'
      details.value = read
      step.value = 'review'
    })
    .catch((error: unknown) => fillInMyself(readFailureMessage(error)))
  reading = null
}

function stopReading() {
  reading?.abort()
}

function addWithoutPhoto() {
  fillInMyself('No photo needed: pick its type and colour, and your figure wears it in that colour.')
}

async function save() {
  saving.value = true
  saveError.value = ''
  await closet
    .create(details.value, itemShot.value?.blob ?? null, labelShots.value.map((s) => s.blob))
    .then(() => emit('saved', details.value.name || 'Item'))
    .catch((e: { message: string }) => (saveError.value = e.message))
  saving.value = false
}

function back() {
  if (step.value === 'review') step.value = itemShot.value === null ? 'item' : 'labels'
  else if (step.value === 'reading') stopReading()
  else if (step.value === 'labels') step.value = 'item'
  else emit('close')
}

onUnmounted(() => {
  reading?.abort()
  for (const shot of [itemShot.value, ...labelShots.value]) if (shot) URL.revokeObjectURL(shot.url)
})
</script>

<template>
  <AppSheet :title="title" :back-label="step === 'item' ? 'Close scan' : 'Back'" @close="back">
    <p class="progress small muted" aria-live="polite">Step {{ stepNumber }} of 3</p>
    <div class="bar" aria-hidden="true"><i :style="{ width: `${(stepNumber / 3) * 100}%` }" /></div>

    <!-- 1. The item -->
    <section v-if="step === 'item'" class="step">
      <div class="frame" aria-hidden="true">
        <svg viewBox="0 0 120 150"><path d="M28 20l20-10q12 8 24 0l20 10 18 30-16 8-8-12v84H34V46l-8 12-16-8z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-dasharray="6 6" /></svg>
      </div>
      <h3>Photograph the item</h3>
      <p class="muted">Lay it flat, front up, in daylight, so its colours come out true. Your figure wears it in those colours.</p>
      <PhotoPicker camera-label="Take item photo" primary @picked="onItemPhoto" />
      <button class="btn ghost" type="button" @click="addWithoutPhoto">Add without a photo</button>
      <p v-if="preparing" class="small muted" role="status">Preparing the photo…</p>
    </section>

    <!-- 2. Tags and labels -->
    <section v-else-if="step === 'labels'" class="step">
      <div class="shots">
        <figure v-if="itemShot" class="shot main">
          <img :src="itemShot.url" alt="Your item photo" />
          <figcaption><ColourDots :colours="deviceColours" /> Item</figcaption>
        </figure>
        <figure v-for="(shot, i) in labelShots" :key="shot.url" class="shot">
          <img :src="shot.url" :alt="`Label photo ${i + 1}`" />
          <button class="remove icon-btn" type="button" :aria-label="`Remove label photo ${i + 1}`" @click="removeLabel(i)">×</button>
        </figure>
      </div>
      <h3>Now the tag</h3>
      <p class="muted">Add the hang tag, the care label inside, or both. Brand, size and fabric are read from them.</p>
      <PhotoPicker v-if="labelShots.length < MAX_LABELS" camera-label="Photograph a tag" @picked="onLabelPhoto" />
      <p v-if="preparing" class="small muted" role="status">Preparing the photo…</p>
    </section>

    <!-- 2b. Reading -->
    <section v-else-if="step === 'reading'" class="step" aria-busy="true">
      <div class="reading">
        <img v-if="itemShot" :src="itemShot.url" alt="" class="scan-img" />
        <span class="scanline" aria-hidden="true" />
      </div>
      <p role="status">Reading the tag on this device. The first read downloads the text reader once, so it can take a minute.</p>
      <div class="skeleton" style="height: 18px; width: 70%" />
      <div class="skeleton" style="height: 18px; width: 45%" />
      <div class="skeleton" style="height: 18px; width: 60%" />
    </section>

    <!-- 3. Review -->
    <section v-else class="step">
      <div class="review-head" :class="{ 'with-photo': itemShot }">
        <img v-if="itemShot" :src="itemShot.url" alt="Your item photo" />
        <p class="small" :class="notice ? '' : 'muted'">{{ notice || 'Check the details and save.' }}</p>
      </div>
      <ItemForm v-model="details" />
      <p v-if="saveError" class="error small" role="alert">⚠ Could not save: {{ saveError }}</p>
    </section>

    <template v-if="step === 'labels' || step === 'reading' || step === 'review'" #footer>
      <template v-if="step === 'labels'">
        <button class="btn ghost" type="button" @click="fillInMyself()">Fill in myself</button>
        <button class="btn" type="button" :disabled="preparing || labelShots.length === 0" @click="readTag">Read tag</button>
      </template>
      <button v-else-if="step === 'reading'" class="btn ghost" type="button" @click="stopReading">Stop</button>
      <button
        v-else
        class="btn"
        :class="{ loading: saving }"
        type="button"
        :disabled="saving || !closet.canSave.value"
        @click="save"
      >
        Save to closet
      </button>
    </template>
  </AppSheet>
</template>

<style scoped>
.progress { margin-bottom: var(--s2) }
.bar { height: 4px; background: var(--stone); border-radius: 4px; margin-bottom: var(--s5); overflow: hidden }
.bar i { display: block; height: 100%; background: var(--coral); transition: width .3s var(--ease) }
.step { display: grid; gap: var(--s4) }
.frame { display: grid; place-items: center; aspect-ratio: 4 / 3; background: var(--stone); border-radius: var(--r-card); color: var(--soft) }
.frame svg { height: 70% }
.shots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--s2) }
.shot { position: relative; margin: 0; aspect-ratio: 3 / 4; border-radius: var(--r-tile); overflow: hidden; background: var(--stone) }
.shot.main { grid-row: span 2; grid-column: span 2; aspect-ratio: auto }
.shot img { width: 100%; height: 100%; object-fit: cover }
.shot figcaption { position: absolute; left: 8px; bottom: 8px; display: flex; gap: 6px; align-items: center; background: var(--paper); border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 600 }
.shot .remove { position: absolute; top: 4px; right: 4px; width: 32px; height: 32px; background: var(--paper) }
.reading { position: relative; border-radius: var(--r-card); overflow: hidden; aspect-ratio: 4 / 3; background: var(--stone) }
.scan-img { width: 100%; height: 100%; object-fit: cover; opacity: .75 }
.scanline { position: absolute; left: 0; right: 0; height: 3px; background: var(--coral); box-shadow: 0 0 14px var(--coral); animation: scan 1.6s ease-in-out infinite alternate }
@keyframes scan { from { top: 4% } to { top: 94% } }
.review-head { display: grid; gap: var(--s3); align-items: center }
.review-head.with-photo { grid-template-columns: 72px minmax(0, 1fr) }
.review-head img { width: 72px; height: 90px; object-fit: cover; border-radius: var(--r-tile) }
.error { color: var(--err) }
</style>
