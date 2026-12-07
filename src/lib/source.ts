/** Where the report comes from: a URL someone pasted, a path, or the `?report=` of the page. */

const SCHEME = /^[a-z][a-z0-9+.-]*:/i
const HOST = /^[\w-]+(\.[\w-]+)+(\:\d+)?([/?#]|$)/

/**
 * What a person typed, as something the browser can fetch. Rejects everything that is not http/https: a `file:` or
 * `javascript:` URL in a report link is a mistake, and the file itself is dragged onto the page instead.
 */
export function resolveReportUrl(input: string, origin: string): string {
  const value = input.trim()
  if (!value) throw new Error('Pegá la URL del reporte o arrastrá el archivo.')
  if (SCHEME.test(value)) {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:')
      throw new Error(
        `Sólo http y https. Un archivo local se arrastra a la página, no se abre por URL (${url.protocol}).`,
      )
    return url.toString()
  }
  if (
    value.startsWith('/') ||
    value.startsWith('./') ||
    value.startsWith('../')
  )
    return new URL(value, origin).toString()
  if (HOST.test(value)) return new URL(`https://${value}`).toString()
  throw new Error(
    'No parece una URL: empezá con https:// o con /ruta/slop-report.json.',
  )
}

export const urlFromSearch = (search: string): string =>
  new URLSearchParams(search).get('report')?.trim() ?? ''

export const searchFor = (url: string): string =>
  url ? `?report=${encodeURIComponent(url)}` : ''

/** A pack is read as it is; anything else is a page that has to be analyzed first. */
export const isPackUrl = (value: string): boolean =>
  /\.json(?:[?#].*)?$/i.test(value.trim())
