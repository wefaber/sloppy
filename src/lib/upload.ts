/** What the page takes in: one report (`.json`) or a set of designs (PNG, JPG, WEBP). Shared with `server.ts`. */

export const MAX_IMAGES = 30
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024

const IMAGE = /\.(png|jpe?g|webp)$/i
const REPORT = /\.json$/i

export const isImageName = (name: string) => IMAGE.test(name)

const mb = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`

export type UploadPlan<T> =
  | { kind: 'report'; file: T }
  | { kind: 'images'; files: T[] }
  | { kind: 'error'; message: string }

/** Decides what a drop or a choice means, and says what is wrong with it in one sentence. */
export function planUpload<T extends { name: string; size: number }>(
  files: T[],
): UploadPlan<T> {
  if (files.length === 0)
    return { kind: 'error', message: 'No llegó ningún archivo.' }
  const [first] = files
  if (files.length === 1 && first && REPORT.test(first.name))
    return { kind: 'report', file: first }
  if (!files.every((file) => isImageName(file.name)))
    return {
      kind: 'error',
      message: `Elegí un slop-report.json o hasta ${MAX_IMAGES} imágenes PNG, JPG o WEBP.`,
    }
  if (files.length > MAX_IMAGES)
    return {
      kind: 'error',
      message: `Son ${files.length} imágenes: el máximo por análisis es ${MAX_IMAGES}. Partilas en tandas.`,
    }
  const big = files.find((file) => file.size > MAX_IMAGE_BYTES)
  if (big)
    return {
      kind: 'error',
      message: `${big.name} pesa ${mb(big.size)}: el máximo es ${mb(MAX_IMAGE_BYTES)} por imagen.`,
    }
  return { kind: 'images', files }
}
