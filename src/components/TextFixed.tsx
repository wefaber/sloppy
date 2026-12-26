import { useState } from 'react'
import { Check, Copy } from 'runeicons-react'
import { Button } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import type { SlopFixPack, SlopText } from '@/lib/pack-types'

/** The text with its corrections applied by the kit, to copy. What no rule can write stays in the task. */
export function TextFixed({ pack }: { pack: SlopFixPack }) {
  const total = pack.task.tasks.length
  const applied = pack.task.tasks.filter((task) => task.correction).length
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <p className="max-w-[68ch] text-body text-muted">
        {applied === 0
          ? 'Ninguna corrección se puede escribir sola: este es el texto original y lo que falta está en la tarea.'
          : `${applied} de ${total} hallazgos ya corregidos. Los demás piden un dato o una decisión tuya y están en la tarea.`}
      </p>
      {(pack.texts ?? []).map((text) => (
        <FixedText key={text.file} text={text} />
      ))}
    </div>
  )
}

function FixedText({ text }: { text: SlopText }) {
  const [copied, setCopied] = useState(false)
  if (text.fixed === undefined) return null
  const { fixed } = text

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fixed)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 flex-1 text-h3 font-semibold break-words">
          {text.file}
        </h3>
        <Button onClick={() => void copy()} aria-live="polite">
          <Glyph icon={copied ? Check : Copy} />
          {copied ? 'Copiado' : 'Copiar texto'}
        </Button>
      </div>
      <p className="max-h-[32rem] max-w-[80ch] overflow-y-auto rounded-card border border-border bg-surface-2 p-4 text-body-lg break-words whitespace-pre-wrap">
        {fixed}
      </p>
    </section>
  )
}
