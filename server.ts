#!/usr/bin/env bun
// El motor del reporte: lee una URL, un build, un texto o un conjunto de diseños con @wefaber/slop y devuelve el pack que la
// página muestra. Dev: Vite proxya /api acá (vite.config.ts). Producción: sirve dist/ y la API desde el mismo proceso.
import { existsSync, readdirSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  MAX_TEXT_CHARS,
  planUpload,
  textIssue,
} from './src/lib/upload.ts'
import {
  Gate,
  RateLimiter,
  SafeError,
  TtlCache,
  clientKey,
  parseTarget,
  publicError,
  readJson,
} from './src/server/guard.ts'

const PORT = Number(process.env.PORT ?? 8787)
// En producción el proceso escucha en un socket unix (SOCKET=/run/wefaber/sloppy-<slot>.sock) y nginx es lo único
// que lo alcanza; sin SOCKET escucha en loopback (desarrollo).
const SOCKET = process.env.SOCKET

const ANALYZE_TIMEOUT = 45_000
const limiter = new RateLimiter(12, 60_000)
const cache = new TtlCache<unknown>(5 * 60_000)
const gate = new Gate(4)
// Un re-chequeo salta la caché, pero no más de uno cada 30 s por página.
const FRESH_AFTER = 30_000
// Subir diseños es local por defecto: en producción (SOCKET) sólo con IMAGES=1, y nginx además tiene que abrir
// /api/image (hoy no lo hace). Analizar imágenes es caro (sharp, memoria): no se abre al público sin decidirlo.
const IMAGES = process.env.IMAGES === '1' || SOCKET === undefined
const imageLimiter = new RateLimiter(4, 60_000)
const imageGate = new Gate(1)
// Un texto se analiza en el momento, sin red ni disco: el tope de tamaño es lo que acota el trabajo.
const textLimiter = new RateLimiter(12, 60_000)
/** The text as JSON: up to four bytes per character, plus the name and the quotes. nginx has the same limit. */
const MAX_TEXT_BODY = MAX_TEXT_CHARS * 4 + 16 * 1024
const SLOP_DIR =
  process.env.SLOP_DIR ??
  'E:/Proyectos/WeFaber/herramientas/kit/packages/slop/src/index.ts'
/** Where the brands live: one folder per brand, each with a `tokens.json`. */
const designSystemsDir = () =>
  process.env.DESIGN_SYSTEMS_DIR ?? 'C:/Users/Father/Pictures/DesignSystems'
/** Every upload may be this big in total (MAX_IMAGES files of MAX_IMAGE_BYTES), plus the form around them. */
const MAX_BODY_BYTES = MAX_IMAGES * MAX_IMAGE_BYTES + 8 * 1024 * 1024

interface SlopModule {
  scanSite(options: { url: string; verifier?: unknown }): Promise<unknown>
  /** Image mode (kit v0.5.0). Optional so an older kit answers 501 instead of crashing. */
  checkImages?: (options: { root: string; brand?: string }) => Promise<unknown>
  /** Text mode (kit v0.7.0). Optional for the same reason. */
  checkText?: (options: {
    texts: { file: string; text: string }[]
    fixed?: boolean
  }) => Promise<unknown>
  fixPack(report: unknown): unknown
  localDecisionVerifier(options: { baseUrl?: string }): unknown
}

let loaded: Promise<SlopModule> | null = null

/** El paquete viaja como fuente: se importa del checkout del kit, o de node_modules si ya está instalado. */
function load(): Promise<SlopModule> {
  loaded ??= (async () => {
    if (process.env.SLOP_DIR === undefined) {
      try {
        // por nombre en una variable: el paquete llega por `bun add` en el deploy, no es una dependencia del typecheck
        const name = '@wefaber/slop'
        return (await import(name)) as SlopModule
      } catch {
        // sigue con el checkout
      }
    }
    if (!existsSync(SLOP_DIR))
      throw new Error(
        `No encuentro @wefaber/slop en ${SLOP_DIR}. Instalalo (bun add @wefaber/slop) o apuntá SLOP_DIR al checkout del kit.`,
      )
    return (await import(
      `file://${SLOP_DIR.replace(/\\\\/g, '/')}`
    )) as SlopModule
  })()
  return loaded
}

const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
}

const json = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...HEADERS,
      ...extra,
    },
  })

async function analyze(target: string) {
  const slop = await load()
  const verifier =
    process.env.SLOP_VERIFY === '0'
      ? undefined
      : (() => {
          try {
            return slop.localDecisionVerifier({})
          } catch {
            return undefined
          }
        })()
  const report = await Promise.race([
    slop.scanSite({ url: target, verifier }),
    new Promise<never>((_, reject) =>
      setTimeout(
        () =>
          reject(
            Object.assign(new Error('timed out'), { name: 'TimeoutError' }),
          ),
        ANALYZE_TIMEOUT,
      ),
    ),
  ])
  return slop.fixPack(report)
}

/** Brand names: the folders under DESIGN_SYSTEMS_DIR that hold a `tokens.json`. Missing folder means none. */
function brandNames(): string[] {
  const dir = designSystemsDir()
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          !entry.name.startsWith('.') &&
          existsSync(join(dir, entry.name, 'tokens.json')),
      )
      .map((entry) => entry.name)
      .sort()
  } catch {
    return []
  }
}

/** A brand is a NAME, never a path: separators and `..` are refused before anything is joined. */
function brandDir(name: string): string | null {
  if (name === '' || name.startsWith('.')) return null
  if (/[\\/\0]/.test(name) || name.includes('..')) return null
  const path = join(designSystemsDir(), name)
  return existsSync(join(path, 'tokens.json')) ? path : null
}

/** Designs in, one pack out. The files live in a temp dir for the length of the check and are deleted after. */
async function analyzeImages(request: Request): Promise<Response> {
  const slop = await load()
  if (typeof slop.checkImages !== 'function')
    return json(
      {
        error:
          'El kit no tiene el modo imagen: hace falta @wefaber/slop v0.5.0.',
      },
      501,
    )

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'El envío no es un formulario multipart.' }, 400)
  }
  const files = form
    .getAll('files')
    .filter((value): value is File => value instanceof File)
  const plan = planUpload(files)
  if (plan.kind !== 'images')
    return json(
      {
        error:
          plan.kind === 'error'
            ? plan.message
            : `Mandá imágenes PNG, JPG o WEBP (hasta ${MAX_IMAGES}, ${MAX_IMAGE_BYTES / (1024 * 1024)} MB cada una).`,
      },
      400,
    )

  const brandField = form.get('brand')
  const brand =
    typeof brandField === 'string' && brandField.trim() !== ''
      ? brandDir(brandField.trim())
      : null
  if (typeof brandField === 'string' && brandField.trim() !== '' && !brand)
    return json(
      {
        error:
          'La marca no existe o no tiene tokens.json en DESIGN_SYSTEMS_DIR.',
      },
      400,
    )

  const root = await mkdtemp(join(tmpdir(), 'slop-image-'))
  try {
    for (const [index, file] of plan.files.entries()) {
      // the stored name keeps only safe characters and its extension: nothing from the client becomes a path
      const safe = `${String(index + 1).padStart(2, '0')}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')}`
      await Bun.write(join(root, safe), file)
    }
    const report = await slop.checkImages({
      root,
      ...(brand ? { brand } : {}),
    })
    return json(slop.fixPack(report))
  } catch (error) {
    // el detalle (rutas temporales, sharp) queda en el log, no en la respuesta
    console.error(
      `slop image: ${error instanceof Error ? error.message : String(error)}`,
    )
    return json({ error: 'No se pudieron analizar los diseños.' }, 502)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

/** One text in, one pack out. It is never written to disk nor to the log. */
async function analyzeText(request: Request): Promise<Response> {
  const slop = await load()
  if (typeof slop.checkText !== 'function')
    return json(
      {
        error:
          'El kit no tiene el modo texto: hace falta @wefaber/slop v0.7.0.',
      },
      501,
    )
  const body = await readJson(request, MAX_TEXT_BODY)
  const text = typeof body.text === 'string' ? body.text : ''
  const issue = textIssue(text)
  if (issue) throw new SafeError(issue, 400)
  const name =
    typeof body.name === 'string' && body.name.trim() !== ''
      ? body.name.trim().slice(0, 120)
      : 'texto'
  const report = await slop.checkText({
    texts: [{ file: name, text }],
    fixed: true,
  })
  return json(slop.fixPack(report))
}

const listen = SOCKET ? { unix: SOCKET } : { port: PORT, hostname: '127.0.0.1' }

Bun.serve({
  ...listen,
  // Sin el modo imagen el cuerpo más grande es un texto; con él, una tanda de diseños.
  maxRequestBodySize: IMAGES ? MAX_BODY_BYTES : MAX_TEXT_BODY,
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/analyze') {
      if (request.method !== 'GET')
        return json({ error: 'Método no permitido.' }, 405, { allow: 'GET' })
      const wait = limiter.check(clientKey(request.headers))
      if (wait !== null)
        return json(
          { error: 'Demasiados pedidos. Probá en un momento.' },
          429,
          {
            'retry-after': String(wait),
          },
        )
      try {
        const target = parseTarget(url.searchParams.get('url') ?? '')
        const cached = cache.get(target)
        const fresh = url.searchParams.get('fresh') === '1'
        if (cached && !(fresh && cached.age >= FRESH_AFTER))
          return json(cached.value)
        const pack = await gate.run(() => analyze(target))
        cache.set(target, pack)
        return json(pack)
      } catch (error) {
        const shown = publicError(error)
        // el detalle queda acá: puede nombrar hosts o direcciones, y no sale en la respuesta
        if (!(error instanceof SafeError))
          console.error(
            `slop: ${error instanceof Error ? error.message : String(error)}`,
          )
        return json({ error: shown.message }, shown.status)
      }
    }
    if (url.pathname === '/api/text') {
      if (request.method !== 'POST')
        return json({ error: 'Para analizar un texto se usa POST.' }, 405, {
          allow: 'POST',
        })
      const wait = textLimiter.check(clientKey(request.headers))
      if (wait !== null)
        return json(
          { error: 'Demasiados pedidos. Probá en un momento.' },
          429,
          { 'retry-after': String(wait) },
        )
      try {
        return await gate.run(() => analyzeText(request))
      } catch (error) {
        if (error instanceof SafeError)
          return json({ error: error.message }, error.status)
        // sólo el tipo del error: el mensaje podría llevar un pedazo del texto
        console.error(
          `slop text: ${error instanceof Error ? error.name : 'error'}`,
        )
        return json({ error: 'No se pudo analizar el texto.' }, 502)
      }
    }
    if (IMAGES && url.pathname === '/api/image') {
      if (request.method !== 'POST')
        return json({ error: 'Para analizar diseños se usa POST.' }, 405, {
          allow: 'POST',
        })
      const wait = imageLimiter.check(clientKey(request.headers))
      if (wait !== null)
        return json(
          { error: 'Demasiados pedidos. Probá en un momento.' },
          429,
          { 'retry-after': String(wait) },
        )
      try {
        return await imageGate.run(() => analyzeImages(request))
      } catch (error) {
        if (error instanceof SafeError)
          return json({ error: error.message }, error.status)
        console.error(
          `slop image: ${error instanceof Error ? error.message : String(error)}`,
        )
        return json({ error: 'No se pudieron analizar los diseños.' }, 502)
      }
    }
    if (IMAGES && url.pathname === '/api/brands')
      return json({ brands: brandNames() })
    if (url.pathname === '/api/health') return json({ ok: true })
    // Otra ruta de /api (o el modo imagen apagado) es 404, nunca el index con 200.
    if (url.pathname.startsWith('/api/'))
      return json({ error: 'No existe.' }, 404)

    const dist = join(import.meta.dir, 'dist')
    if (!existsSync(dist))
      return new Response(
        'En desarrollo la página la sirve Vite (bun dev); este proceso sólo atiende /api.',
        { status: 404, headers: HEADERS },
      )
    const root = resolve(dist)
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    const wanted = resolve(join(root, decodeURIComponent(path)))
    const inside = wanted === root || wanted.startsWith(root + sep)
    const file = Bun.file(inside ? wanted : join(root, 'index.html'))
    return new Response(
      (await file.exists()) ? file : Bun.file(join(root, 'index.html')),
      {
        headers: HEADERS,
      },
    )
  },
})

console.error(
  SOCKET
    ? `sloppy: escuchando en ${SOCKET}`
    : `sloppy: API en http://127.0.0.1:${PORT}`,
)
