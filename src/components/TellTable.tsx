import { ShowMore } from '@/components/ShowMore'
import { usePaged } from '@/lib/usePaged'
import {
  SEVERITY_CLASS,
  SEVERITY_LABEL,
  pct,
  tellsOn,
  type SlopFixPack,
} from '@/lib/pack'

/** One row per tell: what it is, how much it weighs and how it gets fixed. */
const STEP = 10

export function TellTable({
  pack,
  image = null,
}: {
  pack: SlopFixPack
  image?: string | null
}) {
  const tells = image ? tellsOn(pack, image) : pack.tells
  const paged = usePaged(tells, STEP)
  if (tells.length === 0)
    return (
      <p className="text-body text-muted">
        {image
          ? 'Ningún tell en este diseño.'
          : 'Ningún tell: el build está limpio.'}
      </p>
    )
  return (
    <div className="grid gap-2">
      <div className="max-h-[28rem] overflow-auto">
        <table className="w-full border-collapse text-body">
          <thead>
            <tr className="sticky top-0 bg-surface text-left text-caption tracking-[0.08em] uppercase text-muted">
              <th
                scope="col"
                className="border-b border-border py-2 pr-3 font-medium"
              >
                Tell
              </th>
              <th
                scope="col"
                className="border-b border-border py-2 pr-3 font-medium"
              >
                Severidad
              </th>
              <th
                scope="col"
                className="border-b border-border py-2 pr-3 font-medium"
              >
                Hallazgos
              </th>
              <th
                scope="col"
                className="border-b border-border py-2 font-medium"
              >
                Fix
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.visible.map((tell) => (
              <tr key={tell.rule} className="align-top">
                <td className="border-b border-border py-2 pr-3 font-mono text-meta whitespace-nowrap">
                  {tell.rule}
                </td>
                <td className="border-b border-border py-2 pr-3">
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-caption ${SEVERITY_CLASS[tell.severity] ?? SEVERITY_CLASS.low}`}
                  >
                    {SEVERITY_LABEL[tell.severity] ?? tell.severity}
                  </span>
                </td>
                <td className="border-b border-border py-2 pr-3 tabular-nums whitespace-nowrap">
                  {tell.count} · {pct(tell.share)}
                </td>
                <td className="border-b border-border py-2">{tell.fix}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowMore
        remaining={paged.remaining}
        step={STEP}
        onMore={paged.more}
        onAll={paged.all}
      />
    </div>
  )
}
