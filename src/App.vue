<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useCloset } from './composables/useCloset'
import ClosetView from './components/ClosetView.vue'
import ItemView from './components/ItemView.vue'
import MeView from './components/MeView.vue'
import ScanFlow from './components/ScanFlow.vue'
import TabBar from './components/TabBar.vue'
import { tabFromHash, type Tab } from './navigation'
import TodayView from './components/TodayView.vue'
import { calendarConfigured, loadGoogleScript } from './services/calendar'

const closet = useCloset()
if (calendarConfigured) void loadGoogleScript()
// Each tab has its own address (#today, #closet, #me), so Back returns to the previous tab and a tab can be linked to.
const tab = ref<Tab>(tabFromHash(window.location.hash))
watch(tab, (next) => {
  if (tabFromHash(window.location.hash) !== next) history.pushState(null, '', `#${next}`)
})
const onPop = () => (tab.value = tabFromHash(window.location.hash))
window.addEventListener('popstate', onPop)
onUnmounted(() => window.removeEventListener('popstate', onPop))
const openItemId = ref<string | null>(null)
const scanning = ref(false)
const toast = ref('')
let toastTimer: number | undefined

const openItem = computed(() => (openItemId.value === null ? undefined : closet.findItem(openItemId.value)))

function showToast(message: string) {
  toast.value = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.value = ''), 3000)
}

// The scan opens over whichever tab it was started from, and closing it returns there.
function startScan() {
  scanning.value = true
}

function onSaved(name: string) {
  scanning.value = false
  showToast(`✓ ${name} saved to your closet`)
}
</script>

<template>
  <main class="screen">
    <TodayView v-if="tab === 'today'" @scan="startScan" @open="openItemId = $event" @me="tab = 'me'" />
    <ClosetView v-else-if="tab === 'closet'" @open="openItemId = $event" @scan="startScan" />
    <MeView v-else />
  </main>
  <TabBar v-model="tab" />

  <ItemView v-if="openItem" :key="openItem.id" :item="openItem" @close="openItemId = null" />
  <ScanFlow v-if="scanning" @close="scanning = false" @saved="onSaved" />

  <div class="toasts" aria-live="polite">
    <div v-if="closet.state.pendingDelete" class="toast">
      <span>Item deleted</span>
      <button class="undo" type="button" @click="closet.undoDelete()">Undo</button>
    </div>
    <div v-else-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.screen {
  max-width: 560px; margin: 0 auto;
  padding: calc(var(--s5) + env(safe-area-inset-top)) var(--s4) calc(var(--tab-h) + env(safe-area-inset-bottom) + var(--s5));
}
.toasts { position: fixed; left: 0; right: 0; bottom: calc(var(--tab-h) + env(safe-area-inset-bottom) + 84px); z-index: 30; display: grid; justify-items: center; pointer-events: none; padding: 0 var(--s4) }
.toast {
  pointer-events: auto; display: flex; gap: var(--s4); align-items: center;
  background: var(--ink); color: var(--paper); border-radius: 12px; padding: var(--s3) var(--s4);
  font-size: 14px; font-weight: 500; animation: rise .25s var(--ease); max-width: 100%;
}
.undo { border: 0; background: none; color: var(--coral); font-weight: 700; cursor: pointer; min-height: 32px }
</style>
