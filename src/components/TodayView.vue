<script setup lang="ts">
import { computed, ref } from 'vue'
import { MANUAL_WEATHER, type Weather } from '../domain/day'
import { FORMALITY_LABELS } from '../domain/item'
import type { Place } from '../domain/place'
import { useToday } from '../composables/useToday'
import CityPicker from './CityPicker.vue'
import OutfitBoard from './OutfitBoard.vue'

const emit = defineEmits<{ scan: []; open: [id: string]; me: [] }>()
const today = useToday()
const { closet } = today
const settings = computed(() => closet.state.settings)
const rainy = ref(false)
const acting = ref<'swap' | 'wear' | null>(null)

const weatherLine = computed(() => {
  const w = today.plan.value?.weather
  if (!w) return ''
  const rain = w.rainChance >= 30 ? ` · ${w.rainChance}% rain` : ''
  return `${Math.round(w.minC)}–${Math.round(w.maxC)}° · feels ${Math.round(w.feelsLikeC)}°${rain}`
})

async function act(kind: 'swap' | 'wear') {
  acting.value = kind
  await (kind === 'swap' ? today.swap() : today.wearIt())
  acting.value = null
}

function useManual(weather: Weather) {
  void today.makePlan({ ...weather, rainChance: rainy.value ? 70 : 0, summary: rainy.value ? `${weather.summary}, rain` : weather.summary })
}

async function pickPlace(place: Place) {
  await closet.saveSettings({ place })
}
</script>

<template>
  <div class="today">
    <p class="muted small">{{ today.dateLabel }}</p>

    <!-- Where are you? -->
    <section v-if="settings.place === null" class="card">
      <h1>Where are you today?</h1>
      <p class="muted">The forecast for this city shapes your outfit. You can change it in Me.</p>
      <CityPicker :current="settings.place" @pick="pickPlace" />
    </section>

    <!-- Closet not ready for an outfit -->
    <section v-else-if="today.missing.value.length" class="card">
      <h1>Almost ready to dress you</h1>
      <p class="muted">Scan {{ today.missing.value.join(' and ') }} and I can put together your first outfit.</p>
      <button class="btn" type="button" @click="emit('scan')">Scan an item</button>
    </section>

    <!-- Today's outfit -->
    <template v-else-if="today.outfit.value && today.plan.value">
      <h1>Today in {{ today.placeName.value }}</h1>
      <div class="chips" aria-label="Today's conditions">
        <span class="chip static">{{ today.plan.value.weather.summary }} · {{ weatherLine }}</span>
        <span v-for="e in today.plan.value.events.slice(0, 3)" :key="e.time + e.title" class="chip static">{{ e.time }} {{ e.title }}</span>
        <span class="chip static">{{ FORMALITY_LABELS[today.plan.value.dressLevel] }}</span>
      </div>
      <OutfitBoard :items="today.outfit.value.items" @open="emit('open', $event)" @set-avatar="emit('me')" />
      <p class="why">{{ today.outfit.value.reason }}</p>
      <div class="actions">
        <button class="btn secondary" :class="{ loading: acting === 'swap' }" type="button" :disabled="acting !== null || today.plan.value.choices.length < 2" @click="act('swap')">
          Swap
        </button>
        <button v-if="today.plan.value.worn" class="btn worn" type="button" disabled>✓ Wearing it today</button>
        <button v-else class="btn" :class="{ loading: acting === 'wear' }" type="button" :disabled="acting !== null" @click="act('wear')">
          Wearing it
        </button>
      </div>
      <p class="small muted">Option {{ today.plan.value.choiceIndex + 1 }} of {{ today.plan.value.choices.length }} · <button class="link" type="button" :disabled="today.planning.value" @click="today.makePlan()">Plan again</button></p>
    </template>

    <!-- Ready to plan -->
    <section v-else class="card">
      <h1>Ready for {{ today.placeName.value }}</h1>
      <p class="muted">I'll check your Google Calendar and the forecast, then match colours across your closet.</p>
      <button v-if="!today.needsManualWeather.value" class="btn" :class="{ loading: today.planning.value }" type="button" :disabled="today.planning.value || !closet.canSave.value" @click="today.makePlan()">
        Plan today's outfit
      </button>
    </section>

    <p v-if="today.progress.value" class="small muted" role="status">{{ today.progress.value }}</p>
    <p v-if="today.problem.value" class="small problem" role="alert">⚠ {{ today.problem.value }}</p>
    <p v-if="today.calendarNote.value" class="small muted">{{ today.calendarNote.value }}</p>

    <section v-if="today.needsManualWeather.value && !today.planning.value" class="card">
      <h3>How does it feel outside?</h3>
      <div class="chips">
        <button v-for="m in MANUAL_WEATHER" :key="m.label" class="chip" type="button" @click="useManual(m.weather)">{{ m.label }}</button>
      </div>
      <label class="rain"><input id="rainy" v-model="rainy" type="checkbox" /> Rain expected</label>
    </section>
  </div>
</template>

<style scoped>
.today { display: grid; gap: var(--s4); padding-top: var(--s2) }
.card { display: grid; gap: var(--s3); background: var(--card); border: 1px solid var(--line); border-radius: var(--r-card); padding: var(--s4) }
.card h1 { font-size: 34px }
.chip.static { cursor: default; white-space: normal; text-align: left; min-height: 30px; font-size: 13px }
.why { font-size: 15px; color: var(--soft) }
.actions { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: var(--s2) }
.worn { background: var(--ok); opacity: 1 }
.worn[disabled] { opacity: 1 }
.link { border: 0; background: none; padding: 0; color: var(--ink); text-decoration: underline; cursor: pointer; font-size: 13px }
.problem { color: var(--err) }
.rain { display: flex; gap: var(--s2); align-items: center; min-height: 44px }
.rain input { width: 22px; height: 22px }
</style>
