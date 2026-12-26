import { CategoryBar, ChartCard, Tile } from '@wefaber/ui'
import { categoriesOf, pct } from '@/lib/pack'
import type { SlopFixPack } from '@/lib/pack-types'

const LABEL: Record<string, string> = {
  color: 'Color',
  type: 'Tipografía',
  copy: 'Copy',
  components: 'Componentes',
  layout: 'Layout',
  motion: 'Movimiento',
  composition: 'Composición',
  imagery: 'Imagen',
  ornament: 'Ornamento',
  phrasing: 'Frases hechas',
  claims: 'Afirmaciones vacías',
  structure: 'Estructura',
  punctuation: 'Puntuación',
  repetition: 'Repetición',
}

/** Charts cap series at five: the rest is grouped as "Otros" and stays readable in the legend. */
const MAX_SERIES = 5

/** Where the findings pile up, as a share of the whole, in the house ChartCard. */
export function CategoryBars({ pack }: { pack: SlopFixPack }) {
  const categories = categoriesOf(pack)
  if (categories.length === 0)
    return (
      <Tile title="Por categoría">
        <p className="text-body text-muted">No hay hallazgos por categoría.</p>
      </Tile>
    )

  const named = categories.map((entry) => ({
    name: LABEL[entry.category] ?? entry.category,
    findings: entry.findings,
    share: entry.share,
  }))
  const rest = named.slice(MAX_SERIES - 1)
  const slices =
    named.length <= MAX_SERIES
      ? named
      : [
          ...named.slice(0, MAX_SERIES - 1),
          {
            name: 'Otros',
            findings: rest.reduce((total, item) => total + item.findings, 0),
            share: rest.reduce((total, item) => total + item.share, 0),
          },
        ]

  return (
    <ChartCard
      title="Por categoría"
      kpis={[
        { label: 'Hallazgos', value: pack.counts.findings },
        { label: 'Tells', value: pack.counts.tells },
      ]}
      legend={slices.map((slice) => ({
        name: slice.name,
        value: `${slice.findings} · ${pct(slice.share)}`,
      }))}
      className="h-full max-w-none!"
    >
      <CategoryBar
        className="w-full"
        label="Hallazgos por categoría"
        categories={slices.map((slice) => ({
          name: slice.name,
          value: slice.findings,
        }))}
      />
    </ChartCard>
  )
}
