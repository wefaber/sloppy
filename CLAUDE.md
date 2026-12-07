# slop-report — agent instructions

Vista del reporte de AI slop que escribe `@wefaber/slop` (kit). React 19 + Vite + Tailwind v4 sobre
`@wefaber/tokens` y `@wefaber/ui`; no calcula el análisis, lo lee.

## Read before working

| If you are touching…  | Read first                                                                      |
| --------------------- | ------------------------------------------------------------------------------- |
| Cualquier cosa        | [README.md](README.md), [DESIGN.md](DESIGN.md), `~/.claude/standards/DESIGN.md` |
| El contrato del JSON  | `src/lib/pack.ts` y `packages/slop/src/report-json.ts` del kit                  |
| Componentes y estilos | `handbook/DESIGN.md` (tokens, componentes, estados)                             |

## Rules

- **Tokens, nunca colores sueltos.** Un hex o un `bg-blue-500` en un componente es un bug.
- **El contrato manda**: si cambia `SlopFixPack` en el kit, cambia `src/lib/pack.ts` en el mismo PR, con tests.
- **Un estado por pantalla**: vacío (caja punteada que dice qué hacer), cargando, error con acción.
- **Sin adorno**: nada de gradientes, blur ni emojis (el propio checker los marca).
- **Bun only**; `bun run check` en verde antes de cada commit.

## Delivery

Branch → commit → PR → review de Faku → merge. Commits como Faku (`hola@facupresa.com`).
