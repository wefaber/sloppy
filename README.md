# slop-report

Lee el `slop-report.json` de un build y muestra dónde está el AI slop: el score, el porcentaje por categoría, cada
tell con su severidad y su fix, la línea exacta que lo dispara y el pack que un agente usa para arreglarlo.

No calcula nada: el análisis vive en `@wefaber/slop` (kit), que escribe el reporte.

```bash
wefaber-slop . --report out     # en el repo que querés mirar
bun dev                         # acá, y pegás la URL o arrastrás out/slop-report.json
```

## De dónde lee el reporte

- **Una URL**: `https://jobit.uy/slop-report.json`, `jobit.uy/slop-report.json` (asume https) o `/out/slop-report.json`
  (relativa a la página). Sólo `http`/`https`; un `file://` se arrastra, no se abre por URL.
- **Un archivo**: arrastrado o elegido.
- **`?report=<url>`**: la URL queda en la barra, así un reporte publicado se comparte como link y se puede abrir
  desde CI o desde un comentario de PR.
- Si el dominio es otro, su servidor tiene que mandar CORS (`Access-Control-Allow-Origin`).

## Contrato

Lee `slop-report.json`: `score`, `verdict`, `scanned`, `counts`, `categories`, `tells` (con `severity`,
`count`, `share`, `evidence` con `context`) y `task` (goals, reglas, `done` y una tarea por hallazgo).
`src/lib/pack.ts` lo valida y dice qué falta; un archivo de otro formato no rompe la página.

El ejemplo que abre "Ver ejemplo" es un reporte real de `faku-org/hello-faku` (`public/sample-slop-report.json`).

## Scripts

`bun dev` · `bun run build` · `bun run check` (typecheck + lint + formato + tests) · `bun run lint` · `bun run format`.
