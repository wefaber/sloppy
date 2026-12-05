import { useCallback, useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@wefaber/ui'
import { Dropzone } from '@/components/Dropzone'
import { ReportView } from '@/components/ReportView'
import { parsePack, type SlopFixPack } from '@/lib/pack'

const THEME_KEY = 'slop-report:theme'

const readError = (error: unknown) =>
  error instanceof Error ? error.message : 'No se pudo leer el archivo.'

export default function App() {
  const [pack, setPack] = useState<SlopFixPack | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [light, setLight] = useState(
    () => globalThis.localStorage?.getItem(THEME_KEY) === 'light',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    globalThis.localStorage?.setItem(THEME_KEY, light ? 'light' : 'dark')
  }, [light])

  const open = useCallback(async (file: File) => {
    try {
      setPack(parsePack(JSON.parse(await file.text())))
      setError(null)
    } catch (cause) {
      setError(readError(cause))
    }
  }, [])

  const sample = useCallback(async () => {
    try {
      const response = await fetch('sample-slop-report.json')
      if (!response.ok)
        throw new Error(`No se pudo cargar el ejemplo (${response.status}).`)
      setPack(parsePack(await response.json()))
      setError(null)
    } catch (cause) {
      setError(readError(cause))
    }
  }, [])

  return (
    <main className="mx-auto grid max-w-[1180px] gap-gutter p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-semibold">AI slop</h1>
          <p className="text-body text-muted">
            Dónde el build se parece a todos los demás, y la línea que lo
            dispara.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pack ? (
            <Button onClick={() => setPack(null)}>Cerrar reporte</Button>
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
        <ReportView pack={pack} />
      ) : (
        <Dropzone onFile={open} onSample={sample} error={error} />
      )}

      <footer className="pt-2 text-meta text-muted">
        El reporte se genera con{' '}
        <code className="font-mono">wefaber-slop . --report out</code> y este
        proyecto no lo calcula: lo lee.
      </footer>
    </main>
  )
}
