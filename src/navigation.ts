export const TABS = ['today', 'closet', 'me'] as const
export type Tab = (typeof TABS)[number]

/** "#closet" -> "closet". The app opens on Today when the address names no tab. */
export function tabFromHash(hash: string): Tab {
  const name = hash.replace(/^#\/?/, '')
  return (TABS as readonly string[]).includes(name) ? (name as Tab) : 'today'
}
