/**
 * What the page takes in: one report (`.json`), one text (`.md`, `.txt`) or a set of designs (PNG, JPG, WEBP). Shared
 * with `server.ts`.
 */

export const MAX_IMAGES = 30
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024

/** About ten thousand words: a long guide fits, a book does not. */
export const MAX_TEXT_CHARS = 60_000
/** Under this the score says nothing. */
export const MIN_TEXT_WORDS = 20

const TEXT = /\.(md|mdx|markdown|txt)$/i
const IMAGE = /\.(png|jpe?g|webp)$/i
const REPORT = /\.json$/i

export const isImageName = (name: string) => IMAGE.test(name)

const mb = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`

/** What is wrong with a text before it is sent, in one sentence, or `null`. The server asks the same question. */
export function textIssue(text: string): string | null {
  const words = text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
  if (words === 0) return 'Pegá un texto o abrí un .md o .txt.'
  if (words < MIN_TEXT_WORDS)
    return `El texto tiene ${words} palabra(s): hacen falta al menos ${MIN_TEXT_WORDS} para que el score diga algo.`
  if (text.length > MAX_TEXT_CHARS)
    return `Son ${text.length.toLocaleString('es-UY')} caracteres: el máximo es ${MAX_TEXT_CHARS.toLocaleString('es-UY')}. Partilo en partes.`
  return null
}

/** The name a pasted text gets in the history: the start of its first line. */
export function textName(text: string): string {
  const first =
    text
      .split('\n')
      .map((line) => line.replace(/^[#>*\-\s]+/, '').trim())
      .find((line) => line !== '') ?? 'Texto'
  return first.length > 48 ? `${first.slice(0, 47).trimEnd()}…` : first
}

export type UploadPlan<T> =
  | { kind: 'report'; file: T }
  | { kind: 'text'; file: T }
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
  if (files.length === 1 && first && TEXT.test(first.name))
    return first.size > MAX_TEXT_CHARS * 4
      ? {
          kind: 'error',
          message: `${first.name} es demasiado largo: el máximo es ${MAX_TEXT_CHARS.toLocaleString('es-UY')} caracteres.`,
        }
      : { kind: 'text', file: first }
  if (!files.every((file) => isImageName(file.name)))
    return {
      kind: 'error',
      message: `Elegí un slop-report.json, un texto .md o .txt, o hasta ${MAX_IMAGES} imágenes PNG, JPG o WEBP.`,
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
