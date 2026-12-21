import { ChevronDown } from 'runeicons-react'
import { Button } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'

export function ShowMore({
  paged,
  step,
}: {
  paged: { remaining: number; more: () => void; all: () => void }
  step: number
}) {
  if (paged.remaining <= 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Button onClick={paged.more}>
        <Glyph icon={ChevronDown} />
        Mostrar {Math.min(step, paged.remaining)} más
      </Button>
      {paged.remaining > step ? (
        <Button variant="ghost" onClick={paged.all}>
          Mostrar todos
        </Button>
      ) : null}
      <span className="text-meta text-muted tabular-nums">
        Faltan {paged.remaining}
      </span>
    </div>
  )
}
