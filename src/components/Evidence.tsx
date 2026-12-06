import type { SlopEvidence } from '@/lib/pack'
import { ShowMore } from './ShowMore'
import { usePaged } from '@/lib/usePaged'

const STEP = 3

/** The source line that fired the tell, with two of context; the firing line is marked. */
export function Evidence({ evidence }: { evidence: SlopEvidence[] }) {
  const paged = usePaged(evidence, STEP)
  if (evidence.length === 0)
    return (
      <p className="text-body text-muted">
        Sin evidencia adjunta en este reporte.
      </p>
    )
  return (
    <div className="grid gap-3">
      {paged.visible.map((item) => (
        <div key={`${item.file}:${item.line}`}>
          <p className="mb-1 font-mono text-meta text-muted">
            {item.file}:{item.line}
          </p>
          <pre className="overflow-x-auto rounded-control border border-border bg-surface-2 p-3 font-mono text-meta leading-6">
            <code>
              {(item.context ?? [{ line: item.line, text: item.excerpt }]).map(
                (line) =>
                  line.line === item.line ? (
                    <span
                      key={line.line}
                      className="-mx-3 block bg-warning/15 px-3 text-text box-decoration-clone"
                    >
                      {line.line}: {line.text}
                    </span>
                  ) : (
                    <span key={line.line} className="block text-muted">
                      {line.line}: {line.text}
                    </span>
                  ),
              )}
            </code>
          </pre>
        </div>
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
