import { ChevronDown } from 'lucide-react'
import { Button } from '@wefaber/ui'

export function ShowMore({
  remaining,
  step,
  onMore,
  onAll,
}: {
  remaining: number
  step: number
  onMore: () => void
  onAll: () => void
}) {
  if (remaining <= 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Button onClick={onMore}>
        <ChevronDown size={16} aria-hidden="true" />
        Mostrar {Math.min(step, remaining)} más
      </Button>
      {remaining > step ? (
        <Button variant="ghost" onClick={onAll}>
          Mostrar todos
        </Button>
      ) : null}
      <span className="text-meta text-muted">Faltan {remaining}</span>
    </div>
  )
}
