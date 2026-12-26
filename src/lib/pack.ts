import type {
  SlopCategory,
  SlopCategoryShare,
  SlopCorrection,
  SlopEvidence,
  SlopFixPack,
  SlopImage,
  SlopRegion,
  SlopFixTask,
  SlopTell,
  SlopText,
  SlopTextMetrics,
} from '@/lib/pack-types'

/** Reads the report contract: cleans what is unsafe, explains what is missing, and translates the old scale. */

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

/** A replacement with its four fields, or nothing: half a correction would put a wrong text on screen. */
function cleanCorrection(value: unknown): SlopCorrection | undefined {
  if (!isRecord(value)) return undefined
  const { start, end, before, after } = value
  if (typeof start !== 'number' || typeof end !== 'number') return undefined
  if (typeof before !== 'string' || typeof after !== 'string') return undefined
  return { start, end, before, after }
}

/** A weight is a percentage of the score; anything else is dropped, the finding stays. */
const cleanWeight = (value: unknown): number | undefined =>
  typeof value === 'number' && value >= 0 && value <= 100 ? value : undefined

/** The two optional fields of a finding, checked: `raw` with only the valid ones. */
function withDetail(raw: Record<string, unknown>): Record<string, unknown> {
  const item: Record<string, unknown> = { ...raw }
  delete item.weight
  delete item.correction
  const weight = cleanWeight(raw.weight)
  const correction = cleanCorrection(raw.correction)
  return {
    ...item,
    ...(weight === undefined ? {} : { weight }),
    ...(correction ? { correction } : {}),
  }
}

function cleanEvidence(value: unknown): SlopEvidence[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord).map((raw) => {
    const item = withDetail(raw)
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

const METRICS = ['words', 'sentences', 'sentenceWords', 'rhythm'] as const

function cleanMetrics(value: unknown): SlopTextMetrics | undefined {
  if (!isRecord(value)) return undefined
  if (!METRICS.every((key) => Number.isFinite(value[key]))) return undefined
  const [words, sentences, sentenceWords, rhythm] = METRICS.map(
    (key) => value[key] as number,
  ) as [number, number, number, number]
  return {
    words,
    sentences,
    sentenceWords,
    rhythm,
    ...(inUnit(value.repeated) ? { repeated: value.repeated as number } : {}),
  }
}

/** One text of a text report. A malformed entry is dropped, never the whole report. */
function cleanText(value: unknown): SlopText | null {
  if (!isRecord(value)) return null
  if (typeof value.file !== 'string' || value.file === '') return null
  if (typeof value.score !== 'number' || !Number.isFinite(value.score))
    return null
  const metrics = cleanMetrics(value.metrics)
  return {
    file: value.file,
    score: value.score,
    tells: Array.isArray(value.tells)
      ? value.tells.filter((tell): tell is string => typeof tell === 'string')
      : [],
    ...(metrics ? { metrics } : {}),
    ...(typeof value.fixed === 'string' ? { fixed: value.fixed } : {}),
  }
}

/** A weight as the kit writes it: 0..100 with one decimal, with the decimal comma of the page. */
export const weightLabel = (weight: number) =>
  `${weight.toLocaleString('es-UY', { maximumFractionDigits: 1 })}%`

export const pct = (share: number) =>
  `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`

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
      ...withDetail(raw),
      count: raw.count,
      share: typeof raw.share === 'number' ? raw.share : 0,
      files: Array.isArray(raw.files) ? (raw.files as string[]) : [],
      evidence: cleanEvidence(raw.evidence),
    } as SlopTell
  })

  const pack = value as unknown as SlopFixPack
  const subject =
    value.subject === 'image' ||
    value.subject === 'code' ||
    value.subject === 'text'
      ? value.subject
      : undefined
  const images = Array.isArray(value.images)
    ? value.images.map(cleanImage).filter((image) => image !== null)
    : undefined
  const texts = Array.isArray(value.texts)
    ? value.texts.map(cleanText).filter((text) => text !== null)
    : undefined
  return normalizeScale({
    ...pack,
    categories: Array.isArray(pack.categories) ? pack.categories : [],
    tells,
    task: {
      goal: pack.task.goal ?? '',
      rules: Array.isArray(pack.task.rules) ? pack.task.rules : [],
      done: pack.task.done ?? '',
      tasks: (pack.task.tasks as unknown[])
        .filter(isRecord)
        .map((task) => withDetail(task) as unknown as SlopFixTask),
    },
    dismissed: typeof pack.dismissed === 'number' ? pack.dismissed : 0,
    verified: pack.verified === true,
    ...(subject ? { subject } : {}),
    ...(images ? { images } : {}),
    ...(texts ? { texts } : {}),
    limits: typeof value.limits === 'string' ? value.limits : undefined,
  })
}
