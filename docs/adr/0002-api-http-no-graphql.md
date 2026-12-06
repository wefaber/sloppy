# ADR 0002 — `/api/analyze` es HTTP plano, no GraphQL

- **Estado:** propuesta (pendiente de OK de Faku)
- **Fecha:** 2026-12-06

## Contexto

La casa expone las APIs de producto por GraphQL (Yoga + Pothos); HTTP plano solo para health/ready, webhooks, SSE y
uploads. sloppy tiene una sola operación: dada una URL, devolver un `SlopFixPack`. Se pide por GET, sin cuerpo,
sin sesión, sin escritura.

## Decisión

Dejar `GET /api/analyze?url=` y `GET /api/health` como HTTP plano, detrás de nginx, por un socket unix.

- Es una lectura idempotente y cacheable por URL; GET permite el caché del server y los límites por ruta en nginx.
- No hay esquema que evolucionar: el contrato es `SlopFixPack` (`src/lib/pack.ts`, versionado con `scale`).
- GraphQL sumaría Yoga + Pothos + un esquema para una sola query, y no habría otro cliente que lo justifique.

## Consecuencias

- Es una excepción a la regla de la casa; si aparece una segunda operación (historial en server, cuentas, colas),
  se migra a GraphQL en ese momento y esta ADR se reemplaza.
- El contrato lo cubre `src/server/guard.test.ts` y los tests del kit, no un esquema generado.
