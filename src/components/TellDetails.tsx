import {
  SEVERITY_CLASS,
  SEVERITY_LABEL,
  pct,
  tellsOn,
  type SlopFixPack,
} from '@/lib/pack'
import { Evidence } from './Evidence'
import { ShowMore } from './ShowMore'
import { usePaged } from '@/lib/usePaged'

const STEP = 8

/** Each tell, opened up: its message and the lines that fired it. `image` narrows it to one design. */
export function TellDetails({
  pack,
  image = null,
}: {
  pack: SlopFixPack
  image?: string | null
}) {
  const tells = image ? tellsOn(pack, image) : pack.tells
  const paged = usePaged(tells, STEP)
  if (tells.length === 0)
    return <p className="text-body text-muted">Ningún tell en este diseño.</p>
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
            <Evidence
              evidence={
                image
                  ? tell.evidence.filter((item) => item.file === image)
                  : tell.evidence
              }
              images={pack.images}
              severity={tell.severity}
            />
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
