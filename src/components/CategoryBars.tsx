import { categoriesOf, pct, type SlopFixPack } from '@/lib/pack'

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
}

/** Where the findings pile up, as a share of the whole. */
export function CategoryBars({ pack }: { pack: SlopFixPack }) {
  const categories = categoriesOf(pack)
  if (categories.length === 0)
    return (
      <p className="text-body text-muted">No hay hallazgos por categoría.</p>
    )
  return (
    <ul className="grid gap-3">
      {categories.map((entry) => (
        <li
          key={entry.category}
          className="grid grid-cols-[110px_1fr_64px] items-center gap-3 max-sm:grid-cols-[84px_1fr_52px]"
        >
          <span className="text-body">
            {LABEL[entry.category] ?? entry.category}
          </span>
          <span
            className="h-2 overflow-hidden rounded-full bg-surface-2"
            aria-hidden="true"
          >
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: pct(entry.share) }}
            />
          </span>
          <span className="text-right text-meta text-muted tabular-nums">
            {entry.findings} · {pct(entry.share)}
          </span>
        </li>
      ))}
    </ul>
  )
}
