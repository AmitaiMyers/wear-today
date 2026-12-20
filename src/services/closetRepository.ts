import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { parseDetails, type ClothingItem, type ItemDetails } from '../domain/item'
import { parsePlan, type DayPlan } from '../domain/plan'
import { parseLook, type Look } from '../domain/look'
import { parsePlace, type Place } from '../domain/place'

/** The closet lives only on this device, in IndexedDB: items, their photos, settings and daily plans. */
export interface Closet {
  loadItems(): Promise<ClothingItem[]>
  loadSettings(): Promise<ClosetSettings>
  loadRecentPlans(): Promise<DayPlan[]>
  /** Saves a new item. The photo is null for an item added by hand. */
  create(details: ItemDetails, photo: Blob | null, labelPhotos: Blob[]): Promise<void>
  update(item: ClothingItem, details: ItemDetails): Promise<void>
  remove(item: ClothingItem): Promise<void>
  saveSettings(settings: ClosetSettings): Promise<void>
  savePlan(plan: DayPlan): Promise<void>
  savePhoto(blob: Blob): Promise<string>
  /** Keeps a photo under a known id, such as a try-on picture, replacing any photo with that id. */
  savePhotoAs(id: string, blob: Blob): Promise<void>
  /** The URL of a stored photo, or null when no photo has that id. */
  findPhotoUrl(id: string): Promise<string | null>
  deletePhoto(id: string): Promise<void>
  deletePhotosStartingWith(prefix: string): Promise<void>
  /** A displayable URL for a stored photo. Only photos already loaded or saved in this session have one. */
  photoUrl(id: string): string
}

export interface ClosetSettings {
  hideExample: boolean
  avatarPhotoId: string // '' until the user sets an avatar
  place: Place | null // null until the user says where they are
  look: Look | null // null until the user sets up their drawn figure in Me
  tryOnToken: string // the user's own Hugging Face token, kept on this device; '' to try on without one
}

export const DEFAULT_SETTINGS: ClosetSettings = {
  hideExample: false,
  avatarPhotoId: '',
  place: null,
  look: null,
  tryOnToken: '',
}

interface StoredItem {
  id: string
  details: ItemDetails
  photoId: string | null
  labelPhotoIds: string[]
  createdAt: number
}

interface WearTodayDb extends DBSchema {
  items: { key: string; value: StoredItem }
  photos: { key: string; value: Blob }
  plans: { key: string; value: DayPlan }
  settings: { key: string; value: ClosetSettings }
}

const DB_NAME = 'wear-today'
const DB_VERSION = 1
const SETTINGS_KEY = 'settings'
const RECENT_PLANS = 10

export async function openCloset(): Promise<Closet> {
  const db = await openDB<WearTodayDb>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      database.createObjectStore('items', { keyPath: 'id' })
      database.createObjectStore('photos')
      database.createObjectStore('plans', { keyPath: 'date' })
      database.createObjectStore('settings')
    },
  })
  // Ask the browser not to clear the closet when the device runs low on space. It may still say no.
  if (navigator.storage?.persist) void navigator.storage.persist()
  return createCloset(db)
}

function savedSource(item: ClothingItem) {
  if (item.source.kind !== 'saved') throw new Error('The example item is not stored in your closet')
  return item.source
}

function parseSettings(value: Record<string, unknown>): ClosetSettings {
  const text = (key: string) => {
    const field = value[key]
    if (typeof field !== 'string') throw new Error(`Setting "${key}" must be text`)
    return field
  }
  if (typeof value['hideExample'] !== 'boolean') throw new Error('Setting "hideExample" must be true or false')
  return {
    hideExample: value['hideExample'],
    avatarPhotoId: text('avatarPhotoId'),
    place: value['place'] === null ? null : parsePlace(value['place']),
    look: parseLook(value['look']),
    tryOnToken: text('tryOnToken'),
  }
}

// Vue proxies can't be cloned into IndexedDB as they are, so plain copies of JSON data are stored.
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function createCloset(db: IDBPDatabase<WearTodayDb>): Closet {
  const urls = new Map<string, string>()

  async function findPhotoUrl(id: string): Promise<string | null> {
    const known = urls.get(id)
    if (known !== undefined) return known
    const blob = await db.get('photos', id)
    if (blob === undefined) return null
    const url = URL.createObjectURL(blob)
    urls.set(id, url)
    return url
  }

  async function loadUrl(id: string): Promise<string> {
    const url = await findPhotoUrl(id)
    if (url === null) throw new Error(`Photo ${id} is missing from this device`)
    return url
  }

  async function toItem(stored: StoredItem): Promise<ClothingItem> {
    const photoUrl = stored.photoId === null ? null : await loadUrl(stored.photoId)
    const labelPhotoUrls = await Promise.all(stored.labelPhotoIds.map(loadUrl))
    return {
      id: stored.id,
      details: parseDetails(stored.details),
      source: { kind: 'saved', photoId: stored.photoId, labelPhotoIds: stored.labelPhotoIds, photoUrl, labelPhotoUrls },
      createdAt: stored.createdAt,
    }
  }

  function forgetUrl(id: string) {
    const url = urls.get(id)
    if (url !== undefined) URL.revokeObjectURL(url)
    urls.delete(id)
  }

  async function savePhotoAs(id: string, blob: Blob): Promise<void> {
    await db.put('photos', blob, id)
    forgetUrl(id)
    urls.set(id, URL.createObjectURL(blob))
  }

  async function savePhoto(blob: Blob): Promise<string> {
    const id = crypto.randomUUID()
    await savePhotoAs(id, blob)
    return id
  }

  async function deletePhoto(id: string): Promise<void> {
    await db.delete('photos', id)
    forgetUrl(id)
  }

  return {
    async loadItems() {
      const items = await Promise.all((await db.getAll('items')).map(toItem))
      return items.sort((a, b) => b.createdAt - a.createdAt)
    },

    async loadSettings() {
      const stored = await db.get('settings', SETTINGS_KEY)
      if (stored === undefined) return { ...DEFAULT_SETTINGS }
      const settings = parseSettings(stored as unknown as Record<string, unknown>)
      if (settings.avatarPhotoId !== '') await loadUrl(settings.avatarPhotoId)
      return settings
    },

    async loadRecentPlans() {
      const plans = (await db.getAll('plans')).map((p) => parsePlan(p as unknown as Record<string, unknown>))
      return plans.sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_PLANS)
    },

    async create(details, photo, labelPhotos) {
      const photoId = photo === null ? null : await savePhoto(photo)
      const labelPhotoIds = await Promise.all(labelPhotos.map(savePhoto))
      await db.put('items', { id: crypto.randomUUID(), details: plain(details), photoId, labelPhotoIds, createdAt: Date.now() })
    },

    async update(item, details) {
      const source = savedSource(item)
      await db.put('items', {
        id: item.id,
        details: plain(details),
        photoId: source.photoId,
        labelPhotoIds: [...source.labelPhotoIds],
        createdAt: item.createdAt,
      })
    },

    async remove(item) {
      const source = savedSource(item)
      await db.delete('items', item.id)
      const ids = source.photoId === null ? source.labelPhotoIds : [source.photoId, ...source.labelPhotoIds]
      await Promise.all(ids.map(deletePhoto))
    },

    async saveSettings(settings) {
      await db.put('settings', plain(settings), SETTINGS_KEY)
    },

    async savePlan(plan) {
      await db.put('plans', plain(plan))
    },

    savePhoto,
    savePhotoAs,
    findPhotoUrl,
    deletePhoto,

    async deletePhotosStartingWith(prefix) {
      const ids = (await db.getAllKeys('photos')).filter((id) => id.startsWith(prefix))
      await Promise.all(ids.map(deletePhoto))
    },

    photoUrl(id) {
      const url = urls.get(id)
      if (url === undefined) throw new Error(`Photo ${id} has not been loaded`)
      return url
    },
  }
}
