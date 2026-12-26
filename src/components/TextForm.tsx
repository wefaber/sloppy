import { useState, type FormEvent } from 'react'
import { FileText } from 'runeicons-react'
import { Button, Textarea } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import { MAX_TEXT_CHARS, textIssue } from '@/lib/upload'

const count = (value: number) => value.toLocaleString('es-UY')

/** Prose to analyze, pasted: Markdown or plain text. The problem is said before the text leaves the page. */
export function TextForm({
  onText,
  error = null,
  onDismissError,
  busy = false,
}: {
  onText: (text: string) => void
  /** What the server answered to the last text, said next to the field it is about. */
  error?: string | null
  onDismissError?: () => void
  busy?: boolean
}) {
  const [text, setText] = useState('')
  const [issue, setIssue] = useState<string | null>(null)
  const problem = issue ?? error

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const next = textIssue(text)
    setIssue(next)
    if (next) {
      document.getElementById('report-text')?.focus()
      return
    }
    onText(text)
  }

  return (
    <form
      className="grid gap-2 border-t border-border pt-5"
      onSubmit={submit}
      aria-busy={busy}
      noValidate
    >
      <label htmlFor="report-text" className="text-body font-medium">
        Texto
      </label>
      <Textarea
        id="report-text"
        className="min-h-40 resize-y"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          if (error) onDismissError?.()
          if (issue) setIssue(textIssue(event.target.value))
        }}
        placeholder="Pegá un post, una guía o un artículo, en español o en inglés."
        invalid={Boolean(problem)}
        aria-describedby="text-summary"
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div id="text-summary" aria-live="polite" className="min-w-0 flex-1">
          {problem ? (
            <p className="text-body text-danger" role="alert">
              {problem}
            </p>
          ) : (
            <p className="text-meta text-muted tabular-nums">
              {text === ''
                ? 'Mide señales de escritura genérica. No prueba que lo haya escrito una IA.'
                : `${count(text.length)} de ${count(MAX_TEXT_CHARS)} caracteres`}
            </p>
          )}
        </div>
        <Button type="submit">
          <Glyph icon={FileText} />
          {busy ? 'Analizando…' : 'Analizar texto'}
        </Button>
      </div>
    </form>
  )
}
