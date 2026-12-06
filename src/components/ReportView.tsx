import { Tile } from '@wefaber/ui'
import { CategoryBars } from '@/components/CategoryBars'
import { ExportBar } from '@/components/ExportBar'
import { FixPack } from '@/components/FixPack'
import { ScoreRing } from '@/components/ScoreRing'
import { TellDetails } from '@/components/TellDetails'
import { TellTable } from '@/components/TellTable'
import type { SlopFixPack } from '@/lib/pack'

/** The report itself, from a pack already parsed: the unit a test can render without a browser. */
export function ReportView({ pack }: { pack: SlopFixPack }) {
  const meta = [
    `${pack.counts.tells} tells`,
    `${pack.counts.findings} hallazgos`,
    `${pack.scanned} archivos`,
    pack.verified
      ? `${pack.dismissed} descartados por el modelo local`
      : 'sin verificar',
  ].join(' · ')

  return (
    <>
      <div className="grid gap-gutter lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Tile title="Score">
          <ScoreRing score={pack.score} verdict={pack.verdict} />
          <div className="mt-4 grid gap-1">
            <p className="font-mono text-meta break-all text-muted">
              {pack.root}
            </p>
            <p className="text-meta text-muted">{meta}</p>
            <p className="text-meta text-muted">
              {pack.tool} · {new Date(pack.generatedAt).toLocaleString('es-UY')}
            </p>
          </div>
          <div className="mt-4">
            <ExportBar pack={pack} />
          </div>
        </Tile>
        <Tile title="Por categoría">
          <CategoryBars pack={pack} />
        </Tile>
      </div>

      <Tile title="Tells">
        <TellTable pack={pack} />
      </Tile>

      <Tile title="Qué lo dispara">
        <p className="mb-3 text-body text-muted">
          La línea exacta de cada tell, con dos de contexto.
        </p>
        <TellDetails pack={pack} />
      </Tile>

      <Tile title="Tarea para un agente">
        <FixPack pack={pack} />
      </Tile>
    </>
  )
}
