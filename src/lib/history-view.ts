import type { HistoryEntry, HistorySource } from '@/lib/history-types'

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
