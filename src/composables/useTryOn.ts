import { computed, ref, watch, type Ref } from 'vue'
import type { ClothingItem } from '../domain/item'
import { tryOnPhotoId, tryOnSteps } from '../domain/tryOnPlan'
import { tryOn } from '../services/tryOn'
import { useCloset } from './useCloset'

export type TryOnState = 'idle' | 'working' | 'dressed' | 'failed'

/**
 * The optional AI try-on: the user's own photo wearing the outfit, drawn by a model from the real item photos.
 * Only offered once a photo is set in Me. A finished picture is kept on the device, so it is drawn once per outfit.
 */
export function useTryOn(items: Ref<readonly ClothingItem[]>) {
  const closet = useCloset()
  const state = ref<TryOnState>('idle')
  const picture = ref('')
  const progress = ref('')
  const problem = ref('')

  const avatarId = computed(() => closet.state.settings.avatarPhotoId)
  const steps = computed(() => tryOnSteps(items.value))
  const available = computed(() => avatarId.value !== '' && steps.value.length > 0)
  const photoId = computed(() => tryOnPhotoId(avatarId.value, steps.value))

  async function showStored() {
    problem.value = ''
    picture.value = ''
    state.value = 'idle'
    if (!available.value) return
    const stored = await closet.requireCloset().findPhotoUrl(photoId.value)
    if (stored === null) return
    picture.value = stored
    state.value = 'dressed'
  }

  function explain(message: string): string {
    if (!/quota/i.test(message)) return message
    return closet.state.settings.tryOnToken === ''
      ? "Hugging Face's free GPU time for visitors without an account has run out. Add your own free Hugging Face token in Me."
      : 'Your Hugging Face GPU time has run out for now. It refills over the day.'
  }

  async function dress() {
    if (!available.value) throw new Error('Add your photo in Me to try outfits on it')
    const store = closet.requireCloset()
    const id = photoId.value
    const avatarUrl = store.photoUrl(avatarId.value)
    state.value = 'working'
    problem.value = ''
    const names = steps.value.map((s) => s.item.details.name || s.item.details.subtype || 'item')
    await tryOn(avatarUrl, steps.value, closet.state.settings.tryOnToken, (index) => {
      progress.value = `Putting on the ${names[index]} (${index + 1} of ${names.length})…`
    })
      .then(async (blob) => {
        await store.savePhotoAs(id, blob)
        await showStored()
      })
      .catch((e: Error) => {
        state.value = 'failed'
        problem.value = explain(e.message)
      })
    progress.value = ''
  }

  watch(photoId, () => void showStored(), { immediate: true })

  return { state, picture, available, progress, problem, dress }
}
