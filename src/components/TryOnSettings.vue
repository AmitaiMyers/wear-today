<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { tryOnPrefix } from '../domain/tryOnPlan'
import { useCloset } from '../composables/useCloset'
import { cutOutPerson } from '../services/avatar'
import { compressPhoto } from '../services/photos'
import { isHfToken } from '../services/tryOn'
import PhotoPicker from './PhotoPicker.vue'

// The optional AI try-on: a full-body photo of the user, and their own Hugging Face token, both kept on this device.
const closet = useCloset()
type PhotoStep = 'idle' | 'cutting' | 'preview' | 'saving'
const step = ref<PhotoStep>('idle')
const result = ref<{ blob: Blob; url: string; cut: boolean } | null>(null)
const problem = ref('')
const token = ref('')
const tokenProblem = ref('')
const confirmingRemove = ref(false)

async function saveToken() {
  const value = token.value.trim()
  if (!isHfToken(value)) {
    tokenProblem.value = 'That doesn\'t look like a Hugging Face token. It starts with hf_ and is about 37 characters long.'
    return
  }
  tokenProblem.value = ''
  await closet.saveSettings({ tryOnToken: value })
  token.value = ''
}

async function removeToken() {
  confirmingRemove.value = false
  await closet.saveSettings({ tryOnToken: '' })
}

function setResult(blob: Blob, cut: boolean) {
  if (result.value) URL.revokeObjectURL(result.value.url)
  result.value = { blob, url: URL.createObjectURL(blob), cut }
  step.value = 'preview'
}

async function onPhoto(file: File) {
  problem.value = ''
  step.value = 'cutting'
  const photo = await compressPhoto(file)
  await cutOutPerson(photo)
    .then((cutout) => setResult(cutout, true))
    .catch(() => {
      problem.value = "The background couldn't be removed on this device, so this is your photo as taken."
      setResult(photo, false)
    })
}

async function savePhoto() {
  const chosen = result.value
  if (chosen === null) throw new Error('Take a photo first')
  step.value = 'saving'
  const store = closet.requireCloset()
  const previous = closet.state.settings.avatarPhotoId
  const id = await store.savePhoto(chosen.blob)
  await closet.saveSettings({ avatarPhotoId: id })
  if (previous !== '') {
    await store.deletePhoto(previous)
    await store.deletePhotosStartingWith(tryOnPrefix(previous))
  }
  URL.revokeObjectURL(chosen.url)
  result.value = null
  step.value = 'idle'
}

async function removePhoto() {
  const store = closet.requireCloset()
  const previous = closet.state.settings.avatarPhotoId
  await closet.saveSettings({ avatarPhotoId: '' })
  await store.deletePhoto(previous)
  await store.deletePhotosStartingWith(tryOnPrefix(previous))
}

onUnmounted(() => {
  if (result.value) URL.revokeObjectURL(result.value.url)
})
</script>

<template>
  <details class="card tryon">
    <summary>
      <span>
        <h3>AI try-on on your photo</h3>
        <span class="muted small">Optional. Your drawn figure works without it.</span>
      </span>
    </summary>

    <p class="muted small">
      Add a full-body photo, and Today gets a "See it on my photo" button. It sends your photo and the outfit's item photos
      to Leffa, a free try-on model on Hugging Face. Free GPU time there runs out fast without your own Hugging Face read token.
    </p>

    <div class="photo-row">
      <div class="avatar">
        <img v-if="result" :src="result.url" alt="Your new photo, preview" />
        <img v-else-if="closet.state.settings.avatarPhotoId" :src="closet.requireCloset().photoUrl(closet.state.settings.avatarPhotoId)" alt="Your try-on photo" />
        <span v-else class="muted small">No photo</span>
        <span v-if="step === 'cutting'" class="busy" role="status">Cutting you out…</span>
      </div>
      <p v-if="step === 'preview'" class="small">{{ result?.cut ? 'Background removed on this device. Keep it?' : problem }}</p>
      <p v-else class="muted small">Stand straight, facing the camera, head to toe in frame, arms a little away from your sides, in good light.</p>
    </div>
    <div v-if="step === 'preview' || step === 'saving'" class="two">
      <button class="btn ghost" type="button" :disabled="step === 'saving'" @click="step = 'idle'">Retake</button>
      <button class="btn" :class="{ loading: step === 'saving' }" type="button" :disabled="step === 'saving' || !closet.canSave.value" @click="savePhoto">Use this</button>
    </div>
    <template v-else-if="step === 'idle'">
      <PhotoPicker :camera-label="closet.state.settings.avatarPhotoId ? 'Retake full-body photo' : 'Take full-body photo'" @picked="onPhoto" />
      <button v-if="closet.state.settings.avatarPhotoId" class="link" type="button" @click="removePhoto">Remove my photo</button>
    </template>

    <h4>Hugging Face token</h4>
    <p class="small">{{ closet.state.settings.tryOnToken ? 'Your token is saved on this device.' : 'No token yet.' }}</p>
    <form class="token" @submit.prevent="saveToken">
      <input id="hf-token" v-model="token" class="input" type="password" autocomplete="off" placeholder="hf_…" aria-label="Hugging Face token" @input="tokenProblem = ''" />
      <button class="btn secondary" type="submit" :disabled="token.trim() === ''">Save</button>
    </form>
    <p v-if="tokenProblem" class="small problem" role="alert">{{ tokenProblem }}</p>
    <template v-if="closet.state.settings.tryOnToken">
      <div v-if="confirmingRemove" class="confirm" role="group" aria-label="Remove the token?">
        <span class="small">Remove the token from this device?</span>
        <button class="btn ghost" type="button" @click="confirmingRemove = false">Keep it</button>
        <button class="btn danger" type="button" @click="removeToken">Remove</button>
      </div>
      <button v-else class="link" type="button" @click="confirmingRemove = true">Remove token</button>
    </template>
  </details>
</template>

<style scoped>
.card { background: var(--card); border: 1px solid var(--line); border-radius: var(--r-card); padding: var(--s4) }
.tryon[open] { display: grid; gap: var(--s3) }
summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: var(--s3) }
summary::-webkit-details-marker { display: none }
summary::after { content: '+'; font-size: 22px; color: var(--soft) }
.tryon[open] summary::after { content: '–' }
summary > span { display: grid; gap: 2px }
h4 { margin: var(--s2) 0 0; font-size: 15px }
.photo-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: var(--s3); align-items: center }
.avatar { position: relative; height: 140px; border-radius: var(--r-btn); background: var(--stone); display: grid; place-items: center; overflow: hidden }
.avatar img { height: 100%; width: 100%; object-fit: contain }
.busy { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; background: color-mix(in srgb, var(--stone) 80%, transparent); font-size: 12px; font-weight: 600 }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s2) }
.token { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--s2) }
.confirm { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: var(--s2); align-items: center }
.link { justify-self: start; border: 0; background: none; padding: 0; color: var(--ink); text-decoration: underline; cursor: pointer; font-size: 13px; min-height: 32px }
.problem { color: var(--err) }
</style>
