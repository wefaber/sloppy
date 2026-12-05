import { useRef, useState, type FormEvent } from 'react'
import { Link2, Upload } from 'lucide-react'
import { Button, EmptyState, Field } from '@wefaber/ui'

/** The empty screen: a URL, a dropped file, or the sample. */
export function SourcePanel({
  onFile,
  onUrl,
  onSample,
  error,
  busy = false,
}: {
  onFile: (file: File) => void
  onUrl: (url: string) => void
  onSample: () => void
  error: string | null
  busy?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [over, setOver] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (url.trim()) onUrl(url.trim())
  }

  return (
    <EmptyState className={`grid gap-4 ${over ? 'border-accent' : ''}`}>
      <div className="grid gap-1">
        <p className="text-body-lg text-text">
          Pegá la URL de una página y la analiza.
        </p>
        <p className="text-body">
          <code className="font-mono text-body">wefaber.net</code> lee el HTML y
          el CSS que sirve. Si la URL termina en{' '}
          <code className="font-mono text-body">.json</code>, lee ese reporte
          tal cual (se genera con{' '}
          <code className="font-mono text-body">
            wefaber-slop . --report out
          </code>
          ).
        </p>
      </div>

      <form
        onSubmit={submit}
        className="flex flex-wrap items-end gap-2"
        aria-busy={busy}
      >
        <div className="grid min-w-0 flex-1 gap-1">
          <label htmlFor="report-url" className="text-meta text-muted">
            URL de la página o del reporte
          </label>
          <Field
            id="report-url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="wefaber.net"
            invalid={Boolean(error)}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <Button type="submit" variant="primary" disabled={busy}>
          <Link2 size={16} aria-hidden="true" />
          {busy ? 'Analizando…' : 'Analizar'}
        </Button>
        <Button onClick={() => input.current?.click()}>
          <Upload size={16} aria-hidden="true" />
          Abrir archivo
        </Button>
        <Button variant="ghost" onClick={onSample}>
          Ver ejemplo
        </Button>
      </form>

      <div aria-live="polite">
        {error ? (
          <p className="text-body text-danger">{error}</p>
        ) : (
          <p className="text-meta text-muted">
            {url.trim()
              ? 'Enter para analizar la URL.'
              : 'Falta la URL o el archivo.'}
          </p>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="slop-report.json"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onFile(file)
        }}
      />
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          const file = event.dataTransfer.files?.[0]
          if (file) onFile(file)
        }}
        className="h-14 rounded-card border border-dashed border-border"
        aria-hidden="true"
      />
    </EmptyState>
  )
}
