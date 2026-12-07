import { useState } from 'react'
import { Button, Tile } from '@wefaber/ui'
import { CategoryBars } from '@/components/CategoryBars'
import { ExportBar } from '@/components/ExportBar'
import { FixPack } from '@/components/FixPack'
import { ImageGrid } from '@/components/ImageGrid'
import { ScoreRing } from '@/components/ScoreRing'
import { TellDetails } from '@/components/TellDetails'
import { TellTable } from '@/components/TellTable'
import type { SlopFixPack } from '@/lib/pack'

/** The report itself, from a pack already parsed: the unit a test can render without a browser. */
export function ReportView({ pack }: { pack: SlopFixPack }) {
  const [image, setImage] = useState<string | null>(null)
  const isImage = pack.subject === 'image'
  const meta = [
    `${pack.counts.tells} tells`,
    `${pack.counts.findings} hallazgos`,
    `${pack.scanned} ${isImage ? 'diseños' : 'archivos'}`,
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

      {isImage ? (
        <Tile title="Imágenes">
          <p className="mb-3 text-body text-muted">
            Peor primero. Tocá un diseño para ver sólo sus tells y su evidencia.
          </p>
          <ImageGrid
            images={pack.images ?? []}
            selected={image}
            onSelect={setImage}
          />
        </Tile>
      ) : null}

      {image ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 text-body text-muted"
        >
          <p>
            Viendo sólo <span className="font-mono text-meta">{image}</span>
          </p>
          <Button variant="ghost" onClick={() => setImage(null)}>
            Ver todas
          </Button>
        </div>
      ) : null}

      <Tile title="Tells">
        <TellTable pack={pack} image={image} />
      </Tile>

      <Tile title="Qué lo dispara">
        <p className="mb-3 text-body text-muted">
          {isImage
            ? 'La región de cada hallazgo marcada sobre el diseño.'
            : 'La línea exacta de cada tell, con dos de contexto.'}
        </p>
        <TellDetails pack={pack} image={image} />
      </Tile>

      <Tile title="Tarea para un agente">
        <FixPack pack={pack} image={image} />
      </Tile>
    </>
  )
}
