import { RefreshCw } from 'lucide-react'
import { Button } from '@wefaber/ui'
import {
  ageLabel,
  deltaLabel,
  forSource,
  scoreDelta,
  type HistoryEntry,
} from '@/lib/history'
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
    <div className="-mt-2 grid gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1 font-mono text-meta break-all text-muted">
          {entry.source}
        </p>
        <p className="text-meta text-muted">
          {ageLabel(entry.savedAt)} · {deltaLabel(delta)}
        </p>
        {entry.kind === 'url' ? (
          <Button onClick={() => onRecheck(entry.source)} disabled={busy}>
            <RefreshCw size={16} aria-hidden="true" />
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
        <details className="rounded-card border border-border bg-surface">
          <summary className="px-4 py-2 text-meta">
            Chequeos de esta fuente ({snapshots.length})
          </summary>
          <ul className="grid gap-1 px-4 pb-3">
            {snapshots.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3">
                <span
                  className={`w-8 font-semibold tabular-nums ${verdictClass(item.pack.score)}`}
                >
                  {item.pack.score}
                </span>
                <span className="text-meta text-muted">
                  {new Date(item.savedAt).toLocaleString('es-UY')} ·{' '}
                  {item.pack.counts.tells} tells
                </span>
                {item.id === entry.id ? (
                  <span className="text-meta">Este</span>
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
  )
}
