/** What stands between the internet and the scanner: input checks, limits, a cache and messages that say nothing about the host. */

export class SafeError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const MAX_URL = 2048

/** `wefaber.net` is what a person types: the scheme is added here. Anything else odd is refused with a reason. */
export function parseTarget(raw: string): string {
  const value = raw.trim()
  if (!value) throw new SafeError('Falta la URL de la página.', 400)
  if (value.length > MAX_URL)
    throw new SafeError('La URL es demasiado larga.', 400)
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value)
    ? value
    : `https://${value}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    throw new SafeError('Eso no parece una URL.', 400)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    throw new SafeError('Sólo se leen páginas http y https.', 400)
  if (url.username || url.password)
    throw new SafeError('La URL no puede llevar usuario ni clave.', 400)
  return url.toString()
}

/** The error a person is shown. The real one stays in the server log; it can name hosts and addresses. */
export function publicError(error: unknown): SafeError {
  if (error instanceof SafeError) return error
  const message = error instanceof Error ? error.message : String(error)
  if (/private host|only http|credentials|could not resolve/i.test(message))
    return new SafeError('Sólo se leen páginas públicas de la web.', 400)
  const answered = /answered (\d{3})/.exec(message)
  if (answered) return new SafeError(`La página respondió ${answered[1]}.`, 502)
  if (/not a page|redirect/i.test(message))
    return new SafeError(
      'Esa dirección no es una página que se pueda leer.',
      502,
    )
  if (error instanceof Error && /Timeout|Abort/i.test(error.name))
    return new SafeError('La página tardó demasiado en responder.', 504)
  return new SafeError('No se pudo leer la página.', 502)
}

/** A JSON object from a request body, read up to `max` bytes. Anything else is refused with a reason. */
export async function readJson(
  request: Request,
  max: number,
): Promise<Record<string, unknown>> {
  if (Number(request.headers.get('content-length') ?? 0) > max)
    throw new SafeError('El envío es demasiado grande.', 413)
  let value: unknown
  try {
    const raw = await request.text()
    if (Buffer.byteLength(raw) > max)
      throw new SafeError('El envío es demasiado grande.', 413)
    value = JSON.parse(raw)
  } catch (error) {
    if (error instanceof SafeError) throw error
    throw new SafeError('El envío no es un JSON.', 400)
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new SafeError('El envío no es un objeto JSON.', 400)
  return value as Record<string, unknown>
}

/** At most `limit` requests per `windowMs` for one key. Memory is bounded: old keys are dropped. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>()
  private readonly limit: number
  private readonly windowMs: number
  private readonly maxKeys: number
  constructor(limit: number, windowMs: number, maxKeys = 5000) {
    this.limit = limit
    this.windowMs = windowMs
    this.maxKeys = maxKeys
  }

  /** `null` when allowed, otherwise the seconds to wait. */
  check(key: string, now = Date.now()): number | null {
    const recent = (this.hits.get(key) ?? []).filter(
      (time) => now - time < this.windowMs,
    )
    if (recent.length >= this.limit)
      return Math.max(1, Math.ceil((recent[0]! + this.windowMs - now) / 1000))
    recent.push(now)
    this.hits.set(key, recent)
    if (this.hits.size > this.maxKeys) {
      for (const [other, times] of this.hits)
        if (times.every((time) => now - time >= this.windowMs))
          this.hits.delete(other)
      if (this.hits.size > this.maxKeys) this.hits.clear()
    }
    return null
  }
}

/** A report per URL for a few minutes: asking twice does not read the site twice. */
export class TtlCache<T> {
  private readonly entries = new Map<string, { at: number; value: T }>()
  private readonly ttlMs: number
  private readonly max: number
  constructor(ttlMs: number, max = 200) {
    this.ttlMs = ttlMs
    this.max = max
  }

  get(key: string, now = Date.now()): { value: T; age: number } | null {
    const found = this.entries.get(key)
    if (!found) return null
    if (now - found.at >= this.ttlMs) {
      this.entries.delete(key)
      return null
    }
    return { value: found.value, age: now - found.at }
  }

  set(key: string, value: T, now = Date.now()): void {
    this.entries.delete(key)
    this.entries.set(key, { at: now, value })
    if (this.entries.size > this.max)
      this.entries.delete(this.entries.keys().next().value as string)
  }
}

/** Bounded concurrency: a scan reads a page and its stylesheets, so only a few at a time. */
export class Gate {
  private running = 0
  private readonly max: number
  constructor(max: number) {
    this.max = max
  }
  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.running >= this.max)
      throw new SafeError(
        'Hay muchos análisis en curso. Probá en un momento.',
        503,
      )
    this.running += 1
    try {
      return await task()
    } finally {
      this.running -= 1
    }
  }
}

/** Behind nginx the client is the `X-Real-IP` it sets (never `X-Forwarded-For`, which the client writes). */
export const clientKey = (headers: Headers): string =>
  headers.get('x-real-ip')?.trim() || 'direct'
