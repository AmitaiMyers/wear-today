<script setup lang="ts">
import { ref, watch } from 'vue'
import { placeLabel, type Place } from '../domain/place'
import { searchPlaces } from '../services/weather'

defineProps<{ current: Place | null }>()
const emit = defineEmits<{ pick: [place: Place] }>()
const typed = ref('')
const results = ref<Place[]>([])
const searching = ref(false)
const problem = ref('')
const QUOTE_MAX = 30

// A message about an earlier search no longer fits once the text changes.
watch(typed, () => {
  problem.value = ''
  results.value = []
})

async function search() {
  const query = typed.value.trim()
  if (query === '') return
  searching.value = true
  problem.value = ''
  results.value = await searchPlaces(query).catch((e: Error) => {
    problem.value = `The place search didn't answer (${e.message}).`
    return []
  })
  const shown = query.length > QUOTE_MAX ? `${query.slice(0, QUOTE_MAX)}…` : query
  if (results.value.length === 0 && problem.value === '') problem.value = `No place called "${shown}" was found.`
  searching.value = false
}

function pick(place: Place) {
  results.value = []
  typed.value = ''
  emit('pick', place)
}
</script>

<template>
  <div class="city">
    <form class="row" @submit.prevent="search">
      <input id="city" v-model="typed" class="input" placeholder="Search a city" aria-label="City" autocomplete="address-level2" />
      <button class="btn secondary" :class="{ loading: searching }" type="submit" :disabled="typed.trim() === '' || searching">Find</button>
    </form>
    <ul v-if="results.length" class="results" aria-label="Places found">
      <li v-for="place in results" :key="`${place.latitude},${place.longitude}`">
        <button class="chip" type="button" :aria-pressed="current?.latitude === place.latitude && current?.longitude === place.longitude" @click="pick(place)">
          {{ placeLabel(place) }}
        </button>
      </li>
    </ul>
    <p v-if="problem" class="small muted problem" role="status">{{ problem }}</p>
  </div>
</template>

<style scoped>
.city { display: grid; gap: var(--s3) }
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--s2) }
.problem { overflow-wrap: anywhere }
.results { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--s2) }
</style>
