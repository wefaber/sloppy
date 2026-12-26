import { useRef, useState, type FormEvent } from 'react'
import { CloudUpload, Link2 } from 'runeicons-react'
import { Button, EmptyState, Field, Tile } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import { TextForm } from '@/components/TextForm'
import { resolveReportUrl } from '@/lib/source'
import { MAX_IMAGES, MAX_IMAGE_BYTES } from '@/lib/upload'

const ACCEPT =
  'application/json,.json,.md,.mdx,.markdown,.txt,text/plain,text/markdown,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'
const MAX_MB = Math.round(MAX_IMAGE_BYTES / (1024 * 1024))

const urlIssue = (value: string): string | null => {
  try {
    resolveReportUrl(value, 'http://localhost')
    return null
  } catch (cause) {
    return cause instanceof Error ? cause.message : 'No parece una URL.'
  }
}

/** The empty screen: a URL, a pasted text, dropped or chosen files (a report, a text or designs), the brand, and the two samples. */
export function SourcePanel({
  onFiles,
  onUrl,
  onText,
  onSample,
  onSampleImage,
  brands = [],
  error,
  textError = null,
  onDismissError,
  busy = false,
}: {
  onFiles: (files: File[], brand: string) => void
  onUrl: (url: string) => void
  onText: (text: string) => void
  onSample: () => void
  onSampleImage: () => void
  /** Brand names from `/api/brands`. Empty (or not loaded) hides the selector. */
  brands?: string[]
  error: string | null
  /** An error about the pasted text: it shows under that field, not under the URL. */
  textError?: string | null
  onDismissError?: () => void
  busy?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [brand, setBrand] = useState('')
  const [over, setOver] = useState(false)
  const [touched, setTouched] = useState(false)
  const [issue, setIssue] = useState<string | null>(null)

  const trimmed = url.trim()
  const shownIssue = issue ?? (touched && trimmed ? urlIssue(trimmed) : null)
  const shownError = shownIssue ?? error
  const invalid = Boolean(shownIssue || error)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setTouched(true)
    if (!trimmed) {
      setIssue('Pegá la URL de la página o del reporte, o abrí un archivo.')
      document.getElementById('report-url')?.focus()
      return
    }
    const nextIssue = urlIssue(trimmed)
    if (nextIssue) {
      setIssue(nextIssue)
      document.getElementById('report-url')?.focus()
      return
    }
    setIssue(null)
    onUrl(trimmed)
  }

  return (
    <Tile title="Analizar">
      <div className="grid gap-5">
        <p className="max-w-[68ch] text-body text-muted">
          Pegá la URL de una página y lee su HTML y CSS. Si la URL termina en{' '}
          <code className="font-mono text-body">.json</code>, lee ese reporte
          tal cual (se genera con{' '}
          <code className="font-mono text-body">
            wefaber-slop . --report out
          </code>
          ). También podés pegar un texto, o arrastrar un reporte, un .md o
          .txt, o diseños en PNG, JPG o WEBP.
        </p>

        <form
          className="grid gap-2"
          onSubmit={submit}
          aria-busy={busy}
          noValidate
        >
          <label htmlFor="report-url" className="text-body font-medium">
            URL de la página o del reporte
          </label>
          <div className="flex flex-wrap items-start gap-2">
            <Field
              id="report-url"
              className="min-w-0 flex-1"
              value={url}
              onChange={(event) => {
                const next = event.target.value
                setUrl(next)
                if (error) onDismissError?.()
                setIssue(touched && next.trim() ? urlIssue(next.trim()) : null)
              }}
              onBlur={() => {
                setTouched(true)
                setIssue(trimmed ? urlIssue(trimmed) : null)
              }}
              placeholder="wefaber.net"
              invalid={invalid}
              aria-describedby="url-summary"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" variant="primary">
              <Glyph icon={Link2} />
              {busy ? 'Analizando…' : 'Analizar'}
            </Button>
          </div>
          <div
            id="url-summary"
            aria-live="polite"
            className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1"
          >
            {shownError ? (
              <>
                <p className="text-body text-danger" role="alert">
                  {shownError}
                </p>
                {error && trimmed ? (
                  <Button
                    variant="ghost"
                    onClick={() => onUrl(trimmed)}
                    disabled={busy}
                  >
                    Reintentar
                  </Button>
                ) : null}
              </>
            ) : (
              <p className="text-meta text-muted">
                {trimmed
                  ? 'Enter para analizar la URL.'
                  : 'Falta la URL o el archivo.'}
              </p>
            )}
          </div>
        </form>

        <TextForm
          onText={onText}
          error={textError}
          onDismissError={onDismissError}
          busy={busy}
        />

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            aria-label="slop-report.json, texto .md o .txt, o imágenes de diseño"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ''
              if (files.length > 0) onFiles(files, brand)
            }}
          />
          <Button onClick={() => input.current?.click()} disabled={busy}>
            <Glyph icon={CloudUpload} />
            Abrir archivo
          </Button>
          <Button variant="ghost" onClick={onSample}>
            Ver ejemplo
          </Button>
          <Button variant="ghost" onClick={onSampleImage}>
            Ver ejemplo de diseño
          </Button>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setOver(false)
            const files = Array.from(event.dataTransfer.files)
            if (files.length > 0) onFiles(files, brand)
          }}
        >
          <EmptyState
            className={`grid justify-items-center gap-1 text-center transition-colors duration-(--dur-fast) ${
              over ? 'border-accent bg-surface-2' : ''
            }`}
          >
            <Glyph icon={CloudUpload} size={20} />
            <p className="text-body text-text">
              Arrastrá un slop-report.json, un texto .md o .txt, o diseños PNG,
              JPG o WEBP
            </p>
            <p className="text-meta">
              Hasta {MAX_IMAGES} diseños, {MAX_MB} MB cada uno. Si preferís, usá
              Abrir archivo.
            </p>
          </EmptyState>
        </div>

        {brands.length > 0 ? (
          <div className="grid max-w-xs gap-1">
            <label htmlFor="report-brand" className="text-body font-medium">
              Marca
            </label>
            <select
              id="report-brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="h-10 w-full rounded-control border border-border bg-surface px-3 text-body-lg text-text"
            >
              <option value="">Sin marca</option>
              {brands.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <p className="text-meta text-muted">
              Si elegís una marca, el análisis de diseños usa sus tokens.
            </p>
          </div>
        ) : null}
      </div>
    </Tile>
  )
}
