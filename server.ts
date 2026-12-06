#!/usr/bin/env bun
// El motor del reporte: lee una URL o un build con @wefaber/slop y devuelve el pack que la página muestra.
// Dev: Vite proxya /api acá (vite.config.ts). Producción: sirve dist/ y la API desde el mismo proceso.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const PORT = Number(process.env.PORT ?? 8787)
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
        return (await import('@wefaber/slop')) as SlopModule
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

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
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
  const report = await slop.scanSite({ url: target, verifier })
  return slop.fixPack(report)
}

const dist = join(import.meta.dir, 'dist')

Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/analyze') {
      const raw = url.searchParams.get('url')?.trim() ?? ''
      // `wefaber.net` es lo que escribe una persona: el esquema lo ponemos acá.
      const target =
        raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw) ? `https://${raw}` : raw
      if (!target) return json({ error: 'Falta la URL de la página.' }, 400)
      try {
        return json(await analyze(target))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const status = /private host|only http/.test(message) ? 400 : 502
        return json({ error: message }, status)
      }
    }
    if (url.pathname === '/api/health') return json({ ok: true })

    if (!existsSync(dist))
      return new Response(
        'En desarrollo la página la sirve Vite (bun dev); este proceso sólo atiende /api.',
        { status: 404 },
      )
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    const file = Bun.file(join(dist, path))
    if (await file.exists()) return new Response(file)
    return new Response(Bun.file(join(dist, 'index.html')))
  },
})

console.error(`slop-report: API en http://127.0.0.1:${PORT}`)
