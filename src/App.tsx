import { useCallback, useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@wefaber/ui'
import { HistoryList } from '@/components/HistoryList'
import { ReportView } from '@/components/ReportView'
import { SourceHistory } from '@/components/SourceHistory'
import { SourcePanel } from '@/components/SourcePanel'
import {
  forSource,
  loadHistory,
  makeEntry,
  record,
  removeSource,
  saveHistory,
  sourcesOf,
  type HistoryEntry,
} from '@/lib/history'
import { parsePack } from '@/lib/pack'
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
const SAMPLE = 'sample-slop-report.json'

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
  const [current, setCurrent] = useState<HistoryEntry | null>(null)
  const [history, setHistory] = useState(() =>
    loadHistory(globalThis.localStorage),
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [busySource, setBusySource] = useState<string | null>(null)
  const historyRef = useRef(history)
  const pack = current?.pack ?? null
  const [light, setLight] = useState(
    () => globalThis.localStorage?.getItem(THEME_KEY) === 'light',
  )
  const started = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    globalThis.localStorage?.setItem(THEME_KEY, light ? 'light' : 'dark')
  }, [light])

  const commit = useCallback((next: HistoryEntry[]) => {
    historyRef.current = saveHistory(next, globalThis.localStorage)
    setHistory(historyRef.current)
  }, [])

  const show = useCallback((entry: HistoryEntry) => {
    setCurrent(entry)
    setError(null)
    globalThis.history?.replaceState(
      null,
      '',
      entry.kind === 'url'
        ? searchFor(entry.source)
        : (globalThis.location?.pathname ?? '/'),
    )
  }, [])

  /**
   * A URL on the page: a report to read, or a site to analyze. One already in the history opens from there without
   * asking again; `fresh` asks again and adds a snapshot.
   */
  const open = useCallback(
    async (raw: string, fresh = false) => {
      setBusy(true)
      setBusySource(null)
      setError(null)
      try {
        const url = resolveReportUrl(
          raw,
          globalThis.location?.origin ?? 'http://localhost',
        )
        setBusySource(url)
        const saved = fresh ? undefined : forSource(historyRef.current, url)[0]
        if (saved) {
          show(saved)
          return
        }
        const response = isPackUrl(url)
          ? await fetch(url, {
              signal: AbortSignal.timeout(LOAD_TIMEOUT),
              cache: 'no-store',
            })
          : await fetch(
              `/api/analyze?url=${encodeURIComponent(url)}${fresh ? '&fresh=1' : ''}`,
              { signal: AbortSignal.timeout(ANALYZE_TIMEOUT) },
            )
        if (!response.ok)
          throw new Error(
            isPackUrl(url)
              ? `El servidor respondió ${response.status}.`
              : await serverError(response),
          )
        const entry = makeEntry(url, 'url', parsePack(await response.json()))
        // the bundled example is not a source anyone asked for: it opens, it is not remembered
        if (!url.endsWith(`/${SAMPLE}`))
          commit(record(historyRef.current, entry))
        globalThis.localStorage?.setItem(URL_KEY, url)
        show(entry)
      } catch (cause) {
        setError(readError(cause))
        // a failed re-check keeps the report on screen; a failed first read has none to keep
      } finally {
        setBusy(false)
        setBusySource(null)
      }
    },
    [commit, show],
  )

  const openFile = useCallback(
    async (file: File) => {
      try {
        const entry = makeEntry(
          file.name,
          'file',
          parsePack(JSON.parse(await file.text())),
        )
        commit(record(historyRef.current, entry))
        show(entry)
      } catch (cause) {
        setError(readError(cause))
      }
    },
    [commit, show],
  )

  const sample = useCallback(() => open(SAMPLE), [open])
  const recheck = useCallback((source: string) => open(source, true), [open])
  const remove = useCallback(
    (source: string) => commit(removeSource(historyRef.current, source)),
    [commit],
  )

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
                setCurrent(null)
                setError(null)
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
          {current ? (
            <SourceHistory
              entry={current}
              entries={history}
              busy={busy}
              error={error}
              onOpen={show}
              onRecheck={recheck}
            />
          ) : null}
          <ReportView pack={pack} />
        </>
      ) : (
        <>
          <SourcePanel
            onFile={openFile}
            onUrl={open}
            onSample={sample}
            error={error}
            busy={busy}
          />
          <HistoryList
            entries={history}
            sources={sourcesOf(history)}
            busySource={busySource}
            onOpen={show}
            onRecheck={recheck}
            onRemove={remove}
          />
        </>
      )}

      <footer className="pt-2 text-meta text-muted">
        El análisis corre en este proceso con{' '}
        <code className="font-mono">@wefaber/slop</code>: una página se lee como
        la sirve el servidor, un reporte se lee como lo escribió el build.
      </footer>
    </main>
  )
}
