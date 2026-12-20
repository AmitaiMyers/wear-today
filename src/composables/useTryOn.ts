import { computed, ref, watch, type Ref } from 'vue'
import type { ClothingItem } from '../domain/item'
import { tryOnPhotoId, tryOnSteps } from '../domain/tryOnPlan'
import { tryOn } from '../services/tryOn'
import { useCloset } from './useCloset'

export type TryOnState = 'no-avatar' | 'ready' | 'working' | 'dressed' | 'failed'

/**
 * The avatar wearing today's outfit, drawn by a try-on model from the real item photos.
 * A finished picture is kept on the phone, so the same outfit costs nothing to show again.
 */
export function useTryOn(items: Ref<readonly ClothingItem[]>) {
  const closet = useCloset()
  const state = ref<TryOnState>('no-avatar')
  const picture = ref('')
  const progress = ref('')
  const problem = ref('')

  const avatarId = computed(() => closet.state.settings.avatarPhotoId)
  const steps = computed(() => tryOnSteps(items.value))
  const photoId = computed(() => tryOnPhotoId(avatarId.value, steps.value))
  const avatarUrl = computed(() => (avatarId.value === '' ? '' : closet.requireCloset().photoUrl(avatarId.value)))

  async function showStored() {
    problem.value = ''
    if (avatarId.value === '') {
      state.value = 'no-avatar'
      return
    }
    const stored = await closet.requireCloset().findPhotoUrl(photoId.value)
    picture.value = stored ?? ''
    state.value = stored === null ? 'ready' : 'dressed'
  }

  async function dress() {
    const store = closet.requireCloset()
    const id = photoId.value
    state.value = 'working'
    problem.value = ''
    const names = steps.value.map((s) => s.item.details.name || s.item.details.subtype || 'item')
    await tryOn(avatarUrl.value, steps.value, closet.state.settings.tryOnToken, (index) => {
      progress.value = `Putting on the ${names[index]} (${index + 1} of ${names.length})…`
    })
      .then(async (blob) => {
        await store.savePhotoAs(id, blob)
        await showStored()
      })
      .catch((e: Error) => {
        state.value = 'failed'
        problem.value = /quota/i.test(e.message)
          ? closet.state.settings.tryOnToken === ''
            ? "Hugging Face's free GPU time for visitors without an account has run out. Add your own free Hugging Face token in Me."
            : "Your Hugging Face GPU time for today has run out. It refills over the day."
          : e.message
      })
    progress.value = ''
  }

  watch(photoId, () => void showStored(), { immediate: true })

  return { state, picture, avatarUrl, steps, progress, problem, dress }
}
