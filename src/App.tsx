import { useCallback, useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'runeicons-react'
import { Button, IconButton } from '@wefaber/ui'
import { HistoryList } from '@/components/HistoryList'
import { ReportView } from '@/components/ReportView'
import { SourceHistory } from '@/components/SourceHistory'
import { SourcePanel } from '@/components/SourcePanel'
import {
  imageError,
  readReportFile,
  readTextFile,
  reportError,
  requestBrands,
  requestImagePack,
  requestPack,
  requestTextPack,
  textError,
} from '@/lib/client'
import {
  loadHistory,
  makeEntry,
  record,
  removeSource,
  saveHistory,
} from '@/lib/history'
import { forSource, sourcesOf } from '@/lib/history-view'
import type { HistoryEntry } from '@/lib/history-types'
import { parsePack } from '@/lib/pack'
import { resolveReportUrl, searchFor, urlFromSearch } from '@/lib/source'
import { ICON } from '@/lib/styles'
import { planUpload, textName, type UploadPlan } from '@/lib/upload'

const THEME_KEY = 'slop-report:theme'
/** The bundled examples: they open, they are not remembered. Root-relative, so they are read as paths, not hosts. */
const SAMPLES = ['/sample-slop-report.json', '/sample-image-report.json']

const paintThemeColor = () => {
  const root = document.documentElement
  const value = getComputedStyle(root).getPropertyValue('--bg').trim()
  if (!value) return
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
  }
  meta.content = value
}

export default function App() {
  const [current, setCurrent] = useState<HistoryEntry | null>(null)
  const [history, setHistory] = useState(() =>
    loadHistory(globalThis.localStorage),
  )
  const [error, setError] = useState<string | null>(null)
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [busySource, setBusySource] = useState<string | null>(null)
  const historyRef = useRef(history)
  const pack = current?.pack ?? null
  const [light, setLight] = useState(
    () => globalThis.localStorage?.getItem(THEME_KEY) === 'light',
  )
  const started = useRef(false)
  const [brands, setBrands] = useState<string[]>([])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = light ? 'light' : 'dark'
    try {
      globalThis.localStorage?.setItem(THEME_KEY, light ? 'light' : 'dark')
    } catch {
      /* sin almacenamiento: el tema vale para esta pestaña */
    }
    paintThemeColor()
  }, [light])

  const commit = useCallback((next: HistoryEntry[]) => {
    historyRef.current = saveHistory(next, globalThis.localStorage)
    setHistory(historyRef.current)
  }, [])

  const show = useCallback((entry: HistoryEntry) => {
    setCurrent(entry)
    setError(null)
    const hash = globalThis.location?.hash ?? ''
    globalThis.history?.replaceState(
      null,
      '',
      entry.kind === 'url'
        ? `${searchFor(entry.source)}${hash}`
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
        const entry = makeEntry(
          url,
          'url',
          parsePack(await requestPack(url, fresh)),
        )
        if (!SAMPLES.some((sample) => url.endsWith(sample)))
          commit(record(historyRef.current, entry))
        show(entry)
      } catch (cause) {
        setError(reportError(cause))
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
          parsePack(await readReportFile(file)),
        )
        commit(record(historyRef.current, entry))
        show(entry)
      } catch (cause) {
        setError(reportError(cause))
      }
    },
    [commit, show],
  )

  /** Designs go to the server, which runs the kit over them. Saved like a file: an upload cannot be re-checked. */
  const openImages = useCallback(
    async (files: File[], brand: string) => {
      setBusy(true)
      setBusySource(null)
      setError(null)
      try {
        const name =
          files.length === 1 ? files[0].name : `${files.length} diseños`
        const entry = makeEntry(
          name,
          'file',
          parsePack(await requestImagePack(files, brand)),
        )
        commit(record(historyRef.current, entry))
        show(entry)
      } catch (cause) {
        setError(imageError(cause))
      } finally {
        setBusy(false)
      }
    },
    [commit, show],
  )

  /** A text goes to the server too, and only its report is kept, here in the browser. */
  const openText = useCallback(
    async (
      name: string,
      read: () => Promise<string>,
      fail: (message: string) => void,
    ) => {
      setBusy(true)
      setBusySource(null)
      setError(null)
      setPasteError(null)
      try {
        const entry = makeEntry(
          name,
          'file',
          parsePack(await requestTextPack(name, await read())),
        )
        commit(record(historyRef.current, entry))
        show(entry)
      } catch (cause) {
        fail(textError(cause))
      } finally {
        setBusy(false)
      }
    },
    [commit, show],
  )

  const pasteText = useCallback(
    (text: string) =>
      openText(textName(text), () => Promise.resolve(text), setPasteError),
    [openText],
  )

  /** One entry point for a drop or a choice: a report opens, a text or designs are analyzed, anything else says why not. */
  const openFiles = useCallback(
    (files: File[], brand: string) => {
      const plan: UploadPlan<File> = planUpload(files)
      if (plan.kind === 'error') {
        setError(plan.message)
        return
      }
      if (plan.kind === 'report') return openFile(plan.file)
      if (plan.kind === 'text')
        return openText(plan.file.name, () => readTextFile(plan.file), setError)
      return openImages(plan.files, brand)
    },
    [openFile, openImages, openText],
  )

  const sample = useCallback(() => open(SAMPLES[0]), [open])
  const sampleImage = useCallback(() => open(SAMPLES[1]), [open])
  const recheck = useCallback((source: string) => open(source, true), [open])
  const remove = useCallback(
    (source: string) => commit(removeSource(historyRef.current, source)),
    [commit],
  )
  const closeReport = useCallback(() => {
    setCurrent(null)
    setError(null)
    globalThis.history?.replaceState(
      null,
      '',
      globalThis.location?.pathname ?? '/',
    )
  }, [])

  useEffect(() => {
    if (started.current) return
    started.current = true
    const fromQuery = urlFromSearch(globalThis.location?.search ?? '')
    if (fromQuery) void open(fromQuery)
  }, [open])

  useEffect(() => {
    void requestBrands().then(setBrands)
  }, [])

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border bg-bg">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <h1 className="flex min-w-0 flex-1 items-baseline gap-2">
            <span className="font-display text-h2 font-bold tracking-tight">
              sloppy
            </span>
            <span className="hidden truncate text-meta font-normal text-muted sm:inline">
              AI slop · qué tell lo dispara y cómo se arregla
            </span>
          </h1>
          <div className="flex items-center gap-2">
            {pack ? (
              <Button onClick={closeReport}>Cerrar reporte</Button>
            ) : null}
            <IconButton
              label={light ? 'Usar tema oscuro' : 'Usar tema claro'}
              icon={light ? <Moon size={ICON} /> : <Sun size={ICON} />}
              onClick={() => setLight((value) => !value)}
            />
          </div>
        </div>
      </header>

      <main
        className={`mx-auto grid w-full flex-1 content-start gap-gutter px-4 py-5 sm:px-6 ${
          pack ? 'max-w-[1440px]' : 'max-w-[1040px]'
        }`}
      >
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
            <ReportView key={current?.id} pack={pack} />
          </>
        ) : (
          <>
            <SourcePanel
              onFiles={openFiles}
              onUrl={open}
              onText={pasteText}
              onSample={sample}
              onSampleImage={sampleImage}
              brands={brands}
              error={error}
              textError={pasteError}
              onDismissError={() => {
                setError(null)
                setPasteError(null)
              }}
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
      </main>

      <footer
        className={`mx-auto w-full px-4 pb-5 sm:px-6 ${
          pack ? 'max-w-[1440px]' : 'max-w-[1040px]'
        }`}
      >
        <div className="border-t border-border pt-3 text-meta text-muted">
          <p className="max-w-[90ch]">
            El análisis corre en este proceso con{' '}
            <code className="font-mono">@wefaber/slop</code>: una página se lee
            como la sirve el servidor y un reporte como lo escribió el build. Un
            texto pasa por el servidor para analizarse y no se guarda ahí. El
            historial queda sólo en este navegador.
          </p>
        </div>
      </footer>
    </div>
  )
}
