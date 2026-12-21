import type { SlopSeverity } from '@/lib/pack-types'
import { SEVERITY_CLASS, SEVERITY_LABEL } from '@/lib/severity'

/** Severity always reads as a word; the colour only reinforces it. */
export function SeverityTag({ severity }: { severity: SlopSeverity }) {
  return (
    <span
      data-part="severity"
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-caption whitespace-nowrap ${SEVERITY_CLASS[severity] ?? SEVERITY_CLASS.low}`}
    >
      {SEVERITY_LABEL[severity] ?? severity}
    </span>
  )
}
