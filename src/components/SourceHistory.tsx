import { RefreshCw } from 'runeicons-react'
import { Button, Tile } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import { ageLabel, deltaLabel, forSource, scoreDelta } from '@/lib/history-view'
import type { HistoryEntry } from '@/lib/history-types'
import { verdictClass } from '@/lib/pack'

/** Where this report comes from, how old it is, and how the same source scored before. */
export function SourceHistory({
  entry,
  entries,
  busy,
  error,
  onOpen,
  onRecheck,
}: {
  entry: HistoryEntry
  entries: HistoryEntry[]
  busy: boolean
  error: string | null
  onOpen: (entry: HistoryEntry) => void
  onRecheck: (source: string) => void
}) {
  const snapshots = forSource(entries, entry.source)
  const delta = scoreDelta(entries, entry)

  return (
    <Tile>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="w-full min-w-0 font-mono text-meta break-all text-muted sm:w-auto sm:flex-1">
            {entry.source}
          </p>
          <p className="text-meta text-muted tabular-nums">
            {ageLabel(entry.savedAt)} · {deltaLabel(delta)}
          </p>
          {entry.kind === 'url' ? (
            <Button onClick={() => onRecheck(entry.source)} disabled={busy}>
              <Glyph icon={RefreshCw} />
              {busy ? 'Analizando…' : 'Re-chequear'}
            </Button>
          ) : null}
        </div>
        {error ? (
          <p className="text-body text-danger" role="alert">
            {error}
          </p>
        ) : null}
        {snapshots.length > 1 ? (
          <details className="rounded-card border border-border bg-surface-2">
            <summary className="px-4 py-2.5 text-meta">
              Chequeos de esta fuente ({snapshots.length})
            </summary>
            <ul className="grid gap-1.5 px-4 pb-3">
              {snapshots.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3">
                  <span
                    className={`w-8 font-mono font-semibold tabular-nums ${verdictClass(item.pack.score)}`}
                  >
                    {item.pack.score}
                  </span>
                  <span className="text-meta text-muted tabular-nums">
                    {new Date(item.savedAt).toLocaleString('es-UY')} ·{' '}
                    {item.pack.counts.tells} tells
                  </span>
                  {item.id === entry.id ? (
                    <span className="rounded-full border border-border px-2 py-0.5 text-caption text-muted">
                      Este
                    </span>
                  ) : (
                    <Button variant="ghost" onClick={() => onOpen(item)}>
                      Abrir
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </Tile>
  )
}
