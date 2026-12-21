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
