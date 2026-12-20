<script setup lang="ts">
import { computed, ref } from 'vue'
import { dressLevelFor, MANUAL_WEATHER, type Weather } from '../domain/day'
import { EMPTY_FIGURE } from '../domain/garment'
import { capitalise, FORMALITY_LABELS } from '../domain/item'
import { DEFAULT_LOOK } from '../domain/look'
import type { Place } from '../domain/place'
import { useToday } from '../composables/useToday'
import CityPicker from './CityPicker.vue'
import FigureDrawing from './FigureDrawing.vue'
import OutfitBoard from './OutfitBoard.vue'

const emit = defineEmits<{ scan: []; open: [id: string]; me: [] }>()
const today = useToday()
const { closet } = today
const settings = computed(() => closet.state.settings)
const rainy = ref(false)
const acting = ref<'swap' | 'wear' | null>(null)

const plan = computed(() => today.plan.value)
/** The planned day's weather, or today's forecast before anything is planned. */
const weather = computed(() => {
  const w = plan.value?.weather ?? today.forecast.value
  if (!w) return null
  return {
    summary: capitalise(w.summary),
    range: `${Math.round(w.minC)}–${Math.round(w.maxC)}°, feels ${Math.round(w.feelsLikeC)}°`,
    rain: w.rainChance >= 30 ? ` · ${w.rainChance}% rain` : '',
    icon: w.rainChance >= 40 ? 'rain' : w.maxC >= 22 ? 'sun' : 'cloud',
  }
})
const dressLine = computed(() => {
  const p = plan.value
  if (!p) return ''
  const because = dressLevelFor(p.events).because
  const level = FORMALITY_LABELS[p.dressLevel]
  if (because) return `${level} for ${because.title} at ${because.time}`
  return p.events.length ? `${level} · ${p.events.length} ${p.events.length === 1 ? 'event' : 'events'} today` : `${level} · nothing on your calendar`
})

const ICONS: Record<string, string> = {
  sun: 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 9a3 3 0 100 6 3 3 0 000-6z',
  cloud: 'M7 18h10a4 4 0 000-8 5.5 5.5 0 00-10.6 1.5A3.3 3.3 0 007 18z',
  rain: 'M7 14h10a4 4 0 000-8 5.5 5.5 0 00-10.6 1.5A3.3 3.3 0 007 14zM9 17l-1 3M13 17l-1 3M17 17l-1 3',
}

async function act(kind: 'swap' | 'wear') {
  acting.value = kind
  await (kind === 'swap' ? today.swap() : today.wearIt())
  acting.value = null
}

function useManual(base: Weather) {
  void today.makePlan({ ...base, rainChance: rainy.value ? 70 : 0, summary: rainy.value ? `${base.summary}, rain` : base.summary })
}

async function pickPlace(place: Place) {
  await closet.saveSettings({ place })
}
</script>

<template>
  <div class="today">
    <p class="date small muted">{{ today.dateLabel }}</p>

    <!-- 1. Where are you? -->
    <section v-if="settings.place === null" class="intro">
      <h1>Where are you today?</h1>
      <p class="muted">Your outfit follows this city's forecast. You can change it any time in Me.</p>
      <CityPicker :current="settings.place" @pick="pickPlace" />
    </section>

    <template v-else>
      <header class="head">
        <h1>Today in {{ today.placeName.value }}</h1>
        <p v-if="weather" class="line">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS[weather.icon]" /></svg>
          <span><b>{{ weather.summary }}</b> · {{ weather.range }}{{ weather.rain }}</span>
        </p>
        <p v-else-if="today.forecastProblem.value" class="line small muted">{{ today.forecastProblem.value }}</p>
        <p v-else class="line small muted" role="status"><span class="spinner" aria-hidden="true" />Checking the forecast…</p>
        <p v-if="dressLine" class="line muted">{{ dressLine }}</p>
      </header>

      <!-- 2. Closet can't make an outfit yet -->
      <section v-if="today.missing.value.length" class="intro">
        <h2>Almost ready to dress you</h2>
        <p class="muted">Add {{ today.missing.value.join(' and ') }} and I'll put together your first outfit for this weather.</p>
        <button class="btn block" type="button" @click="emit('scan')">Add an item</button>
      </section>

      <!-- 3. Today's outfit -->
      <template v-else-if="today.outfit.value && plan">
        <OutfitBoard :items="today.outfit.value.items" @open="emit('open', $event)" @set-avatar="emit('me')" />

        <p class="why">{{ today.outfit.value.reason }}</p>

        <div class="actions">
          <button
            class="btn secondary"
            :class="{ loading: acting === 'swap' }"
            type="button"
            :disabled="acting !== null || plan.choices.length < 2"
            @click="act('swap')"
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3" /></svg> Swap
          </button>
          <button v-if="plan.worn" class="btn worn" type="button" disabled>✓ Wearing it today</button>
          <button v-else class="btn" :class="{ loading: acting === 'wear' }" type="button" :disabled="acting !== null" @click="act('wear')">
            Wearing it
          </button>
        </div>
        <p class="small muted meta">
          Look {{ plan.choiceIndex + 1 }} of {{ plan.choices.length }} ·
          <button class="link" type="button" :disabled="today.planning.value" @click="today.makePlan()">Plan again</button>
        </p>
      </template>

      <!-- 4. Ready to plan -->
      <section v-else class="ready">
        <div class="stage">
          <FigureDrawing :look="settings.look ?? DEFAULT_LOOK" :dressed="EMPTY_FIGURE" label="A drawing of you, waiting for today's outfit" />
        </div>
        <p class="muted">I'll check your Google Calendar and the forecast, then put together colours from your closet.</p>
        <button
          v-if="!today.needsManualWeather.value"
          class="btn block"
          :class="{ loading: today.planning.value }"
          type="button"
          :disabled="today.planning.value || !closet.canSave.value"
          @click="today.makePlan()"
        >
          Plan today's outfit
        </button>
      </section>
    </template>

    <p v-if="today.progress.value" class="small muted status" role="status"><span class="spinner" aria-hidden="true" />{{ today.progress.value }}</p>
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
.today { display: grid; gap: var(--s4) }
.date { margin-bottom: calc(-1 * var(--s2)) }
.intro { display: grid; gap: var(--s3); padding-top: var(--s2) }
.head { display: grid; gap: 6px }
.line { display: flex; gap: var(--s2); align-items: center; font-size: 15px }
.icon { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round }
.why { font-family: var(--font-display); font-size: 21px; line-height: 1.25 }
.actions { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: var(--s2) }
.worn { background: var(--ok); color: #fff }
.worn[disabled] { opacity: 1 }
.meta { text-align: center }
.link { border: 0; background: none; padding: 0; color: var(--ink); text-decoration: underline; cursor: pointer; font-size: 13px; min-height: 32px }
.ready { display: grid; gap: var(--s3) }
.ready .stage { height: min(46vh, 420px); border-radius: var(--r-card); background: var(--stone); padding: var(--s4) var(--s4) var(--s2); overflow: hidden }
.status { display: flex; gap: var(--s2); align-items: center }
.spinner { width: 14px; height: 14px; flex: none; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: spin .8s linear infinite }
.problem { color: var(--err) }
.card { display: grid; gap: var(--s3); background: var(--card); border: 1px solid var(--line); border-radius: var(--r-card); padding: var(--s4) }
.rain { display: flex; gap: var(--s2); align-items: center; min-height: 44px }
.rain input { width: 22px; height: 22px }
</style>
