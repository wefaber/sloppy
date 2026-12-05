import { useCallback, useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@wefaber/ui'
import { ReportView } from '@/components/ReportView'
import { SourcePanel } from '@/components/SourcePanel'
import { parsePack, type SlopFixPack } from '@/lib/pack'
import {
  isPackUrl,
  resolveReportUrl,
  searchFor,
  urlFromSearch,
} from '@/lib/source'

const THEME_KEY = 'slop-report:theme'
const URL_KEY = 'slop-report:url'
const LOAD_TIMEOUT = 15_000
const ANALYZE_TIMEOUT = 60_000

const readError = (error: unknown) =>
  error instanceof TypeError
    ? 'No se pudo leer: revisá la URL, que el archivo exista y que el servidor permita CORS.'
    : error instanceof Error
      ? error.message
      : 'No se pudo leer el archivo.'

const serverError = async (response: Response) => {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? `El análisis falló (${response.status}).`
  } catch {
    return `El análisis falló (${response.status}).`
  }
}

export default function App() {
  const [pack, setPack] = useState<SlopFixPack | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [from, setFrom] = useState('')
  const [light, setLight] = useState(
    () => globalThis.localStorage?.getItem(THEME_KEY) === 'light',
  )
  const started = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    globalThis.localStorage?.setItem(THEME_KEY, light ? 'light' : 'dark')
  }, [light])

  /** A URL on the page: a report to read, or a site to analyze. */
  const open = useCallback(async (raw: string) => {
    setBusy(true)
    setError(null)
    try {
      const url = resolveReportUrl(
        raw,
        globalThis.location?.origin ?? 'http://localhost',
      )
      if (isPackUrl(url)) {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(LOAD_TIMEOUT),
          cache: 'no-store',
        })
        if (!response.ok)
          throw new Error(`El servidor respondió ${response.status}.`)
        setPack(parsePack(await response.json()))
      } else {
        const response = await fetch(
          `/api/analyze?url=${encodeURIComponent(url)}`,
          { signal: AbortSignal.timeout(ANALYZE_TIMEOUT) },
        )
        if (!response.ok) throw new Error(await serverError(response))
        setPack(parsePack(await response.json()))
      }
      setFrom(url)
      globalThis.localStorage?.setItem(URL_KEY, url)
      globalThis.history?.replaceState(null, '', searchFor(url))
    } catch (cause) {
      setError(readError(cause))
      setPack(null)
    } finally {
      setBusy(false)
    }
  }, [])

  const openFile = useCallback(async (file: File) => {
    try {
      setPack(parsePack(JSON.parse(await file.text())))
      setFrom(file.name)
      setError(null)
      globalThis.history?.replaceState(
        null,
        '',
        globalThis.location?.pathname ?? '/',
      )
    } catch (cause) {
      setError(readError(cause))
    }
  }, [])

  const sample = useCallback(() => open('sample-slop-report.json'), [open])

  useEffect(() => {
    if (started.current) return
    started.current = true
    const fromQuery = urlFromSearch(globalThis.location?.search ?? '')
    if (fromQuery) void open(fromQuery)
  }, [open])

  return (
    <main className="mx-auto grid max-w-[1180px] gap-gutter p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-semibold">AI slop</h1>
          <p className="text-body text-muted">
            Analiza una página o lee un reporte, y muestra la línea que lo
            dispara.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pack ? (
            <Button
              onClick={() => {
                setPack(null)
                globalThis.history?.replaceState(
                  null,
                  '',
                  globalThis.location?.pathname ?? '/',
                )
              }}
            >
              Cerrar reporte
            </Button>
          ) : null}
          <Button
            variant="ghost"
            onClick={() => setLight((value) => !value)}
            aria-pressed={light}
          >
            {light ? (
              <Moon size={16} aria-hidden="true" />
            ) : (
              <Sun size={16} aria-hidden="true" />
            )}
            {light ? 'Tema oscuro' : 'Tema claro'}
          </Button>
        </div>
      </header>

      {pack ? (
        <>
          <p className="-mt-2 text-meta break-all text-muted">{from}</p>
          <ReportView pack={pack} />
        </>
      ) : (
        <SourcePanel
          onFile={openFile}
          onUrl={open}
          onSample={sample}
          error={error}
          busy={busy}
        />
      )}

      <footer className="pt-2 text-meta text-muted">
        El análisis corre en este proceso con{' '}
        <code className="font-mono">@wefaber/slop</code>: una página se lee como
        la sirve el servidor, un reporte se lee como lo escribió el build.
      </footer>
    </main>
  )
}
