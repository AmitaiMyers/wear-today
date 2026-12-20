<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue'
import { dressFigure } from '../domain/garment'
import { describeItem, type ClothingItem } from '../domain/item'
import { DEFAULT_LOOK } from '../domain/look'
import { useCloset } from '../composables/useCloset'
import { useTryOn } from '../composables/useTryOn'
import FigureDrawing from './FigureDrawing.vue'
import ItemPicture from './ItemPicture.vue'

// The day's outfit as a stage: the drawn figure wearing it, large; the real pieces in a row underneath.
// With a photo set in Me, the stage can switch to an AI try-on of the outfit on that photo.
const props = defineProps<{ items: readonly ClothingItem[] }>()
defineEmits<{ open: [id: string]; setAvatar: [] }>()
const closet = useCloset()
const look = computed(() => closet.state.settings.look ?? DEFAULT_LOOK)
const dressed = computed(() => dressFigure(props.items))
const outfitKey = computed(() => props.items.map((item) => item.id).join())
const label = computed(() => `A drawing of you wearing ${props.items.map((item) => describeItem(item.details)).join(', ')}`)

const tryOn = useTryOn(toRef(props, 'items'))
const onPhoto = ref(false)
watch(outfitKey, () => (onPhoto.value = false))

async function showOnPhoto() {
  onPhoto.value = true
  if (tryOn.state.value !== 'dressed') await tryOn.dress()
  if (tryOn.state.value !== 'dressed') onPhoto.value = false
}
</script>

<template>
  <section class="outfit" aria-label="Today's outfit">
    <figure class="stage">
      <Transition name="swap" mode="out-in">
        <img v-if="onPhoto && tryOn.state.value === 'dressed'" :key="tryOn.picture.value" class="photo" :src="tryOn.picture.value" alt="Your photo, wearing today's outfit" />
        <FigureDrawing v-else :key="outfitKey" :look="look" :dressed="dressed" :label="label" :class="{ fading: tryOn.state.value === 'working' }" />
      </Transition>
      <button v-if="closet.state.settings.look === null" class="pill make-me" type="button" @click="$emit('setAvatar')">Make it look like you</button>
      <template v-if="tryOn.available.value">
        <p v-if="tryOn.state.value === 'working'" class="pill status" role="status">{{ tryOn.progress.value || 'Starting…' }}</p>
        <button v-else-if="onPhoto" class="pill view" type="button" @click="onPhoto = false">Back to the drawing</button>
        <button v-else class="pill view" type="button" @click="showOnPhoto">See it on my photo</button>
      </template>
    </figure>

    <p v-if="tryOn.problem.value" class="small problem" role="alert">⚠ The try-on didn't work: {{ tryOn.problem.value }}</p>

    <ul class="pieces">
      <li v-for="(item, i) in items" :key="item.id" :style="{ animationDelay: `${i * 60}ms` }">
        <button class="piece" type="button" :aria-label="`Open ${describeItem(item.details)}`" @click="$emit('open', item.id)">
          <span class="thumb"><ItemPicture :item="item" /></span>
          <span class="name">{{ item.details.name || item.details.subtype }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.outfit { display: grid; gap: var(--s3) }
.stage {
  position: relative; margin: 0;
  height: min(58vh, 540px); min-height: 380px;
  border-radius: var(--r-card); overflow: hidden;
  background: radial-gradient(120% 80% at 50% 100%, color-mix(in srgb, var(--ink) 8%, var(--stone)) 0%, var(--stone) 60%);
  padding: var(--s4) var(--s4) var(--s2);
}
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
.fading { opacity: .55; transition: opacity .3s var(--ease) }
.pill {
  position: absolute; border: 0; border-radius: 999px; padding: var(--s2) var(--s4); margin: 0;
  background: color-mix(in srgb, var(--paper) 90%, transparent); backdrop-filter: blur(8px);
  color: var(--ink); font-size: 13px; font-weight: 600; white-space: nowrap;
  box-shadow: 0 4px 14px rgb(0 0 0 / .1);
}
button.pill { cursor: pointer }
.make-me { right: var(--s3); top: var(--s3) }
.view, .status { left: 50%; bottom: var(--s3); transform: translateX(-50%) }
.swap-enter-active, .swap-leave-active { transition: opacity .22s var(--ease), transform .22s var(--ease) }
.swap-enter-from { opacity: 0; transform: translateY(6px) }
.swap-leave-to { opacity: 0 }
.problem { color: var(--err) }
.pieces { list-style: none; margin: 0; padding: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: var(--s2) }
.pieces li { animation: rise .35s var(--ease) both }
.piece { width: 100%; padding: 0; border: 0; background: none; cursor: pointer; display: grid; gap: 4px; text-align: center; font-size: 11px; font-weight: 500; color: var(--soft) }
.thumb { display: block; aspect-ratio: 4 / 5; border-radius: var(--r-tile); overflow: hidden; background: var(--stone); transition: transform .15s var(--ease) }
.piece:active .thumb { transform: scale(.95) }
.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
</style>
