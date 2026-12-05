import {
  SEVERITY_CLASS,
  SEVERITY_LABEL,
  pct,
  type SlopFixPack,
} from '@/lib/pack'

/** One row per tell: what it is, how much it weighs and how it gets fixed. */
export function TellTable({ pack }: { pack: SlopFixPack }) {
  if (pack.tells.length === 0)
    return (
      <p className="text-body text-muted">Ningún tell: el build está limpio.</p>
    )
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-body">
        <thead>
          <tr className="text-left text-caption tracking-[0.08em] uppercase text-muted">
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
            <th scope="col" className="border-b border-border py-2 font-medium">
              Fix
            </th>
          </tr>
        </thead>
        <tbody>
          {pack.tells.map((tell) => (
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
  )
}
