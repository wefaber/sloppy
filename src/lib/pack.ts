/** The contract `wefaber-slop . --report out` writes, and the only thing this page reads. */

export type SlopSeverity = 'high' | 'medium' | 'low'
export type SlopCategory = 'color' | 'type' | 'copy' | 'components' | 'layout'

export interface SlopContextLine {
  line: number
  text: string
}

export interface SlopEvidence {
  file: string
  line: number
  excerpt: string
  context?: SlopContextLine[]
}

export interface SlopTell {
  rule: string
  category: SlopCategory
  severity: SlopSeverity
  message: string
  fix: string
  count: number
  share: number
  files: string[]
  evidence: SlopEvidence[]
}

export interface SlopCategoryShare {
  category: SlopCategory
  tells: number
  findings: number
  share: number
}

export interface SlopFixTask {
  id: number
  rule: string
  severity: SlopSeverity
  file: string
  line: number
  excerpt: string
  fix: string
}

export interface SlopFixPack {
  generatedAt: string
  tool: string
  root: string
  score: number
  verdict: string
  scanned: number
  verified: boolean
  dismissed: number
  counts: { tells: number; findings: number }
  categories: SlopCategoryShare[]
  tells: SlopTell[]
  task: { goal: string; rules: string[]; done: string; tasks: SlopFixTask[] }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const pct = (share: number) =>
  `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`

export const SEVERITY_LABEL: Record<SlopSeverity, string> = {
  high: 'alta',
  medium: 'media',
  low: 'baja',
}

export const SEVERITY_CLASS: Record<SlopSeverity, string> = {
  high: 'text-danger border-danger/50 bg-danger/10',
  medium: 'text-warning border-warning/50 bg-warning/10',
  low: 'text-muted border-border bg-text/8',
}

/** Colour means something: the band is the same one the score uses. */
export const verdictClass = (score: number) =>
  score >= 90 ? 'text-success' : score >= 70 ? 'text-warning' : 'text-danger'

/** Which categories the report has, derived when a pack omits them. */
export function categoriesOf(pack: SlopFixPack): SlopCategoryShare[] {
  if (pack.categories.length > 0) return pack.categories
  const map = new Map<SlopCategory, { tells: number; findings: number }>()
  for (const tell of pack.tells) {
    const entry = map.get(tell.category) ?? { tells: 0, findings: 0 }
    entry.tells += 1
    entry.findings += tell.count
    map.set(tell.category, entry)
  }
  const total = Math.max(1, pack.counts.findings)
  return [...map.entries()]
    .map(([category, entry]) => ({
      category,
      ...entry,
      share: entry.findings / total,
    }))
    .sort((a, b) => b.findings - a.findings)
}

/**
 * A report from disk, or a sentence that says what is wrong with it. The shape is checked because a pack from an
 * older `wefaber-slop` should say so, not render half a page.
 */
export function parsePack(value: unknown): SlopFixPack {
  if (!isRecord(value)) throw new Error('El archivo no es un objeto JSON.')
  const missing = ['score', 'verdict', 'tells', 'counts', 'task'].filter(
    (key) => !(key in value),
  )
  if (missing.length > 0)
    throw new Error(
      `No parece un slop-report.json: faltan ${missing.join(', ')}. Generá uno con "wefaber-slop . --report out".`,
    )
  if (typeof value.score !== 'number' || !Number.isFinite(value.score))
    throw new Error('El campo score no es un número.')
  if (!Array.isArray(value.tells))
    throw new Error('El campo tells no es una lista.')
  if (!isRecord(value.counts))
    throw new Error('El campo counts no es un objeto.')
  if (!isRecord(value.task) || !Array.isArray(value.task.tasks))
    throw new Error(
      'El campo task.tasks no es una lista: no hay tareas para mostrar.',
    )

  const tells = (value.tells as unknown[]).map((raw, index) => {
    if (!isRecord(raw) || typeof raw.rule !== 'string')
      throw new Error(`El tell #${index + 1} no tiene rule.`)
    if (typeof raw.count !== 'number')
      throw new Error(`El tell ${raw.rule} no tiene count.`)
    return {
      ...raw,
      count: raw.count,
      share: typeof raw.share === 'number' ? raw.share : 0,
      files: Array.isArray(raw.files) ? (raw.files as string[]) : [],
      evidence: Array.isArray(raw.evidence)
        ? (raw.evidence as SlopEvidence[])
        : [],
    } as SlopTell
  })

  const pack = value as unknown as SlopFixPack
  return {
    ...pack,
    categories: Array.isArray(pack.categories) ? pack.categories : [],
    tells,
    task: {
      goal: pack.task.goal ?? '',
      rules: Array.isArray(pack.task.rules) ? pack.task.rules : [],
      done: pack.task.done ?? '',
      tasks: pack.task.tasks,
    },
    dismissed: typeof pack.dismissed === 'number' ? pack.dismissed : 0,
    verified: pack.verified === true,
  }
}
