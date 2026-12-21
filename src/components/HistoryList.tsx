import { RefreshCw, Trash2 } from 'runeicons-react'
import { Button, Tile } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import { ShowMore } from '@/components/ShowMore'
import { ageLabel, deltaLabel, scoreDelta } from '@/lib/history-view'
import type { HistoryEntry, HistorySource } from '@/lib/history-types'
import { verdictClass } from '@/lib/pack'
import { usePaged } from '@/lib/usePaged'

const STEP = 5

/** Reports already read: open one without asking again, or ask again on purpose. */
export function HistoryList({
  entries,
  sources,
  busySource,
  onOpen,
  onRecheck,
  onRemove,
}: {
  entries: HistoryEntry[]
  sources: HistorySource[]
  busySource: string | null
  onOpen: (entry: HistoryEntry) => void
  onRecheck: (source: string) => void
  onRemove: (source: string) => void
}) {
  const paged = usePaged(sources, STEP)
  if (sources.length === 0) return null

  return (
    <Tile
      title="Historial"
      actions={
        <span className="text-meta text-muted tabular-nums">
          {sources.length} fuente(s)
        </span>
      }
    >
      <p className="mb-4 max-w-[65ch] text-body text-muted">
        Lo que ya se leyó queda guardado en este navegador. Abrir un reporte no
        lo vuelve a pedir; Re-chequear sí, y suma un chequeo nuevo.
      </p>
      <ul className="grid gap-3">
        {paged.visible.map((row) => {
          const pack = row.latest.pack
          const busy = busySource === row.source
          return (
            <li
              key={row.source}
              className="grid gap-3 rounded-card border border-border bg-surface-2 p-4"
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span
                  className={`font-mono text-h2 font-semibold tabular-nums ${verdictClass(pack.score)}`}
                >
                  {pack.score}
                </span>
                <span className="text-body">{pack.verdict}</span>
                <span className="min-w-0 flex-1 font-mono text-meta break-all text-muted">
                  {row.source}
                </span>
              </div>
              <p className="text-meta text-muted tabular-nums">
                {ageLabel(row.latest.savedAt)} · {row.count} chequeo(s) ·{' '}
                {deltaLabel(scoreDelta(entries, row.latest))}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => onOpen(row.latest)}>Abrir</Button>
                {row.kind === 'url' ? (
                  <Button onClick={() => onRecheck(row.source)} disabled={busy}>
                    <Glyph icon={RefreshCw} />
                    {busy ? 'Analizando…' : 'Re-chequear'}
                  </Button>
                ) : null}
                <Button
                  variant="danger"
                  onClick={() => onRemove(row.source)}
                  aria-label={`Quitar ${row.source} del historial`}
                >
                  <Glyph icon={Trash2} />
                  Quitar
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-3">
        <ShowMore paged={paged} step={STEP} />
      </div>
    </Tile>
  )
}
