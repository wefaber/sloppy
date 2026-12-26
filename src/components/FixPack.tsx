import { useState } from 'react'
import { Check, Copy } from 'runeicons-react'
import { Button, EmptyState } from '@wefaber/ui'
import { Correction } from '@/components/Correction'
import { Glyph } from '@/components/Glyph'
import { ShowMore } from '@/components/ShowMore'
import { usePaged } from '@/lib/usePaged'
import { weightLabel } from '@/lib/pack'
import { locate, tasksOn } from '@/lib/report'
import type { SlopFixPack } from '@/lib/pack-types'

const STEP = 20

/** The pack an agent reads, as text it can copy from here. `image` narrows the task list; the copy is always the whole pack. */
export function FixPack({
  pack,
  image = null,
}: {
  pack: SlopFixPack
  image?: string | null
}) {
  const [copied, setCopied] = useState(false)
  const tasks = image ? tasksOn(pack, image) : pack.task.tasks
  const paged = usePaged(tasks, STEP)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(pack, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid gap-gutter xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)] xl:items-start">
      <div className="grid gap-4">
        <p className="text-body-lg text-text">{pack.task.goal}</p>
        <ol className="grid list-decimal gap-1.5 pl-5 text-body text-muted">
          {pack.task.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        <p className="rounded-card bg-surface-2 p-3 text-body text-muted">
          <span className="text-text">Listo cuando:</span> {pack.task.done}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            onClick={() => void copy()}
            aria-live="polite"
          >
            <Glyph icon={copied ? Check : Copy} />
            {copied ? 'Copiado' : 'Copiar JSON'}
          </Button>
          <span className="text-meta text-muted tabular-nums">
            {tasks.length} tarea(s)
          </span>
        </div>
      </div>

      {tasks.length === 0 ? (
        <EmptyState>
          <p className="text-body text-text">
            {image
              ? 'Este diseño no tiene tareas.'
              : 'No hay tareas para este reporte.'}
          </p>
        </EmptyState>
      ) : (
        <div className="grid gap-3">
          <ol className="grid max-h-[32rem] gap-2 overflow-y-auto pr-1">
            {paged.visible.map((task) => (
              <li
                key={task.id}
                className="grid gap-1 rounded-card border border-border bg-surface-2 p-3"
              >
                <p className="font-mono text-meta break-all text-muted">
                  {locate(task.file, task.line)} · {task.rule}
                  {task.weight === undefined
                    ? null
                    : ` · ${weightLabel(task.weight)} del score`}
                </p>
                <p className="text-body">{task.fix}</p>
                {task.correction ? (
                  <Correction correction={task.correction} />
                ) : (
                  <p
                    className={`font-mono text-meta text-muted ${
                      pack.subject === 'text' ? 'break-words' : 'break-all'
                    }`}
                  >
                    {task.excerpt}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <ShowMore paged={paged} step={STEP} />
        </div>
      )}
    </div>
  )
}
