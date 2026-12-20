import { computed, reactive, readonly } from 'vue'
import { EXAMPLE_ITEM } from '../domain/example'
import type { ClothingItem, ItemDetails } from '../domain/item'
import type { DayPlan } from '../domain/plan'
import { DEFAULT_SETTINGS, openCloset, type Closet, type ClosetSettings } from '../services/closetRepository'

export type ClosetStatus = 'connecting' | 'ready' | 'failed'

const UNDO_MS = 5000

const state = reactive({
  status: 'connecting' as ClosetStatus,
  items: [] as ClothingItem[],
  plans: [] as DayPlan[],
  settings: { ...DEFAULT_SETTINGS } as ClosetSettings,
  pendingDelete: null as ClothingItem | null,
  error: '',
})

let closet: Closet | null = null
let undoTimer: number | undefined
let started = false

function requireCloset(): Closet {
  if (closet === null) throw new Error('Your closet is still opening')
  return closet
}

/** Reads everything back from the phone's storage after each change, so the screen always shows what's saved. */
async function refresh() {
  const store = requireCloset()
  const [items, settings, plans] = await Promise.all([store.loadItems(), store.loadSettings(), store.loadRecentPlans()])
  state.items = items
  state.settings = settings
  state.plans = plans
}

async function connect() {
  closet = await openCloset()
  await refresh()
  state.status = 'ready'
}

async function commitDelete() {
  const item = state.pendingDelete
  window.clearTimeout(undoTimer)
  state.pendingDelete = null
  if (item !== null) {
    await requireCloset().remove(item)
    await refresh()
  }
}

async function saveSettings(patch: Partial<ClosetSettings>) {
  await requireCloset().saveSettings({ ...state.settings, ...patch })
  await refresh()
}

async function savePlan(plan: DayPlan) {
  await requireCloset().savePlan(plan)
  await refresh()
}

export function useCloset() {
  if (!started) {
    started = true
    connect().catch((e: Error) => {
      state.status = 'failed'
      state.error = e.message
    })
  }

  const visibleItems = computed(() => {
    const own = state.items.filter((item) => item.id !== state.pendingDelete?.id)
    return state.settings.hideExample ? own : [...own, EXAMPLE_ITEM]
  })

  return {
    state: readonly(state),
    visibleItems,
    canSave: computed(() => state.status === 'ready'),
    requireCloset,
    saveSettings,
    savePlan,

    findItem(id: string): ClothingItem | undefined {
      return visibleItems.value.find((item) => item.id === id)
    },

    async create(details: ItemDetails, photo: Blob | null, labelPhotos: Blob[]) {
      await requireCloset().create(details, photo, labelPhotos)
      await refresh()
    },

    async update(item: ClothingItem, details: ItemDetails) {
      await requireCloset().update(item, details)
      await refresh()
    },

    /** Removes the item from view now and deletes it for good after the undo window. */
    async scheduleDelete(item: ClothingItem) {
      await commitDelete()
      state.pendingDelete = item
      undoTimer = window.setTimeout(() => void commitDelete(), UNDO_MS)
    },

    undoDelete() {
      window.clearTimeout(undoTimer)
      state.pendingDelete = null
    },

    /** Keeps the edited example as the user's own item, with its pictures, and hides the example. */
    async adoptExample(details: ItemDetails) {
      const source = EXAMPLE_ITEM.source
      if (source.kind !== 'example') throw new Error('The example item has no bundled pictures')
      const download = async (url: string) => {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`An example picture did not load (${response.status})`)
        return response.blob()
      }
      const [photo, labels] = await Promise.all([download(source.photoUrl), Promise.all(source.labelPhotoUrls.map(download))])
      await requireCloset().create(details, photo, labels)
      await saveSettings({ hideExample: true })
    },

    setHideExample(hide: boolean) {
      return saveSettings({ hideExample: hide })
    },
  }
}
