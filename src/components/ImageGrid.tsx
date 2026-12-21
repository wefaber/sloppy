import { Check } from 'runeicons-react'
import { ShowMore } from '@/components/ShowMore'
import { imagesByScore } from '@/lib/report'
import { verdictClass } from '@/lib/pack'
import { ICON } from '@/lib/styles'
import type { SlopImage } from '@/lib/pack-types'
import { usePaged } from '@/lib/usePaged'

const STEP = 12

/**
 * The designs of an image report, worst first. Picking one filters the tells and the tasks to it; picking it again
 * clears the filter. A design without a thumbnail gets a dotted box with its file name, so the grid never has a hole.
 */
export function ImageGrid({
  images,
  selected,
  onSelect,
}: {
  images: SlopImage[]
  selected: string | null
  onSelect: (file: string) => void
}) {
  const paged = usePaged(imagesByScore(images), STEP)
  if (images.length === 0)
    return (
      <p className="text-body text-muted">Ninguna imagen en este reporte.</p>
    )
  return (
    <div className="grid gap-3">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {paged.visible.map((image) => {
          const active = selected === image.file
          return (
            <li key={image.file} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(image.file)}
                aria-pressed={active}
                className={`grid w-full gap-2 rounded-card border bg-surface-2 p-2 text-left transition-[border-color,transform] duration-(--dur-fast) ease-standard active:scale-[0.98] ${active ? 'border-accent' : 'border-border hover:border-text/25'}`}
              >
                <span
                  className="relative block w-full overflow-hidden rounded-control border border-border bg-surface"
                  style={
                    image.width > 0 && image.height > 0
                      ? { aspectRatio: `${image.width} / ${image.height}` }
                      : { aspectRatio: '4 / 3' }
                  }
                >
                  {image.thumbnail ? (
                    <img
                      src={image.thumbnail}
                      alt=""
                      loading="lazy"
                      className="block h-full w-full object-contain"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center border border-dotted border-border p-2 text-center font-mono text-caption break-all text-muted">
                      {image.file}
                    </span>
                  )}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent text-on-accent"
                    >
                      <Check size={ICON} />
                    </span>
                  ) : null}
                </span>
                <span className="font-mono text-meta break-all">
                  {image.file}
                </span>
                <span className="flex items-center justify-between gap-2 text-meta">
                  <span
                    className={`font-semibold tabular-nums ${verdictClass(image.score)}`}
                  >
                    {image.score}
                  </span>
                  <span className="text-muted tabular-nums">
                    {image.tells.length} tells
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <ShowMore paged={paged} step={STEP} />
    </div>
  )
}
