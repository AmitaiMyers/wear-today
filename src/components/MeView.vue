<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { placeLabel } from '../domain/place'
import { tryOnPrefix } from '../domain/tryOnPlan'
import { useCloset } from '../composables/useCloset'
import { cutOutPerson } from '../services/avatar'
import { calendarConfigured } from '../services/calendar'
import { compressPhoto } from '../services/photos'
import CityPicker from './CityPicker.vue'
import PhotoPicker from './PhotoPicker.vue'

const closet = useCloset()
type AvatarStep = 'idle' | 'cutting' | 'preview' | 'saving'
const step = ref<AvatarStep>('idle')
const result = ref<{ blob: Blob; url: string; cut: boolean } | null>(null)
const problem = ref('')
const token = ref('')
const tokenProblem = ref('')

async function saveToken() {
  const value = token.value.trim()
  if (value !== '' && !value.startsWith('hf_')) {
    tokenProblem.value = 'A Hugging Face token starts with hf_.'
    return
  }
  tokenProblem.value = ''
  await closet.saveSettings({ tryOnToken: value })
  token.value = ''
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
      problem.value = "I couldn't cut out the background on this phone, so this is your photo as taken."
      setResult(photo, false)
    })
}

async function saveAvatar() {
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

onUnmounted(() => {
  if (result.value) URL.revokeObjectURL(result.value.url)
})
</script>

<template>
  <div class="me">
    <h1>Me</h1>

    <section class="card">
      <h3>Your avatar</h3>
      <div class="avatar-row">
        <div class="avatar">
          <img v-if="result" :src="result.url" alt="Your new avatar, preview" />
          <img v-else-if="closet.state.settings.avatarPhotoId" :src="closet.requireCloset().photoUrl(closet.state.settings.avatarPhotoId)" alt="Your avatar" />
          <span v-else class="muted small">No photo yet</span>
          <span v-if="step === 'cutting'" class="busy" role="status">Cutting you out…</span>
        </div>
        <div class="avatar-copy">
          <p v-if="step === 'preview'" class="small">{{ result?.cut ? 'Background removed on your phone. Keep it?' : problem }}</p>
          <p v-else class="muted small">Stand straight, facing the camera, head to toe in frame, arms a little away from your sides, in good light. Fitted, plain clothes give the best try-on.</p>
        </div>
      </div>
      <template v-if="step === 'preview' || step === 'saving'">
        <div class="two">
          <button class="btn ghost" type="button" :disabled="step === 'saving'" @click="step = 'idle'">Retake</button>
          <button class="btn" :class="{ loading: step === 'saving' }" type="button" :disabled="step === 'saving' || !closet.canSave.value" @click="saveAvatar">Use this</button>
        </div>
      </template>
      <PhotoPicker v-else-if="step === 'idle'" :camera-label="closet.state.settings.avatarPhotoId ? 'Retake full-body photo' : 'Take full-body photo'" @picked="onPhoto" />
    </section>

    <section class="card">
      <h3>Where you are</h3>
      <p class="muted small">{{ closet.state.settings.place ? `Forecast for ${placeLabel(closet.state.settings.place)}.` : 'No city yet.' }}</p>
      <CityPicker :current="closet.state.settings.place" @pick="(place) => closet.saveSettings({ place })" />
    </section>

    <section class="card">
      <h3>Calendar</h3>
      <p class="muted small">
        {{ calendarConfigured
          ? "Today's events are read from your Google Calendar on this phone. Google asks once. Words like dinner, meeting or wedding make the outfit dressier."
          : "Google Calendar isn't connected to this app yet, so every day is planned as casual." }}
      </p>
    </section>

    <section class="card">
      <h3>Try-on</h3>
      <p class="muted small">
        Put it on me uses Leffa, a free try-on model on Hugging Face's shared GPUs. Without an account the free GPU time runs out fast.
        Your own Hugging Face read token gives you more, and it stays on this phone.
      </p>
      <p class="small">{{ closet.state.settings.tryOnToken ? 'Your token is saved on this phone.' : 'No token yet.' }}</p>
      <form class="token" @submit.prevent="saveToken">
        <input id="hf-token" v-model="token" class="input" type="password" autocomplete="off" placeholder="hf_…" aria-label="Hugging Face token" />
        <button class="btn secondary" type="submit" :disabled="token.trim() === ''">Save</button>
      </form>
      <button v-if="closet.state.settings.tryOnToken" class="link" type="button" @click="closet.saveSettings({ tryOnToken: '' })">Remove token</button>
      <p v-if="tokenProblem" class="small problem" role="alert">{{ tokenProblem }}</p>
    </section>

    <section class="card row">
      <div>
        <h3>Example item</h3>
        <p class="muted small">The olive Uniqlo pants in your closet.</p>
      </div>
      <button class="btn secondary" type="button" @click="closet.setHideExample(!closet.state.settings.hideExample)">
        {{ closet.state.settings.hideExample ? 'Show' : 'Hide' }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.me { display: grid; gap: var(--s4); padding-top: var(--s2) }
.card { background: var(--card); border: 1px solid var(--line); border-radius: var(--r-card); padding: var(--s4); display: grid; gap: var(--s3) }
.row { grid-template-columns: minmax(0, 1fr) auto; align-items: center }
.avatar-row { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: var(--s4); align-items: center }
.avatar { position: relative; height: 180px; border-radius: var(--r-btn); background: var(--stone); display: grid; place-items: center; overflow: hidden }
.avatar img { height: 100%; width: 100%; object-fit: contain }
.busy { position: absolute; inset: 0; display: grid; place-items: center; background: color-mix(in srgb, var(--stone) 80%, transparent); font-size: 13px; font-weight: 600 }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s2) }
.token { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--s2) }
.link { justify-self: start; border: 0; background: none; padding: 0; color: var(--ink); text-decoration: underline; cursor: pointer; font-size: 13px; min-height: 32px }
.problem { color: var(--err) }
</style>
