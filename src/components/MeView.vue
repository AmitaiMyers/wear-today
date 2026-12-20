<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCloset } from '../composables/useCloset'
import { EMPTY_FIGURE } from '../domain/garment'
import { capitalise } from '../domain/item'
import { BUILDS, DEFAULT_LOOK, HAIR_COLOURS, HAIR_STYLES, SKIN_TONES, type Look } from '../domain/look'
import { placeLabel, type Place } from '../domain/place'
import { calendarConfigured } from '../services/calendar'
import CityPicker from './CityPicker.vue'
import FigureDrawing from './FigureDrawing.vue'
import TryOnSettings from './TryOnSettings.vue'

const closet = useCloset()
const changingPlace = ref(false)
const look = computed(() => closet.state.settings.look ?? DEFAULT_LOOK)
const place = computed(() => closet.state.settings.place)

async function pickPlace(next: Place) {
  changingPlace.value = false
  await closet.saveSettings({ place: next })
}

/** Each choice saves straight away: it is one tap to change back. */
async function choose(change: Partial<Look>) {
  await closet.saveSettings({ look: { ...look.value, ...change } })
}
</script>

<template>
  <div class="me">
    <h1>Me</h1>

    <section class="card">
      <div>
        <h3>Your figure</h3>
        <p class="muted small">Today's outfits are drawn on this figure in the real colours of your clothes.</p>
      </div>
      <div class="preview">
        <FigureDrawing :look="look" :dressed="EMPTY_FIGURE" label="Your figure" />
      </div>

      <fieldset :disabled="!closet.canSave.value">
        <legend>Skin</legend>
        <div class="swatches" role="radiogroup" aria-label="Skin">
          <button v-for="(tone, i) in SKIN_TONES" :key="tone" class="swatch" type="button" role="radio" :aria-checked="look.skin === tone" :aria-label="`Skin tone ${i + 1} of ${SKIN_TONES.length}`" :style="{ background: tone }" @click="choose({ skin: tone })" />
        </div>
      </fieldset>

      <fieldset :disabled="!closet.canSave.value">
        <legend>Hair colour</legend>
        <div class="swatches" role="radiogroup" aria-label="Hair colour">
          <button v-for="[name, hex] in HAIR_COLOURS" :key="hex" class="swatch" type="button" role="radio" :aria-checked="look.hair === hex" :aria-label="name" :style="{ background: hex }" @click="choose({ hair: hex })" />
        </div>
      </fieldset>

      <fieldset :disabled="!closet.canSave.value">
        <legend>Hair</legend>
        <div class="options" role="radiogroup" aria-label="Hair">
          <button v-for="style in HAIR_STYLES" :key="style" class="option" type="button" role="radio" :aria-checked="look.hairStyle === style" @click="choose({ hairStyle: style })">{{ capitalise(style) }}</button>
        </div>
      </fieldset>

      <fieldset :disabled="!closet.canSave.value">
        <legend>Build</legend>
        <div class="options" role="radiogroup" aria-label="Build">
          <button v-for="build in BUILDS" :key="build" class="option" type="button" role="radio" :aria-checked="look.build === build" @click="choose({ build })">{{ capitalise(build) }}</button>
        </div>
      </fieldset>
    </section>

    <section class="card">
      <div class="row">
        <div>
          <h3>Where you are</h3>
          <p class="muted small">{{ place ? `Outfits follow the forecast for ${placeLabel(place)}.` : 'No city set yet.' }}</p>
        </div>
        <button v-if="!changingPlace" class="btn secondary" type="button" @click="changingPlace = true">{{ place ? 'Change' : 'Set' }}</button>
      </div>
      <CityPicker v-if="changingPlace" :current="place" @pick="pickPlace" />
    </section>

    <section class="card">
      <h3>Calendar</h3>
      <p class="muted small">
        {{ calendarConfigured
          ? "Today's events are read from your Google Calendar on this device. Google asks once. Words like dinner, meeting or wedding make the outfit dressier."
          : "Google Calendar isn't connected to this app yet, so every day is planned as casual." }}
      </p>
    </section>

    <TryOnSettings />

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
.card { background: var(--card); border: 1px solid var(--line); border-radius: var(--r-card); padding: var(--s4); display: grid; gap: var(--s4) }
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--s3) }
.preview { height: 300px; border-radius: var(--r-btn); background: var(--stone); padding: var(--s3) 0 var(--s1) }
fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: var(--s2) }
legend { padding: 0; margin-bottom: var(--s2); font-size: 13px; font-weight: 600 }
.swatches { display: flex; flex-wrap: wrap; gap: var(--s3) }
.swatch {
  width: 36px; height: 36px; border-radius: 50%; border: 0; padding: 0; cursor: pointer;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / .12); transition: transform .12s var(--ease), box-shadow .15s;
}
.swatch:active { transform: scale(.92) }
.swatch[aria-checked=true] { box-shadow: inset 0 0 0 1px rgb(0 0 0 / .12), 0 0 0 2px var(--card), 0 0 0 4px var(--ink) }
.options { display: grid; gap: var(--s2); grid-template-columns: repeat(3, minmax(0, 1fr)) }
.option {
  min-height: 40px; border-radius: 999px; border: 1px solid var(--line); background: var(--card);
  font-size: 14px; font-weight: 500; cursor: pointer; transition: background .15s, color .15s, transform .12s var(--ease);
}
.option:active { transform: scale(.96) }
.option[aria-checked=true] { background: var(--ink); color: var(--paper); border-color: var(--ink) }
fieldset:disabled { opacity: .5 }
</style>
