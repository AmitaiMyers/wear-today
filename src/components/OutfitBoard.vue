<script setup lang="ts">
import { toRef } from 'vue'
import { CATEGORY_LABELS, describeItem, type ClothingItem } from '../domain/item'
import { useTryOn } from '../composables/useTryOn'

const props = defineProps<{ items: readonly ClothingItem[] }>()
defineEmits<{ open: [id: string]; setAvatar: [] }>()
const tryOn = useTryOn(toRef(props, 'items'))
</script>

<template>
  <div class="board">
    <figure class="me">
      <button v-if="tryOn.state.value === 'no-avatar'" class="add-me" type="button" @click="$emit('setAvatar')">
        <svg viewBox="0 0 60 140" aria-hidden="true"><circle cx="30" cy="16" r="12" /><path d="M10 40q20-8 40 0l4 50H46l-2 46H34l-4-40-4 40H16l-2-46H6z" /></svg>
        Add your photo
      </button>
      <template v-else>
        <img
          :src="tryOn.state.value === 'dressed' ? tryOn.picture.value : tryOn.avatarUrl.value"
          :class="{ fading: tryOn.state.value === 'working', photo: tryOn.state.value === 'dressed' }"
          :alt="tryOn.state.value === 'dressed' ? 'You, wearing today\'s outfit' : 'You'"
        />
        <figcaption v-if="tryOn.state.value === 'working'" class="note" role="status">{{ tryOn.progress.value || 'Starting…' }}</figcaption>
        <figcaption v-else-if="tryOn.state.value !== 'dressed' && tryOn.steps.value.length" class="dress">
          <button class="btn small-btn" type="button" @click="tryOn.dress()">{{ tryOn.state.value === 'failed' ? 'Try again' : 'Put it on me' }}</button>
        </figcaption>
      </template>
    </figure>
    <ul class="pieces" aria-label="Today's outfit">
      <li v-for="(item, i) in items" :key="item.id" :style="{ animationDelay: `${i * 60}ms` }">
        <button class="piece" type="button" @click="$emit('open', item.id)">
          <img :src="item.source.photoUrl" alt="" />
          <span>
            <small class="muted">{{ CATEGORY_LABELS[item.details.category] }}</small>
            {{ describeItem(item.details) }}
          </span>
        </button>
      </li>
    </ul>
  </div>
  <p v-if="tryOn.state.value === 'ready'" class="small muted">Put it on me sends your photo and these item photos to the free Leffa try-on model on Hugging Face. It takes about a minute.</p>
  <p v-if="tryOn.problem.value" class="small problem" role="alert">⚠ The try-on didn't work: {{ tryOn.problem.value }}</p>
</template>

<style scoped>
.board { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: var(--s3); background: var(--stone); border-radius: var(--r-card); padding: var(--s3); min-height: 380px }
.me { position: relative; margin: 0; display: grid; place-items: end center; overflow: hidden; border-radius: var(--r-btn) }
.me img { max-height: 440px; width: 100%; object-fit: contain; object-position: bottom; filter: drop-shadow(0 8px 12px rgb(0 0 0 / .18)); transition: opacity .3s var(--ease) }
.me img.photo { object-fit: cover; height: 100%; filter: none; border-radius: var(--r-btn) }
.me img.fading { opacity: .55 }
.note { position: absolute; left: 0; right: 0; bottom: 6px; margin: 0 4px; padding: 4px 8px; border-radius: 8px; background: var(--paper); font-size: 11px; font-weight: 600; text-align: center }
.dress { position: absolute; left: 0; right: 0; bottom: 8px; display: grid; justify-items: center }
.small-btn { min-height: 40px; padding: 0 var(--s4); font-size: 14px }
.add-me { border: 2px dashed var(--line); border-radius: var(--r-btn); background: transparent; width: 100%; height: 100%; display: grid; place-items: center; align-content: center; gap: var(--s2); color: var(--soft); font-weight: 600; cursor: pointer }
.add-me svg { width: 60px; fill: currentColor; opacity: .35 }
.pieces { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; justify-content: center; gap: var(--s2) }
.pieces li { animation: rise .35s var(--ease) both }
.piece { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: var(--s2); align-items: center; width: 100%; padding: 6px; border: 0; border-radius: 12px; background: var(--card); text-align: left; cursor: pointer; font-size: 13px; font-weight: 600; line-height: 1.25 }
.piece img { width: 64px; height: 72px; object-fit: cover; border-radius: 8px }
.piece small { display: block; font-weight: 500; font-size: 11px }
.problem { color: var(--err) }
</style>
