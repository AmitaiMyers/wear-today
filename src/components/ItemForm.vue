<script setup lang="ts">
import { ref } from 'vue'
import { nearestColourName } from '../domain/colour'
import {
  CATEGORIES,
  CATEGORY_LABELS,
  FORMALITIES,
  FORMALITY_LABELS,
  PATTERNS,
  WARMTH_LEVELS,
  capitalise,
  type ItemDetails,
} from '../domain/item'

// The parent owns a cloned draft; this form edits it in place.
const details = defineModel<ItemDetails>({ required: true })
const newColour = ref('#8a8f98')

const TEXT_FIELDS = [
  ['brand', 'Brand'],
  ['size', 'Size'],
  ['fit', 'Fit'],
  ['material', 'Fabric'],
  ['care', 'Care'],
  ['productCode', 'Product code'],
  ['price', 'Price'],
  ['madeIn', 'Made in'],
] as const

const WARMTH_HINTS = ['Very light', 'Light', 'Mid', 'Warm', 'Very warm'] as const

function addColour() {
  details.value.colours.push({ name: nearestColourName(newColour.value), hex: newColour.value })
}
function removeColour(index: number) {
  details.value.colours.splice(index, 1)
}
</script>

<template>
  <form class="form" @submit.prevent>
    <label class="field">
      <span>Name</span>
      <input id="item-name" v-model.trim="details.name" class="input" placeholder="e.g. Stretch ankle pants" />
    </label>

    <fieldset class="group">
      <legend>Type</legend>
      <div class="chips">
        <button
          v-for="c in CATEGORIES"
          :key="c"
          class="chip"
          type="button"
          :aria-pressed="details.category === c"
          @click="details.category = c"
        >
          {{ CATEGORY_LABELS[c] }}
        </button>
      </div>
    </fieldset>

    <fieldset class="group">
      <legend>Colours</legend>
      <div class="chips">
        <span v-for="(c, i) in details.colours" :key="i" class="chip static">
          <span class="dot" :style="{ background: c.hex }" />{{ capitalise(c.name) }}
          <button class="remove" type="button" :aria-label="`Remove ${c.name}`" @click="removeColour(i)">×</button>
        </span>
        <span class="chip static add">
          <input id="new-colour" v-model="newColour" type="color" aria-label="Pick a colour to add" />
          <button class="link" type="button" @click="addColour">Add colour</button>
        </span>
      </div>
    </fieldset>

    <fieldset class="group">
      <legend>Warmth</legend>
      <div class="segmented" role="radiogroup" aria-label="Warmth">
        <button
          v-for="w in WARMTH_LEVELS"
          :key="w"
          type="button"
          role="radio"
          :aria-checked="details.warmth === w"
          :class="{ on: details.warmth === w }"
          @click="details.warmth = w"
        >
          {{ w }}<small>{{ WARMTH_HINTS[w - 1] }}</small>
        </button>
      </div>
    </fieldset>

    <fieldset class="group">
      <legend>Dress level</legend>
      <div class="segmented" role="radiogroup" aria-label="Dress level">
        <button
          v-for="f in FORMALITIES"
          :key="f"
          type="button"
          role="radio"
          :aria-checked="details.formality === f"
          :class="{ on: details.formality === f }"
          @click="details.formality = f"
        >
          {{ FORMALITY_LABELS[f] }}
        </button>
      </div>
    </fieldset>

    <div class="two">
      <label class="field">
        <span>Kind</span>
        <input id="item-subtype" v-model.trim="details.subtype" class="input" placeholder="e.g. ankle pants" />
      </label>
      <label class="field">
        <span>Pattern</span>
        <select id="item-pattern" v-model="details.pattern" class="input">
          <option v-for="p in PATTERNS" :key="p" :value="p">{{ capitalise(p) }}</option>
        </select>
      </label>
    </div>

    <details class="tag" open>
      <summary>From the tag</summary>
      <div class="two">
        <label v-for="[key, label] in TEXT_FIELDS" :key="key" class="field">
          <span>{{ label }}</span>
          <input :id="`item-${key}`" v-model.trim="details[key]" class="input" />
        </label>
      </div>
    </details>
  </form>
</template>

<style scoped>
.form { display: grid; gap: var(--s5) }
.group { border: 0; margin: 0; padding: 0; display: grid; gap: var(--s2) }
legend { font-size: 13px; font-weight: 600; padding: 0; margin-bottom: var(--s2) }
.chip.static { cursor: default }
.remove { border: 0; background: none; font-size: 18px; line-height: 1; cursor: pointer; padding: 0 0 0 4px; color: var(--soft); min-width: 24px; min-height: 24px }
.add input { width: 26px; height: 26px; border: 0; padding: 0; background: none; cursor: pointer }
.link { border: 0; background: none; font-weight: 600; cursor: pointer; padding: 0 }
.segmented { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); background: var(--stone); border-radius: 12px; padding: 4px; gap: 4px }
.segmented button {
  border: 0; background: none; border-radius: 9px; min-height: 44px; cursor: pointer;
  font-weight: 600; font-size: 14px; display: grid; place-items: center; line-height: 1.1; padding: 4px;
  transition: background .2s var(--ease);
}
.segmented small { font-weight: 400; font-size: 11px; color: var(--soft) }
.segmented .on { background: var(--card); box-shadow: 0 1px 3px rgb(0 0 0 / .12) }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s3) }
.tag summary { font-weight: 600; cursor: pointer; margin-bottom: var(--s3); min-height: 32px }
</style>
