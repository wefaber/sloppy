import { locate, isWholeCanvas } from '@/lib/report'
import { pct, weightLabel } from '@/lib/pack'
import { SEVERITY_BORDER } from '@/lib/severity'
import type { SlopEvidence, SlopImage, SlopSeverity } from '@/lib/pack-types'
import { Correction } from './Correction'
import { ShowMore } from './ShowMore'
import { usePaged } from '@/lib/usePaged'

const STEP = 3

/**
 * The source line that fired the tell, with two of context; the firing line is marked. An image finding (line 0)
 * shows the design with its region outlined instead.
 */
export function Evidence({
  evidence,
  images = [],
  severity = 'low',
  prose = false,
}: {
  evidence: SlopEvidence[]
  images?: SlopImage[]
  severity?: SlopSeverity
  /** A text wraps: a paragraph is one line of the file and would scroll for a mile. */
  prose?: boolean
}) {
  const paged = usePaged(evidence, STEP)
  if (evidence.length === 0)
    return (
      <p className="text-body text-muted">
        Sin evidencia adjunta en este reporte.
      </p>
    )
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {paged.visible.map((item, index) =>
        item.line === 0 ? (
          <ImageEvidence
            key={`${item.file}:${item.excerpt}`}
            item={item}
            image={images.find((image) => image.file === item.file)}
            severity={severity}
          />
        ) : (
          // a line of prose can hold two findings of the same rule: file and line are not a key
          <div
            key={`${item.file}:${item.line}:${index}`}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1"
          >
            <p className="font-mono text-meta break-words text-muted">
              {locate(item.file, item.line)}
              {item.weight === undefined
                ? null
                : ` · ${weightLabel(item.weight)} del score`}
            </p>
            {item.correction ? (
              <Correction correction={item.correction} />
            ) : null}
            <pre
              className={`rounded-control border border-border bg-surface-2 p-3 font-mono text-meta leading-6 ${
                prose
                  ? 'max-h-64 overflow-y-auto break-words whitespace-pre-wrap'
                  : 'overflow-x-auto'
              }`}
            >
              <code>
                {(
                  item.context ?? [{ line: item.line, text: item.excerpt }]
                ).map((line) =>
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
        ),
      )}
      <ShowMore paged={paged} step={STEP} />
    </div>
  )
}

/**
 * A design with its finding: the thumbnail, the region outlined (no fill, the severity colour), the file name and the
 * measurement. Without a thumbnail the frame is a dotted box at the design's proportions, so the region still lands.
 */
function ImageEvidence({
  item,
  image,
  severity,
}: {
  item: SlopEvidence
  image: SlopImage | undefined
  severity: SlopSeverity
}) {
  const box =
    item.region && !isWholeCanvas(item.region) ? item.region : undefined
  const proportions =
    image && image.width > 0 && image.height > 0
      ? { aspectRatio: `${image.width} / ${image.height}` }
      : { aspectRatio: '4 / 3' }
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <p className="font-mono text-meta break-all text-muted">{item.file}</p>
      <div
        className={`relative max-w-full ${image?.thumbnail ? 'w-fit' : 'w-full max-w-md'}`}
      >
        {image?.thumbnail ? (
          <img
            src={image.thumbnail}
            alt={item.file}
            loading="lazy"
            className="block h-auto max-h-[28rem] w-auto max-w-full rounded-control border border-border"
          />
        ) : (
          <div
            role="img"
            aria-label={`Sin miniatura: ${item.file}`}
            className="grid w-full max-w-md place-items-center rounded-control border border-dotted border-border bg-surface-2 text-meta text-muted"
            style={proportions}
          >
            Sin miniatura en el reporte
          </div>
        )}
        {box ? (
          <span
            aria-hidden="true"
            className={`absolute border-2 ${SEVERITY_BORDER[severity]}`}
            style={{
              left: pct(box.x),
              top: pct(box.y),
              width: pct(box.w),
              height: pct(box.h),
            }}
          />
        ) : null}
      </div>
      <p className="text-body">{item.excerpt}</p>
    </div>
  )
}
