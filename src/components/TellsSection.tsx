import { useState } from 'react'
import { m } from 'motion/react'
import { Button, Chip, EmptyState, Field } from '@wefaber/ui'
import { TellTable } from '@/components/TellTable'
import { tellsOn } from '@/lib/report'
import type { SlopFixPack, SlopSeverity, SlopTell } from '@/lib/pack-types'
import { SEVERITY_LABEL } from '@/lib/severity'

type SeverityFilter = 'all' | SlopSeverity
const SEVERITIES: SeverityFilter[] = ['all', 'high', 'medium', 'low']

const labelOf = (filter: SeverityFilter) =>
  filter === 'all' ? 'Todas' : SEVERITY_LABEL[filter]

const matches = (tell: SlopTell, needle: string) =>
  !needle ||
  [tell.rule, tell.message, tell.fix, tell.category].some((value) =>
    value.toLowerCase().includes(needle),
  ) ||
  tell.files.some((file) => file.toLowerCase().includes(needle))

/** The tells of the report (or of one design), filtered by severity and text above the table. */
export function TellsSection({
  pack,
  image = null,
  onOpenTell,
}: {
  pack: SlopFixPack
  image?: string | null
  onOpenTell?: (tell: SlopTell) => void
}) {
  const [severity, setSeverity] = useState<SeverityFilter>('all')
  const [query, setQuery] = useState('')
  const all = image ? tellsOn(pack, image) : pack.tells
  const needle = query.trim().toLowerCase()
  const filtered = all.filter(
    (tell) =>
      (severity === 'all' || tell.severity === severity) &&
      matches(tell, needle),
  )
  const countOf = (filter: SeverityFilter) =>
    filter === 'all'
      ? all.length
      : all.filter((tell) => tell.severity === filter).length
  const clear = () => {
    setSeverity('all')
    setQuery('')
  }

  if (all.length === 0)
    return (
      <EmptyState>
        <p className="text-body text-text">
          {image
            ? 'Ningún tell en este diseño.'
            : 'Ningún tell: no hay nada para corregir.'}
        </p>
        <p className="mt-1 text-meta">
          {image
            ? 'Elegí otro diseño con Ver todas.'
            : pack.subject === 'text'
              ? 'Ninguna señal de escritura genérica. No dice si el texto es bueno ni quién lo escribió.'
              : 'El reporte pasó todas las reglas del kit.'}
        </p>
      </EmptyState>
    )

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,auto)_minmax(0,1fr)] sm:items-end">
        <div className="grid gap-1.5">
          <span className="text-meta text-muted">Severidad</span>
          <div
            role="group"
            aria-label="Filtrar por severidad"
            className="flex flex-wrap gap-1.5"
          >
            {SEVERITIES.map((filter) => (
              <Chip
                key={filter}
                selected={severity === filter}
                onClick={() => setSeverity(filter)}
                className="gap-1.5 font-sans text-body"
              >
                {labelOf(filter)}
                <span className="tabular-nums opacity-75">
                  {countOf(filter)}
                </span>
              </Chip>
            ))}
          </div>
        </div>
        <div className="grid min-w-0 gap-1.5 sm:max-w-xs sm:justify-self-end">
          <label htmlFor="tell-search" className="text-meta text-muted">
            Buscar en regla, fix o archivo
          </label>
          <Field
            id="tell-search"
            type="search"
            density="compact"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="frosted-glass"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </div>

      <p className="text-meta text-muted tabular-nums" aria-live="polite">
        {filtered.length === all.length
          ? `${all.length} tells`
          : `${filtered.length} de ${all.length} tells`}
      </p>

      <m.div
        key={`${severity}:${image ?? ''}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
      >
        {filtered.length === 0 ? (
          <EmptyState className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-body text-text">
              Ningún tell coincide con el filtro.
            </p>
            <Button variant="ghost" onClick={clear}>
              Limpiar filtros
            </Button>
          </EmptyState>
        ) : (
          <TellTable
            pack={pack}
            image={image}
            rows={filtered}
            onOpenTell={onOpenTell}
          />
        )}
      </m.div>
    </div>
  )
}
