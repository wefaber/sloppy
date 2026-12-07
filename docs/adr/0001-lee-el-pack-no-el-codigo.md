# ADR 0001 — el análisis vive en `@wefaber/slop`; esta app lo lee

- **Estado:** aceptada
- **Fecha:** 2026-12-05

## Contexto

El score de AI slop se calcula en el kit (`@wefaber/slop`: reglas estáticas, modelo local que descarta falsos
positivos, fix pack). Se necesita una página para mirarlo: el score, los porcentajes por categoría, la línea exacta
que dispara cada tell y el JSON que un agente usa para arreglarlo.

Escribir esa página como HTML generado dentro del paquete la dejaba fuera del estándar de la casa (tokens,
componentes, estados, accesibilidad) y la hacía imposible de iterar como producto.

## Decisión

- **Separación en dos**: el paquete escribe `slop-report.json` (`wefaber-slop . --report out`); este proyecto lo
  lee y lo muestra. No reimplementa reglas ni scoring.
- **React 19 + Vite + Tailwind v4** sobre `@wefaber/tokens` (tema `forest`) y `@wefaber/ui`, generado con `project`.
- **El contrato es `SlopFixPack`** (`src/lib/pack.ts` acá, `packages/slop/src/report-json.ts` en el kit). El parser
  valida y dice qué falta: un reporte de otra versión no renderiza media página.
- **Una pantalla, cuatro tiles** y sólo dos acciones primarias (abrir JSON, ver ejemplo).

## Consecuencias

- Cambiar el contrato es un cambio en dos repos con tests en los dos.
- La página no puede mentir sobre el score: no calcula nada. Única excepción: un pack sin `scale: "slop"` (de antes de
  que el kit invirtiera la escala, 0 = humano, 100 = todo slop) se lee como `100 − score`, para que no cambie de sentido.
- Un día puede leer el reporte de una URL (CI publicando `slop-report.json`) sin tocar el análisis.
