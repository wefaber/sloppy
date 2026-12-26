import { Eye } from 'runeicons-react'
import { IconButton } from '@wefaber/ui'
import { SeverityTag } from '@/components/SeverityTag'
import { ShowMore } from '@/components/ShowMore'
import { pct, weightLabel } from '@/lib/pack'
import { tellsOn } from '@/lib/report'
import { BODY_CELL, HEAD_CELL, ICON } from '@/lib/styles'
import type { SlopFixPack, SlopTell } from '@/lib/pack-types'
import { usePaged } from '@/lib/usePaged'

/** One row per tell: what it is, how much it weighs and how it gets fixed. */
const STEP = 10

export function TellTable({
  pack,
  image = null,
  rows,
  onOpenTell,
}: {
  pack: SlopFixPack
  image?: string | null
  /** Already filtered rows; when absent, the pack (or the selected design) is the source. */
  rows?: SlopTell[]
  onOpenTell?: (tell: SlopTell) => void
}) {
  const tells = rows ?? (image ? tellsOn(pack, image) : pack.tells)
  const paged = usePaged(tells, STEP)
  const weighed = tells.some((tell) => tell.weight !== undefined)
  if (tells.length === 0)
    return (
      <p className="text-body text-muted">
        {image
          ? 'Ningún tell en este diseño.'
          : 'Ningún tell: no hay nada para corregir.'}
      </p>
    )
  return (
    <div className="grid gap-3">
      <div className="max-h-[32rem] overflow-auto rounded-card border border-border">
        <table className="w-full min-w-[620px] border-collapse text-body [&_tr:last-child_td]:border-b-0">
          <thead>
            <tr>
              <th scope="col" className={HEAD_CELL}>
                Tell
              </th>
              <th scope="col" className={HEAD_CELL}>
                Severidad
              </th>
              <th scope="col" className={HEAD_CELL}>
                Hallazgos
              </th>
              {weighed ? (
                <th scope="col" className={HEAD_CELL}>
                  Peso en el score
                </th>
              ) : null}
              <th scope="col" className={HEAD_CELL}>
                Fix
              </th>
              {onOpenTell ? (
                <th scope="col" className={`${HEAD_CELL} w-px`}>
                  <span className="sr-only">Evidencia</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {paged.visible.map((tell) => (
              <tr key={tell.rule}>
                <td className={`${BODY_CELL} font-mono text-meta`}>
                  {tell.rule}
                </td>
                <td className={BODY_CELL}>
                  <SeverityTag severity={tell.severity} />
                </td>
                <td className={`${BODY_CELL} whitespace-nowrap tabular-nums`}>
                  {weighed ? tell.count : `${tell.count} · ${pct(tell.share)}`}
                </td>
                {weighed ? (
                  <td className={`${BODY_CELL} whitespace-nowrap tabular-nums`}>
                    {tell.weight === undefined ? '' : weightLabel(tell.weight)}
                  </td>
                ) : null}
                <td className={BODY_CELL}>{tell.fix}</td>
                {onOpenTell ? (
                  <td className={`${BODY_CELL} w-px`}>
                    <IconButton
                      label={`Ver evidencia de ${tell.rule}`}
                      icon={<Eye size={ICON} />}
                      variant="ghost"
                      onClick={() => onOpenTell(tell)}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowMore paged={paged} step={STEP} />
    </div>
  )
}
