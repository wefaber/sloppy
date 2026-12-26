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
  // Text reports.
  | 'phrasing'
  | 'claims'
  | 'structure'
  | 'punctuation'
  | 'repetition'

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

/** A replacement ready to apply to a text: `before` out, `after` in; an empty `after` deletes. */
export interface SlopCorrection {
  start: number
  end: number
  before: string
  after: string
}

export interface SlopEvidence {
  file: string
  /** 0 for an image: a design has no lines, its finding is a `region`. */
  line: number
  excerpt: string
  context?: SlopContextLine[]
  /** Images only. `{ x: 0, y: 0, w: 1, h: 1 }` is the whole canvas. */
  region?: SlopRegion
  /** Share of the score, 0..100 (kit v0.7.0). */
  weight?: number
  /** Texts only, and only when the kit can write it without inventing a fact. */
  correction?: SlopCorrection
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

export interface SlopTextMetrics {
  words: number
  sentences: number
  sentenceWords: number
  rhythm: number
  repeated?: number
}

/** One text in a text report. `fixed` is the text with its corrections applied, written by the kit. */
export interface SlopText {
  file: string
  score: number
  tells: string[]
  metrics?: SlopTextMetrics
  fixed?: string
}

export interface SlopTell {
  rule: string
  category: SlopCategory
  severity: SlopSeverity
  message: string
  fix: string
  count: number
  share: number
  /** Its share of the score, 0..100 (kit v0.7.0). Absent in an older report. */
  weight?: number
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
  /** Share of the score, 0..100: every task of a report adds up to 100 (kit v0.7.0). */
  weight?: number
  correction?: SlopCorrection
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
  /** `image` for designs (`images` lists them), `text` for prose (`texts` lists them). Absent means code. */
  subject?: 'code' | 'image' | 'text'
  images?: SlopImage[]
  texts?: SlopText[]
  /** Texts only: what the score does not say. */
  limits?: string
}
