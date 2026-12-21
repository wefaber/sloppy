import type { SlopFixPack } from '@/lib/pack-types'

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
