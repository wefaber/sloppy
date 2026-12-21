import { pct } from '@/lib/pack'
import type { SlopFixPack, SlopImage, SlopRegion } from '@/lib/pack-types'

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

/** Images worst first: the order the Designs section shows them in. */
export const imagesByScore = (images: SlopImage[]) =>
  [...images].sort((a, b) => b.score - a.score)
