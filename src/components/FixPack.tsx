import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@wefaber/ui'
import { ShowMore } from '@/components/ShowMore'
import { usePaged } from '@/lib/usePaged'
import { locate, tasksOn, type SlopFixPack } from '@/lib/pack'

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
    <div className="grid gap-4">
      <div className="grid gap-2">
        <p className="text-body">{pack.task.goal}</p>
        <ol className="grid gap-1 pl-5 text-body text-muted list-decimal">
          {pack.task.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        <p className="text-body text-muted">Listo cuando: {pack.task.done}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={copy} aria-live="polite">
          {copied ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          {copied ? 'Copiado' : 'Copiar JSON'}
        </Button>
        <span className="text-meta text-muted">{tasks.length} tarea(s)</span>
      </div>
      <ol className="grid max-h-[32rem] gap-2 overflow-y-auto">
        {paged.visible.map((task) => (
          <li
            key={task.id}
            className="rounded-card border border-border bg-surface-2 p-3"
          >
            <p className="font-mono text-meta text-muted">
              {locate(task.file, task.line)} · {task.rule}
            </p>
            <p className="mt-1 text-body">{task.fix}</p>
            <p className="mt-1 font-mono text-meta text-muted break-all">
              {task.excerpt}
            </p>
          </li>
        ))}
      </ol>
      <ShowMore
        remaining={paged.remaining}
        step={STEP}
        onMore={paged.more}
        onAll={paged.all}
      />
    </div>
  )
}
