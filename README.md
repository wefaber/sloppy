# sloppy

Lee el `slop-report.json` de un build y muestra dónde está el AI slop: el score, el porcentaje por categoría, cada
tell con su severidad y su fix, la línea exacta que lo dispara y el pack que un agente usa para arreglarlo.

No calcula nada: el análisis vive en `@wefaber/slop` (kit), que escribe el reporte.

```bash
wefaber-slop . --report out     # en el repo que querés mirar
bun dev                         # acá, y pegás la URL o arrastrás out/slop-report.json
```

## Qué se le puede dar

- **Una página**: `wefaber.net` (o `https://jobit.uy/`). El server lee el HTML y los CSS del mismo origen y corre los
  tells sobre eso; no necesita el repo.
- **Un reporte**: una URL que termina en `.json` se lee tal cual, ideal para un build ya analizado con
  `wefaber-slop . --report out`.
- **Un archivo**: arrastrado o elegido.
- **`?report=<url>`**: la fuente queda en la barra, así un reporte o una página se comparte como link.

```bash
bun run api     # el motor en 127.0.0.1:8787 (lee con @wefaber/slop)
bun dev         # la página en 5177; Vite proxya /api
```

`bun start` sirve el `dist/` y la API desde el mismo proceso.

En producción el server importa `@wefaber/slop` de `node_modules`; para trabajar contra el checkout del kit,
`SLOP_DIR=<ruta>/packages/slop/src/index.ts`. `SLOP_VERIFY=0` apaga el modelo local.

## Historial

Lo ya leído queda en el navegador: abrirlo de nuevo no lo vuelve a pedir, y **Re-chequear** suma un chequeo nuevo
con la diferencia de score contra el anterior.

## Exportar

JSON, brief en Markdown y tareas en CSV desde el tile de Score, o el brief al portapapeles. `audit --only slop`
de `_tools/audit` deja un `slop-report.json` por proyecto en `E:\Proyectos\_scratch\slop-report\<org>__<repo>\`
para abrir acá.

## Contrato

Lee `slop-report.json`: `scale`, `score` (0 es hecho por humanos, 100 es todo slop), `verdict`, `scanned`, `counts`, `categories`, `tells` (con `severity`,
`count`, `share`, `evidence` con `context`) y `task` (goals, reglas, `done` y una tarea por hallazgo).
`src/lib/pack.ts` lo valida y dice qué falta; un archivo de otro formato no rompe la página.

El ejemplo que abre "Ver ejemplo" es un reporte real de `faku-org/hello-faku` (`public/sample-slop-report.json`).

## Scripts

`bun dev` · `bun run build` · `bun run check` (typecheck + lint + formato + tests) · `bun run lint` · `bun run format`.

## Producción

`https://slop.wefaber.net`. Push a `main` despliega por blue/green; ver [docs/deploy.md](docs/deploy.md) y
[docs/security.md](docs/security.md). El repo se llama `sloppy`; la carpeta local conserva `slop-report`.
