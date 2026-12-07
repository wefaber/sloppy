import { ShowMore } from '@/components/ShowMore'
import { imagesByScore, verdictClass, type SlopImage } from '@/lib/pack'
import { usePaged } from '@/lib/usePaged'

const STEP = 12

/**
 * The designs of an image report, worst first. Picking one filters the tells and the evidence below to it. A design
 * without a thumbnail gets a dotted box with its file name, so the grid never has a hole in it.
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
                className={`grid w-full gap-2 rounded-card border bg-surface-2 p-2 text-left ${active ? 'border-accent' : 'border-border'}`}
              >
                <span
                  className="block w-full overflow-hidden rounded-control border border-border bg-surface"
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
      <ShowMore
        remaining={paged.remaining}
        step={STEP}
        onMore={paged.more}
        onAll={paged.all}
      />
    </div>
  )
}
