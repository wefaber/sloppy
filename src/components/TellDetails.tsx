import {
  SEVERITY_CLASS,
  SEVERITY_LABEL,
  pct,
  type SlopFixPack,
} from '@/lib/pack'
import { Evidence } from './Evidence'
import { ShowMore } from './ShowMore'
import { usePaged } from '@/lib/usePaged'

const STEP = 8

/** Each tell, opened up: its message and the lines that fired it. */
export function TellDetails({ pack }: { pack: SlopFixPack }) {
  const paged = usePaged(pack.tells, STEP)
  return (
    <div className="grid gap-2">
      {paged.visible.map((tell) => (
        <details
          key={tell.rule}
          className="rounded-card border border-border bg-surface"
        >
          <summary className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-caption ${SEVERITY_CLASS[tell.severity] ?? SEVERITY_CLASS.low}`}
            >
              {SEVERITY_LABEL[tell.severity] ?? tell.severity}
            </span>
            <span className="font-mono text-meta">{tell.rule}</span>
            <span className="text-meta text-muted">
              {tell.count} hallazgo(s) en {tell.files.length} archivo(s) ·{' '}
              {pct(tell.share)}
            </span>
          </summary>
          <div className="grid gap-3 px-4 pb-4">
            <p className="text-body text-muted">{tell.message}</p>
            <Evidence evidence={tell.evidence} />
          </div>
        </details>
      ))}
      <ShowMore
        remaining={paged.remaining}
        step={STEP}
        onMore={paged.more}
        onAll={paged.all}
      />
    </div>
  )
}
