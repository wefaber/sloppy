# slop-report — design

Extiende el estándar de la casa (`handbook/DESIGN.md`, sincronizado en `~/.claude/standards/DESIGN.md`) y no lo
contradice. Acá sólo lo específico.

## Qué analiza

La misma vista sirve para dos fuentes: una página (HTML + CSS tal como los sirve el server, sin render) y un
`slop-report.json` ya escrito. En los dos casos la evidencia apunta al archivo y la línea reales (`page.html:71` o
`src/App.css:365`), nunca a un número sin origen.

## Reporte de diseños

Un pack con `subject: "image"` usa la misma pantalla con un cambio: el tile **Score** dice "N diseños" en vez de
archivos, y aparece la sección **Imágenes** entre Resumen y Tells.

- **Imágenes**: grilla de miniaturas, peor score primero (`verdictClass`, la misma banda que el score principal). Cada
  diseño muestra su nombre, su score y cuántos tells tiene. Sin miniatura, una caja punteada con el nombre. Paginada con
  `Mostrar N más`.
- **Filtrar**: tocar un diseño lo marca (`aria-pressed` y un tilde) y filtra Tells y la Tarea a ese diseño; tocarlo de
  nuevo, o **Ver todas**, limpia el filtro. Debajo del header, una franja dice "Viendo sólo <diseño>" con **Ver todas**.
  El filtro no pisa el pack: Copiar JSON y Exportar siguen siendo el reporte completo.
- **Región**: cada evidencia de un diseño muestra la miniatura con el área del hallazgo marcada: borde de 2 px en el
  color de la severidad (`border-danger`, `border-warning`, `border-muted`), sin relleno, en % del lienzo. Una región
  `{0,0,1,1}` (todo el lienzo) no dibuja caja. El nombre del archivo va sin `:0`.
- **Sin líneas**: un hallazgo de imagen no tiene línea. Las tareas y el CSV muestran `archivo`, sin `:0`; en el CSV la
  columna `line` queda vacía.

## Reporte de un texto

Un pack con `subject: "text"` usa la misma pantalla con estos cambios:

- **Qué dice el score**: "0 es escritura concreta, 100 es toda genérica", con una frase debajo que aclara que no prueba
  quién lo escribió. La palabra "humano" no aparece en estos reportes.
- **Texto corregido** (`#texto`): el texto con las correcciones del kit aplicadas, con **Copiar texto** y cuántos
  hallazgos cubre. Lo que pide un dato del autor queda en la tarea.
- **Correcciones**: lo que sale va tachado (`del`, `text-muted`) y lo que entra en `ins`, sin rojo ni verde: no es un
  error, es una propuesta.
- **Evidencia**: el párrafo hace wrap (una línea de Markdown es un párrafo entero) con alto máximo y scroll propio.

## Peso

Con `@wefaber/slop` v0.7.0 o más nuevo, cada tell y cada tarea dice su parte del score ("17,2% del score") y la tabla
suma la columna **Peso en el score** en lugar del porcentaje de hallazgos. Un reporte más viejo no trae pesos y muestra
lo de antes.

## Tema y fuentes

`forest` (`@wefaber/tokens/themes/forest.css`, tokens v0.3), oscuro por defecto y claro con `data-theme="light"` (lo
cambia el botón de tema, guardado en `localStorage`; un script en `index.html` lo aplica antes del primer render y el
`meta theme-color` sale de `--bg`). Fuentes self-hosted con `@fontsource-variable/*`: Geist (UI), Geist Mono (código y
números) y Archivo (títulos). Primitivos de `@wefaber/ui` v0.7 e iconos de `runeicons-react`. Es una herramienta, no un
producto: se lee sentado frente al código.

## Pantalla

Un encabezado con la marca, **Cerrar reporte** y el botón de tema; abajo, una barra con la fuente, la antigüedad, la
diferencia contra el chequeo anterior y **Re-chequear**. El reporte en sí son secciones con un índice fijo a la
izquierda en desktop (`sticky`, `aria-current="page"`) o chips con `role="tab"` pegados arriba en el teléfono; se ve
una sección por vez (`SectionTransition`, sin lift) y la URL guarda la sección (`#resumen`, `#tells`, `#tarea`,
`#imagenes`, `#texto`):

1. **Resumen** — tile Score (anillo, veredicto, escala, fuente, conteos, tool y fecha) con el menú flotante
   **Exportar**, y la tarjeta **Por categoría** de `@wefaber/ui` (`ChartCard` con `CategoryBar`, KPIs y leyenda; máximo
   cinco porciones, el resto va como "Otros", ordenadas por peso).
2. **Imágenes** (sólo reportes de diseños) — grilla filtrable.
3. **Texto corregido** (sólo reportes de un texto): el texto listo para copiar.
4. **Tells** — filtros arriba del contenido: chips por severidad con conteo y un campo de búsqueda por regla, fix o
   archivo; la línea dice cuántos tells quedan. Tabla paginada: tell, severidad en palabra, hallazgos, peso,
   fix y un botón de evidencia por fila. Sin coincidencias: caja punteada con **Limpiar filtros**.
5. **Tarea para un agente** — las reglas que no puede romper, la condición de listo, **Copiar JSON** (primario) y una
   tarjeta por hallazgo, paginadas y con scroll propio.

## Evidencia en el dock

El botón de evidencia de un tell abre un `Dock` a la derecha (460 px; en el teléfono cubre el ancho), flotando sobre
la página sin mover el contenido: severidad, mensaje, fix y **Qué lo dispara** (la línea exacta marcada, o la región
sobre el diseño). Cierra con la X o con Esc y devuelve el foco al botón que lo abrió; `BackToTop` se corre a la
izquierda mientras el dock está abierto.

## Estados

- **Vacío**: tile **Analizar** centrado, con el campo de URL y su etiqueta, validación mientras se escribe y al salir
  del campo, y un resumen vivo que dice qué falta ("Falta la URL o el archivo."). Después, el campo **Texto** con
  **Analizar texto** (secundario: el primario de la pantalla es **Analizar**): cuenta los caracteres y dice si es corto o largo antes de enviarlo. Debajo, las acciones (Abrir archivo,
  Ver ejemplo, Ver ejemplo de diseño), la caja punteada de arrastre (con el botón como alternativa de teclado) y el
  selector de **Marca** cuando hay marcas. El pie dice dónde corre el análisis y que el historial queda en el navegador.
- **Leyendo**: el botón dice "Analizando…" y el formulario queda `aria-busy`; el envío no se deshabilita, se ignora
  mientras hay una lectura en curso.
- **Error**: en rojo bajo el campo, con la causa y la acción (**Reintentar** cuando hay URL); el campo queda
  `aria-invalid`; nunca una página a medias.

## Escala

El score cuenta slop: **0 es hecho por humanos, 100 es todo slop**, y menos es mejor. El anillo muestra cuánto slop hay,
el color sigue la banda (≤ 10 mayormente humano, ≤ 30 slop leve, ≤ 55 mucho slop, más: generado por defecto) y la
diferencia contra el chequeo anterior dice "Mejoró" cuando baja. Un reporte sin `"scale": "slop"` es de antes del
cambio (donde más era mejor): se lee como `100 − score`, así un archivo viejo, el historial o un reporte de `audit`
no cambian de sentido.

## Historial

Cada reporte que se lee queda guardado en el navegador (`localStorage`, hasta 10 chequeos por fuente y 40 en total; si
el navegador se llena, se descarta el más viejo). Es de sólo agregar: **Re-chequear** pide de nuevo y suma un chequeo,
no pisa el anterior. Pegar una URL ya vista abre el guardado sin pedirla otra vez. La pantalla vacía lista las fuentes
(score, antigüedad, cuántos chequeos, **Abrir** / **Re-chequear** / **Quitar**); en un reporte, la barra de la fuente
dice "hace X" y si mejoró o empeoró contra el chequeo anterior, con la lista de chequeos para abrir cualquiera. Un
archivo se guarda pero no se puede re-chequear (no hay de dónde volver a leerlo). Los ejemplos no se guardan.

## Exportar

En el tile de Score, el botón **Exportar** abre un `Menu` flotante: **Reporte JSON** (el pack tal cual), **Brief en
Markdown** (lo mismo que `slop-fix.md`), **Tareas en CSV** (una fila por hallazgo) y **Copiar brief** (anuncia "Brief
copiado" en un `aria-live`). Todo se genera en el navegador; no sube nada.

## Listas largas

Tells, evidencia, imágenes y tareas se muestran de a una página (`Mostrar N más` / `Mostrar todos`, con cuántos
faltan), y las listas que más crecen (tabla de tells, tareas) tienen alto máximo con scroll propio. Un reporte de
cientos de hallazgos no alarga la página.

## Forma

Radio concéntrico (regla de la casa): tile `rounded-tile` > tarjeta `rounded-card` > bloque de código dentro de una
tarjeta `rounded-control`. Pills y barras, `rounded-full`. La severidad se escribe con mayúscula inicial: Alta, Media,
Baja. Los radios vienen de `@wefaber/tokens`; `wefaber-quality.config.ts` silencia `tokens/radius-off-ladder` con el
motivo de que el escáner estático no lee `@import` de `node_modules`.

## Accesibilidad

Contraste AA con los tokens del tema; severidad con etiqueta además de color; `aria-current` en el índice y chips
`role="tab"` en el teléfono; `aria-pressed` en los diseños; foco visible heredado de `@wefaber/tokens`; el dock y los
menús cierran con Esc; los conteos filtrados y las copias se anuncian en `aria-live`; `MotionConfig reducedMotion="user"`
y `LazyMotion` envuelven la app.
