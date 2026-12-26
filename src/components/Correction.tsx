import type { SlopCorrection } from '@/lib/pack-types'

/** What goes out and what goes in, for a finding of a text the kit can rewrite. */
export function Correction({ correction }: { correction: SlopCorrection }) {
  return (
    <p className="text-body break-words">
      <del className="text-muted">{correction.before}</del>{' '}
      {correction.after === '' ? (
        <span className="text-meta text-muted">(se borra)</span>
      ) : (
        <ins className="font-medium text-text no-underline">
          {correction.after}
        </ins>
      )}
    </p>
  )
}
