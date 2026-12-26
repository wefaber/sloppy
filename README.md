# sloppy

Lee el `slop-report.json` de un build y muestra dónde está el AI slop: el score, el porcentaje por categoría, cada
tell con su severidad y su fix, la línea exacta que lo dispara y el pack que un agente usa para arreglarlo.

No calcula nada: el análisis vive en `@wefaber/slop` (kit), que escribe el reporte.

```bash
wefaber-slop . --report out     # en el repo que querés mirar
bun dev                         # acá, y pegás la URL o arrastrás out/slop-report.json
```

En `bun dev`, `@wefaber/annotate` agrega la capa de anotación (`Alt+Shift+A`): marcás cualquier elemento, escribís
una nota y se exporta a `fixes/annotations/<proyecto>/<timestamp>.json` o `.md`. Sólo corre en dev (`apply: "serve"`).

## Qué se le puede dar

- **Una página**: `wefaber.net` (o `https://jobit.uy/`). El server lee el HTML y los CSS del mismo origen y corre los
  tells sobre eso; no necesita el repo.
- **Un reporte**: una URL que termina en `.json` se lee tal cual, ideal para un build ya analizado con
  `wefaber-slop . --report out`.
- **Un archivo**: arrastrado o elegido.
- **Un texto**: pegado, o un `.md` o `.txt`, en español o en inglés (de 20 palabras a 60.000 caracteres). El server lo
  pasa al kit (`checkText`) y el reporte muestra cada señal de escritura genérica, cuánto pesa en el score, su
  corrección cuando se puede escribir sin inventar un dato, y el texto con esas correcciones aplicadas. **No es un
  detector de IA**: una persona puede dar alto y un modelo puede dar 0.
- **Diseños**: PNG, JPG o WEBP (de a hasta 30, 20 MB cada uno), arrastrados o elegidos. El server los pasa al kit
  (`checkImages`) y la página muestra un tile de Imágenes: cada diseño con su miniatura y su score, y la región de cada
  hallazgo marcada sobre el diseño. Con el selector **Marca** (si hay marcas) el análisis usa sus tokens.
- **`?report=<url>`**: la fuente queda en la barra, así un reporte o una página se comparte como link.

```bash
bun run api     # el motor en 127.0.0.1:8787 (lee con @wefaber/slop)
bun dev         # la página en 5177; Vite proxya /api
```

Endpoints del motor:

- `GET /api/analyze?url=` una página o un reporte por URL.
- `POST /api/text` JSON `{ "text": "…", "name": "post.md" }`. Llama `checkText` y `fixPack` y devuelve el pack. No guarda
  ni loguea el texto. Sin `checkText` en el kit responde 501 (hace falta `@wefaber/slop` v0.7.0). 12 pedidos por minuto
  por IP.
- `POST /api/image` multipart, campo `files` (uno o más PNG/JPG/WEBP, hasta 30, 20 MB cada uno) y campo opcional
  `brand`. Escribe los archivos en un temp dir, llama `checkImages({ root, brand })` y `fixPack`, borra el temp dir y
  devuelve el pack. Sin `checkImages` en el kit responde 501 (hace falta `@wefaber/slop` v0.5.0).
- `GET /api/brands` `{ "brands": [...] }`: las subcarpetas de `DESIGN_SYSTEMS_DIR` que tienen `tokens.json`.

Los dos de diseños son **locales**: en producción (`SOCKET`) sólo existen con `IMAGES=1` y nginx no los proxya
(ver [docs/security.md](docs/security.md)).

`DESIGN_SYSTEMS_DIR` es la carpeta de marcas (default `C:/Users/Father/Pictures/DesignSystems`). Una marca es un
**nombre**, no una ruta: los nombres con separadores o `..` se rechazan. Al kit se le pasa la ruta ya resuelta de la
marca.

`bun start` sirve el `dist/` y la API desde el mismo proceso.

En producción el server importa `@wefaber/slop` de `node_modules`; para trabajar contra el checkout del kit,
`SLOP_DIR=<ruta>/packages/slop/src/index.ts`. `SLOP_VERIFY=0` apaga el modelo local.

## Pantalla

Un reporte se lee por secciones con índice fijo a la izquierda (o chips arriba en el teléfono): **Resumen** (score,
veredicto, categorías en `ChartCard`/`CategoryBar` y el menú **Exportar**), **Imágenes** en reportes de diseños, **Texto corregido** en
reportes de textos, **Tells** (filtros por severidad, búsqueda y tabla) y **Tarea para un agente**. La evidencia de cada tell (la línea exacta o la
región marcada sobre el diseño) se abre en un `Dock` a la derecha; Esc lo cierra. La sección queda en la URL
(`#resumen`, `#tells`, `#tarea`, `#imagenes`, `#texto`). Ver [DESIGN.md](DESIGN.md).

## Historial

Lo ya leído queda en el navegador: abrirlo de nuevo no lo vuelve a pedir, y **Re-chequear** suma un chequeo nuevo
con la diferencia de score contra el anterior.

## Exportar

JSON, brief en Markdown y tareas en CSV desde el menú **Exportar** del tile de Score, o el brief al portapapeles.
`audit --only slop` de `_tools/audit` deja un `slop-report.json` por proyecto en
`E:\Proyectos\_scratch\slop-report\<org>__<repo>\` para abrir acá.

## Contrato

Lee `slop-report.json`: `scale`, `score` (0 es hecho por humanos, 100 es todo slop), `verdict`, `scanned`, `counts`, `categories`, `tells` (con `severity`,
`count`, `share`, `evidence` con `context`) y `task` (goals, reglas, `done` y una tarea por hallazgo).
`src/lib/pack.ts` lo valida y dice qué falta; un archivo de otro formato no rompe la página.

El ejemplo que abre "Ver ejemplo" es un reporte real de `faku-org/hello-faku` (`public/sample-slop-report.json`).
"Ver ejemplo de diseño" abre `public/sample-image-report.json`, un pack de diseños escrito a mano.

Un reporte de diseños lleva `subject: "image"`, `images` (`file`, `width`, `height`, `score`, `tells`, y `thumbnail`
como `data:image/...`) y, en cada evidencia, `line: 0` y una `region` normalizada `{ x, y, w, h }` (0..1). Una
miniatura que no sea `data:image/` se descarta; un diseño malformado se descarta sin tirar el reporte.

Un reporte de un texto lleva `subject: "text"`, `texts` (`file`, `score`, `tells`, `metrics` y `fixed`, el texto corregido)
y `limits`, la frase que dice qué no prueba el score. Desde `@wefaber/slop` v0.7.0 cada tell, evidencia y tarea lleva
`weight`, su parte del score en % (las tareas suman 100), y en los textos `correction` `{ start, end, before, after }`.
Media corrección o un peso fuera de 0..100 se descarta; el hallazgo queda.

## Scripts

`bun dev` · `bun run build` · `bun run check` (typecheck + lint + formato + tests) · `bun run lint` · `bun run format`
· `audit` (slop + calidad de código; `wefaber-quality.config.ts` explica el único mute).
`bun run api` levanta el motor; sin él, las páginas y los reportes por URL no se analizan (los `.json` sí se leen).

## Producción

`https://slop.wefaber.net`. Push a `main` despliega por blue/green; ver [docs/deploy.md](docs/deploy.md) y
[docs/security.md](docs/security.md). El repo se llama `sloppy`; la carpeta local conserva `slop-report`.
