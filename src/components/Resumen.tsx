import { Tile } from '@wefaber/ui'
import { CategoryBars } from '@/components/CategoryBars'
import { ExportBar } from '@/components/ExportBar'
import { ScoreRing } from '@/components/ScoreRing'
import type { SlopFixPack } from '@/lib/pack-types'

/** Score, verdict, where it comes from, and the category breakdown, side by side. */
export function Resumen({ pack }: { pack: SlopFixPack }) {
  const isImage = pack.subject === 'image'
  const meta = [
    `${pack.counts.tells} tells`,
    `${pack.counts.findings} hallazgos`,
    `${pack.scanned} ${isImage ? 'diseños' : 'archivos'}`,
    pack.verified
      ? `${pack.dismissed} descartados por el modelo local`
      : 'sin verificar',
  ].join(' · ')
  const generated = `${pack.tool} · ${new Date(pack.generatedAt).toLocaleString('es-UY')}`
  return (
    <div className="grid gap-gutter xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] xl:items-stretch">
      <Tile
        title="Score"
        actions={<ExportBar pack={pack} />}
        className="h-full"
      >
        <ScoreRing score={pack.score} verdict={pack.verdict} />
        <dl className="mt-5 grid gap-2.5 border-t border-border pt-4 text-meta">
          <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
            <dt className="text-muted">Fuente</dt>
            <dd className="font-mono break-all text-text">{pack.root}</dd>
          </div>
          <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
            <dt className="text-muted">Conteos</dt>
            <dd className="text-muted">{meta}</dd>
          </div>
          <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
            <dt className="text-muted">Generado</dt>
            <dd className="text-muted tabular-nums">{generated}</dd>
          </div>
        </dl>
      </Tile>
      <CategoryBars pack={pack} />
    </div>
  )
}
