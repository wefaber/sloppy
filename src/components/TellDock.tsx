import { X } from 'runeicons-react'
import { IconButton } from '@wefaber/ui'
import { Evidence } from './Evidence'
import { SeverityTag } from './SeverityTag'
import { pct, weightLabel } from '@/lib/pack'
import type { SlopFixPack, SlopTell } from '@/lib/pack-types'

/** One tell opened in the right-hand dock: its fix and the exact lines or region that fired it. */
export function TellDock({
  pack,
  tell,
  image = null,
  onClose,
}: {
  pack: SlopFixPack
  tell: SlopTell
  image?: string | null
  onClose: () => void
}) {
  const evidence = image
    ? tell.evidence.filter((item) => item.file === image)
    : tell.evidence
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-border bg-surface shadow-float">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="grid min-w-0 gap-0.5">
          <p className="text-meta text-muted">Evidencia del tell</p>
          <h2 className="font-mono text-body font-semibold break-all">
            {tell.rule}
          </h2>
        </div>
        <IconButton
          label="Cerrar evidencia"
          icon={<X size={18} />}
          onClick={onClose}
          autoFocus
        />
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-4 overflow-y-auto p-4">
        <div className="flex flex-wrap items-center gap-2 text-meta text-muted">
          <SeverityTag severity={tell.severity} />
          <span className="tabular-nums">
            {tell.count} hallazgo(s) en {tell.files.length} archivo(s) ·{' '}
            {tell.weight === undefined
              ? pct(tell.share)
              : `${weightLabel(tell.weight)} del score`}
          </span>
        </div>
        <p className="text-body text-text">{tell.message}</p>
        <div className="grid gap-1 rounded-card border border-border bg-surface-2 p-3">
          <p className="text-meta text-muted">Fix</p>
          <p className="text-body">{tell.fix}</p>
        </div>
        <div className="grid gap-2">
          <h3 className="text-h3 font-semibold">Qué lo dispara</h3>
          <Evidence
            evidence={evidence}
            images={pack.images}
            prose={pack.subject === 'text'}
            severity={tell.severity}
          />
        </div>
      </div>
    </div>
  )
}
