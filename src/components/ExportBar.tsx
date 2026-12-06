import { useState } from 'react'
import { Check, ClipboardCopy, Download } from 'lucide-react'
import { Button } from '@wefaber/ui'
import {
  briefFile,
  briefMarkdown,
  csvFile,
  download,
  jsonFile,
} from '@/lib/export'
import type { SlopFixPack } from '@/lib/pack'

/** Takes the report out of the page: three files and the brief on the clipboard. */
export function ExportBar({ pack }: { pack: SlopFixPack }) {
  const [copied, setCopied] = useState(false)

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefMarkdown(pack))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid gap-2" role="group" aria-label="Exportar el reporte">
      <p className="text-meta text-muted">Exportar</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => download(jsonFile(pack))}>
          <Download size={16} aria-hidden="true" />
          JSON
        </Button>
        <Button onClick={() => download(briefFile(pack))}>
          <Download size={16} aria-hidden="true" />
          Brief .md
        </Button>
        <Button
          onClick={() => download(csvFile(pack))}
          disabled={pack.task.tasks.length === 0}
        >
          <Download size={16} aria-hidden="true" />
          Tareas .csv
        </Button>
        <Button variant="ghost" onClick={copyBrief} aria-live="polite">
          {copied ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <ClipboardCopy size={16} aria-hidden="true" />
          )}
          {copied ? 'Copiado' : 'Copiar brief'}
        </Button>
      </div>
    </div>
  )
}
