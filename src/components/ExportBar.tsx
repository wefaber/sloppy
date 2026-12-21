import { useState } from 'react'
import { Check, Clipboard, CloudDownload, FileText } from 'runeicons-react'
import { Button, Menu, MenuItem } from '@wefaber/ui'
import { Glyph } from '@/components/Glyph'
import {
  briefFile,
  briefMarkdown,
  csvFile,
  download,
  jsonFile,
} from '@/lib/export'
import type { SlopFixPack } from '@/lib/pack-types'
import { ICON } from '@/lib/styles'

/** Takes the report out of the page from a floating menu: three files and the brief on the clipboard. */
export function ExportBar({ pack }: { pack: SlopFixPack }) {
  const [open, setOpen] = useState(false)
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
    <div className="flex items-center gap-2">
      <span aria-live="polite" className="text-meta text-muted">
        {copied ? 'Brief copiado' : ''}
      </span>
      <Menu
        open={open}
        onOpenChange={setOpen}
        label="Exportar el reporte"
        align="end"
        trigger={(props) => (
          <Button {...props}>
            <Glyph icon={CloudDownload} />
            Exportar
          </Button>
        )}
      >
        <MenuItem
          icon={<FileText size={ICON} />}
          hint=".json"
          onSelect={() => download(jsonFile(pack))}
        >
          Reporte JSON
        </MenuItem>
        <MenuItem
          icon={<FileText size={ICON} />}
          hint=".md"
          onSelect={() => download(briefFile(pack))}
        >
          Brief en Markdown
        </MenuItem>
        <MenuItem
          icon={<FileText size={ICON} />}
          hint=".csv"
          onSelect={() => download(csvFile(pack))}
        >
          Tareas en CSV
        </MenuItem>
        <MenuItem
          icon={copied ? <Check size={ICON} /> : <Clipboard size={ICON} />}
          onSelect={() => void copyBrief()}
        >
          Copiar brief
        </MenuItem>
      </Menu>
    </div>
  )
}
