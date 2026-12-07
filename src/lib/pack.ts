/** The contract `wefaber-slop . --report out` writes, and the only thing this page reads. */

export type SlopSeverity = 'high' | 'medium' | 'low'
export type SlopCategory =
  | 'color'
  | 'type'
  | 'copy'
  | 'components'
  | 'layout'
  | 'motion'
  | 'composition'
  | 'imagery'
  | 'ornament'

export interface SlopContextLine {
  line: number
  text: string
}

/** A box in a design, normalized to the canvas (0..1): x and y from the top-left corner, w and h its size. */
export interface SlopRegion {
  x: number
  y: number
  w: number
  h: number
}

export interface SlopEvidence {
  file: string
  /** 0 for an image: a design has no lines, its finding is a `region`. */
  line: number
  excerpt: string
  context?: SlopContextLine[]
  /** Images only. `{ x: 0, y: 0, w: 1, h: 1 }` is the whole canvas. */
  region?: SlopRegion
}

/** One design in an image report. `thumbnail` is inline (`data:image/...`), so the report is self-contained. */
export interface SlopImage {
  file: string
  width: number
  height: number
  score: number
  tells: string[]
  thumbnail?: string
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
  /** `slop`: `score` is 0 (human-made) to 100 (all slop). A pack without it is from the old scale, where higher was better. */
  scale: 'slop'
  score: number
  verdict: string
  scanned: number
  verified: boolean
  dismissed: number
  counts: { tells: number; findings: number }
  categories: SlopCategoryShare[]
  tells: SlopTell[]
  task: { goal: string; rules: string[]; done: string; tasks: SlopFixTask[] }
  /** `image` when the report is about designs (PNG/JPG/WEBP) and `images` lists them. Absent means code. */
  subject?: 'code' | 'image'
  images?: SlopImage[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const inUnit = (value: unknown) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1

/** A region that is a box inside the canvas; anything else is dropped, the finding stays. */
function cleanRegion(value: unknown): SlopRegion | undefined {
  if (!isRecord(value)) return undefined
  const { x, y, w, h } = value
  if (!inUnit(x) || !inUnit(y) || !inUnit(w) || !inUnit(h)) return undefined
  if ((w as number) <= 0 || (h as number) <= 0) return undefined
  return { x: x as number, y: y as number, w: w as number, h: h as number }
}

function cleanEvidence(value: unknown): SlopEvidence[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord).map((raw) => {
    const item: Record<string, unknown> = { ...raw }
    delete item.region
    const region = cleanRegion(raw.region)
    return (region ? { ...item, region } : item) as unknown as SlopEvidence
  })
}

/**
 * One design of an image report. A malformed entry is dropped, never the whole report; a thumbnail that is not an
 * inline image (`data:image/...`) is dropped too, so the page never fetches a remote URL.
 */
function cleanImage(value: unknown): SlopImage | null {
  if (!isRecord(value)) return null
  if (typeof value.file !== 'string' || value.file === '') return null
  if (typeof value.score !== 'number' || !Number.isFinite(value.score))
    return null
  const size = (key: 'width' | 'height') =>
    typeof value[key] === 'number' && Number.isFinite(value[key])
      ? (value[key] as number)
      : 0
  const thumbnail =
    typeof value.thumbnail === 'string' &&
    value.thumbnail.startsWith('data:image/')
      ? value.thumbnail
      : undefined
  return {
    file: value.file,
    width: size('width'),
    height: size('height'),
    score: value.score,
    tells: Array.isArray(value.tells)
      ? value.tells.filter((tell): tell is string => typeof tell === 'string')
      : [],
    ...(thumbnail ? { thumbnail } : {}),
  }
}

export const pct = (share: number) =>
  `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`

export const SEVERITY_LABEL: Record<SlopSeverity, string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
}

export const SEVERITY_CLASS: Record<SlopSeverity, string> = {
  high: 'text-danger border-danger/50 bg-danger/10',
  medium: 'text-warning border-warning/50 bg-warning/10',
  low: 'text-muted border-border bg-text/8',
}

/** The outline of a region box on an image: the severity colour, never a fill. */
export const SEVERITY_BORDER: Record<SlopSeverity, string> = {
  high: 'border-danger',
  medium: 'border-warning',
  low: 'border-muted',
}

/** `file:line`, or only the file when the line is 0 (an image has no lines). */
export const locate = (file: string, line: number) =>
  line > 0 ? `${file}:${line}` : file

/** A region that covers the whole canvas says nothing about where the finding is: no box is drawn. */
export const isWholeCanvas = (region: SlopRegion) =>
  region.x <= 0 && region.y <= 0 && region.w >= 1 && region.h >= 1

/** `x 10% · y 20% · 30% × 40%`: the same reading in the page and in the brief. */
export const regionLabel = (region: SlopRegion) =>
  `x ${pct(region.x)} · y ${pct(region.y)} · ${pct(region.w)} × ${pct(region.h)}`

/** Tells with at least one finding on this design (by the files they list or their evidence). */
export const tellsOn = (pack: SlopFixPack, file: string) =>
  pack.tells.filter(
    (tell) =>
      tell.files.includes(file) ||
      tell.evidence.some((item) => item.file === file),
  )

/** Fix tasks for one design. */
export const tasksOn = (pack: SlopFixPack, file: string) =>
  pack.task.tasks.filter((task) => task.file === file)

/** Images worst first: the order the Imágenes tile shows them in. */
export const imagesByScore = (images: SlopImage[]) =>
  [...images].sort((a, b) => b.score - a.score)

/** The bands of the slop score, the same ones the kit uses: 0 is human-made, 100 is all slop. */
export const verdictOf = (score: number) =>
  score <= 10
    ? 'Mostly human'
    : score <= 30
      ? 'Light slop'
      : score <= 55
        ? 'Slop-heavy'
        : 'Generated by default'

/** Colour means something: the band is the same one the score uses, and lower is better. */
export const verdictClass = (score: number) =>
  score <= 10 ? 'text-success' : score <= 30 ? 'text-warning' : 'text-danger'

/** The slop score a build has to stay at or under (kit: `--max-slop 15`). */
export const TARGET_SLOP = 15

/**
 * A pack from before the scale flipped counted 100 minus the weight of the tells (higher was better). It is read as
 * the slop score so an old file, an old history entry or an old audit report still means the same thing. The one
 * place this page computes anything, and only to translate.
 */
export function normalizeScale(pack: SlopFixPack): SlopFixPack {
  if ((pack as { scale?: string }).scale === 'slop') return pack
  const score = Math.max(0, Math.min(100, Math.round(100 - pack.score)))
  return {
    ...pack,
    scale: 'slop',
    score,
    verdict: verdictOf(score),
    task: {
      ...pack.task,
      goal: `Lower the AI-slop score of ${pack.root} from ${score} to at most ${TARGET_SLOP} (0 is human-made, 100 is all slop) by fixing the ${pack.tells.length} tell(s) below.`,
      rules: pack.task.rules.map((rule) =>
        rule.replace('make the score go up', 'make the score go down'),
      ),
      done: `wefaber-slop ${pack.root} --max-slop ${TARGET_SLOP} passes, and every task below is either fixed or explained in the project's DESIGN.md.`,
    },
  }
}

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
      evidence: cleanEvidence(raw.evidence),
    } as SlopTell
  })

  const pack = value as unknown as SlopFixPack
  const subject =
    value.subject === 'image' || value.subject === 'code'
      ? value.subject
      : undefined
  const images = Array.isArray(value.images)
    ? value.images.map(cleanImage).filter((image) => image !== null)
    : undefined
  return normalizeScale({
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
    ...(subject ? { subject } : {}),
    ...(images ? { images } : {}),
  })
}
