#!/usr/bin/env bun
// El motor del reporte: lee una URL o un build con @wefaber/slop y devuelve el pack que la página muestra.
// Dev: Vite proxya /api acá (vite.config.ts). Producción: sirve dist/ y la API desde el mismo proceso.
import { existsSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import {
  Gate,
  RateLimiter,
  SafeError,
  TtlCache,
  clientKey,
  parseTarget,
  publicError,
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
const SLOP_DIR =
  process.env.SLOP_DIR ??
  'E:/Proyectos/WeFaber/herramientas/kit/packages/slop/src/index.ts'

interface SlopModule {
  scanSite(options: { url: string; verifier?: unknown }): Promise<unknown>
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

const dist = join(import.meta.dir, 'dist')

const listen = SOCKET ? { unix: SOCKET } : { port: PORT, hostname: '127.0.0.1' }

Bun.serve({
  ...listen,
  maxRequestBodySize: 1024,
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
    if (url.pathname === '/api/health') return json({ ok: true })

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
