import { isPackUrl } from '@/lib/source'
import { textIssue } from '@/lib/upload'

/** Everything the page asks of the network or of a dropped file lives here, away from the components. */

const LOAD_TIMEOUT = 15_000
const ANALYZE_TIMEOUT = 60_000
const TEXT_TIMEOUT = 30_000
const UPLOAD_TIMEOUT = 180_000

const readError = (error: unknown) =>
  error instanceof TypeError
    ? 'No se pudo leer: revisá la URL, que el archivo exista y que el servidor permita CORS.'
    : error instanceof Error
      ? error.message
      : 'No se pudo leer el archivo.'

const uploadError = (error: unknown) =>
  error instanceof TypeError
    ? 'No se pudo subir: el servidor no responde. Revisá que esté corriendo (bun api).'
    : error instanceof Error
      ? error.message
      : 'No se pudo analizar las imágenes.'

export const textError = (error: unknown) =>
  error instanceof TypeError
    ? 'No se pudo enviar el texto: el servidor no responde.'
    : error instanceof Error
      ? error.message
      : 'No se pudo analizar el texto.'

export const reportError = (error: unknown) => readError(error)
export const imageError = (error: unknown) => uploadError(error)

const serverError = async (response: Response) => {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? `El análisis falló (${response.status}).`
  } catch {
    return `El análisis falló (${response.status}).`
  }
}

/** A pack URL is read as it is; any other URL is a page the server has to analyze first. */
export async function requestPack(url: string, fresh: boolean) {
  const packUrl = isPackUrl(url)
  const response = packUrl
    ? await fetch(url, {
        signal: AbortSignal.timeout(LOAD_TIMEOUT),
        cache: 'no-store',
      })
    : await fetch(
        `/api/analyze?url=${encodeURIComponent(url)}${fresh ? '&fresh=1' : ''}`,
        { signal: AbortSignal.timeout(ANALYZE_TIMEOUT) },
      )
  if (!response.ok)
    throw new Error(
      packUrl
        ? `El servidor respondió ${response.status}.`
        : await serverError(response),
    )
  return response.json() as Promise<unknown>
}

export async function readReportFile(file: File): Promise<unknown> {
  return JSON.parse(await file.text())
}

/** Designs go to the server, which runs the kit over them. */
export async function requestImagePack(files: File[], brand: string) {
  const form = new FormData()
  for (const file of files) form.append('files', file, file.name)
  if (brand) form.append('brand', brand)
  const response = await fetch('/api/image', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
  })
  if (!response.ok) throw new Error(await serverError(response))
  return response.json() as Promise<unknown>
}

/** A `.md` or `.txt` as text, with the problem said before anything is sent. */
export async function readTextFile(file: File): Promise<string> {
  const text = await file.text()
  const issue = textIssue(text)
  if (issue) throw new Error(issue)
  return text
}

/** A text goes to the server, which runs the kit over it and keeps nothing. */
export async function requestTextPack(name: string, text: string) {
  const response = await fetch('/api/text', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, text }),
    signal: AbortSignal.timeout(TEXT_TIMEOUT),
  })
  if (!response.ok) throw new Error(await serverError(response))
  return response.json() as Promise<unknown>
}

/** The optional brand list; without it the selector stays hidden and designs still analyze without a brand. */
export async function requestBrands(): Promise<string[]> {
  try {
    const response = await fetch('/api/brands', { cache: 'no-store' })
    if (!response.ok) return []
    const body = (await response.json()) as { brands?: unknown }
    return Array.isArray(body.brands)
      ? body.brands.filter((name): name is string => typeof name === 'string')
      : []
  } catch {
    return []
  }
}
