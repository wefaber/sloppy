import { useRef, useState, type FormEvent } from 'react'
import { Link2, Upload } from 'lucide-react'
import { Button, EmptyState, Field } from '@wefaber/ui'
import { MAX_IMAGES } from '@/lib/upload'

const ACCEPT =
  'application/json,.json,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'

/** The empty screen: a URL, dropped or chosen files (a report or designs), or one of the two samples. */
export function SourcePanel({
  onFiles,
  onUrl,
  onSample,
  onSampleImage,
  brands = [],
  error,
  busy = false,
}: {
  onFiles: (files: File[], brand: string) => void
  onUrl: (url: string) => void
  onSample: () => void
  onSampleImage: () => void
  /** Brand names from `/api/brands`. Empty (or not loaded) hides the selector. */
  brands?: string[]
  error: string | null
  busy?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [brand, setBrand] = useState('')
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
          ). Un diseño (PNG, JPG o WEBP) se arrastra acá, de a hasta{' '}
          {MAX_IMAGES}.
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
        <Button onClick={() => input.current?.click()} disabled={busy}>
          <Upload size={16} aria-hidden="true" />
          Abrir archivo
        </Button>
        <Button variant="ghost" onClick={onSample}>
          Ver ejemplo
        </Button>
        <Button variant="ghost" onClick={onSampleImage}>
          Ver ejemplo de diseño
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
        accept={ACCEPT}
        multiple
        className="sr-only"
        aria-label="slop-report.json o imágenes de diseño"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          if (files.length > 0) onFiles(files, brand)
        }}
      />
      <div className="flex flex-wrap items-stretch gap-2">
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
          className="grid min-h-14 min-w-0 flex-1 place-items-center rounded-card border border-dashed border-border px-4 py-3 text-center text-meta text-muted"
        >
          Arrastrá un slop-report.json o imágenes PNG, JPG o WEBP
        </div>
        {brands.length > 0 ? (
          <div className="grid gap-1">
            <label htmlFor="report-brand" className="text-meta text-muted">
              Marca
            </label>
            <select
              id="report-brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="h-10 rounded-control border border-border bg-surface px-3 text-body-lg text-text"
            >
              <option value="">Sin marca</option>
              {brands.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
    </EmptyState>
  )
}
