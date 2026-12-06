import { normalizeScale, type SlopFixPack } from '@/lib/pack'

/**
 * Every report the page has read, newest first. A re-check adds a snapshot; nothing is overwritten, so a site's
 * score over time is just its entries. Lives in the browser, like the rest of this page's state.
 */

export type HistoryKind = 'url' | 'file'

export interface HistoryEntry {
  id: string
  /** The URL that was read, or the file name: what a person would ask for again. */
  source: string
  kind: HistoryKind
  savedAt: string
  pack: SlopFixPack
}

export interface HistorySource {
  source: string
  kind: HistoryKind
  latest: HistoryEntry
  count: number
}

export const HISTORY_KEY = 'slop-report:history'
export const MAX_ENTRIES = 40
export const MAX_PER_SOURCE = 10

type Reader = Pick<Storage, 'getItem'>
type Writer = Pick<Storage, 'setItem'>

const isEntry = (value: unknown): value is HistoryEntry => {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<HistoryEntry>
  return (
    typeof entry.id === 'string' &&
    typeof entry.source === 'string' &&
    (entry.kind === 'url' || entry.kind === 'file') &&
    typeof entry.savedAt === 'string' &&
    typeof entry.pack === 'object' &&
    entry.pack !== null &&
    typeof entry.pack.score === 'number'
  )
}

/** What the browser kept. A corrupt or foreign value reads as an empty history, never as an error. */
export function loadHistory(storage: Reader | undefined): HistoryEntry[] {
  try {
    const raw = storage?.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed
          .filter(isEntry)
          .map((entry) => ({ ...entry, pack: normalizeScale(entry.pack) }))
      : []
  } catch {
    return []
  }
}

/**
 * Writes the history. A full browser store drops the oldest snapshot and tries again, so saving a report never
 * throws and never loses the newest one. Returns what was kept.
 */
export function saveHistory(
  entries: HistoryEntry[],
  storage: Writer | undefined,
): HistoryEntry[] {
  let kept = entries
  while (kept.length > 0) {
    try {
      storage?.setItem(HISTORY_KEY, JSON.stringify(kept))
      return kept
    } catch {
      kept = kept.slice(0, -1)
    }
  }
  return kept
}

/** Adds a snapshot at the top and trims the oldest ones past the caps. */
export function record(
  entries: HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  const seen = new Map<string, number>()
  return [entry, ...entries]
    .filter((item) => {
      const count = (seen.get(item.source) ?? 0) + 1
      seen.set(item.source, count)
      return count <= MAX_PER_SOURCE
    })
    .slice(0, MAX_ENTRIES)
}

export function makeEntry(
  source: string,
  kind: HistoryKind,
  pack: SlopFixPack,
  now = new Date(),
): HistoryEntry {
  return {
    id: `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    source,
    kind,
    savedAt: now.toISOString(),
    pack,
  }
}

/** Snapshots of one source, newest first. */
export const forSource = (entries: HistoryEntry[], source: string) =>
  entries.filter((entry) => entry.source === source)

/** One row per source, the most recently checked first. */
export function sourcesOf(entries: HistoryEntry[]): HistorySource[] {
  const map = new Map<string, HistorySource>()
  for (const entry of entries) {
    const found = map.get(entry.source)
    if (found) found.count += 1
    else
      map.set(entry.source, {
        source: entry.source,
        kind: entry.kind,
        latest: entry,
        count: 1,
      })
  }
  return [...map.values()]
}

export const removeSource = (entries: HistoryEntry[], source: string) =>
  entries.filter((entry) => entry.source !== source)

/** Score change against the snapshot of the same source just before this one; null for the first. */
export function scoreDelta(
  entries: HistoryEntry[],
  entry: HistoryEntry,
): number | null {
  const same = forSource(entries, entry.source)
  const index = same.findIndex((item) => item.id === entry.id)
  const previous = index === -1 ? undefined : same[index + 1]
  return previous ? entry.pack.score - previous.pack.score : null
}

export function ageLabel(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000))
  if (Number.isNaN(minutes)) return ''
  if (minutes < 1) return 'hace un momento'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  return `hace ${Math.round(hours / 24)} d`
}

/** Slop score: a lower number is better, so a negative change is an improvement. */
export function deltaLabel(delta: number | null): string {
  if (delta === null) return 'Primer chequeo'
  if (delta === 0) return 'Sin cambios desde el anterior'
  return delta < 0
    ? `Mejoró ${-delta} desde el anterior`
    : `Empeoró ${delta} desde el anterior`
}
