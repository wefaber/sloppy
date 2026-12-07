# slop-report — design

Extiende el estándar de la casa (`handbook/DESIGN.md`, sincronizado en `~/.claude/standards/DESIGN.md`) y no lo
contradice. Acá sólo lo específico.

## Qué analiza

La misma vista sirve para dos fuentes: una página (HTML + CSS tal como los sirve el server, sin render) y un
`slop-report.json` ya escrito. En los dos casos la evidencia apunta al archivo y la línea reales (`page.html:71` o
`src/App.css:365`), nunca a un número sin origen.

## Reporte de diseños

Un pack con `subject: "image"` usa la misma pantalla con un cambio: el tile **Score** dice "N diseños" en vez de
archivos, y aparece el tile **Imágenes** entre Score/Categoría y Tells.

- **Imágenes**: grilla de miniaturas, peor score primero (`verdictClass`, la misma banda que el score principal). Cada
  diseño muestra su nombre, su score y cuántos tells tiene. Sin miniatura, una caja punteada con el nombre. Paginada con
  `Mostrar N más`.
- **Filtrar**: tocar un diseño lo marca (`aria-pressed`) y filtra Tells, Qué lo dispara y la Tarea a ese diseño. Debajo
  del tile, una franja dice "Viendo sólo <diseño>" con **Ver todas**, que limpia el filtro. El filtro no pisa el
  pack: Copiar JSON y Exportar siguen siendo el reporte completo.
- **Región**: cada evidencia de un diseño muestra la miniatura con el área del hallazgo marcada: borde de 2 px en el
  color de la severidad (`border-danger`, `border-warning`, `border-muted`), sin relleno, en % del lienzo. Una región
  `{0,0,1,1}` (todo el lienzo) no dibuja caja. El nombre del archivo va sin `:0`.
- **Sin líneas**: un hallazgo de imagen no tiene línea. Las tareas y el CSV muestran `archivo`, sin `:0`; en el CSV la
  columna `line` queda vacía.

## Tema

`forest` (`@wefaber/tokens/themes/forest.css`), oscuro por defecto y claro con `data-theme="light"` (lo cambia el
botón de tema, guardado en `localStorage`). Es una herramienta, no un producto: se lee sentado frente al código.

## Pantalla única

Una sola vista, cuatro tiles (cinco con un reporte de diseños, ver arriba):

1. **Score** — el número y el veredicto, con el anillo que sólo lo representa. Debajo, el repo, los conteos y con qué
   se verificó.
2. **Por categoría** — barra y porcentaje de hallazgos por grupo; el orden es por peso, no alfabético.
3. **Tells** — tabla: tell, severidad, hallazgos con su porcentaje y el fix. La severidad va con palabra, no sólo
   color.
4. **Qué lo dispara** — un `details` por tell con la línea exacta marcada y dos de contexto.
5. **Tarea para un agente** — las reglas que no puede romper, la condición de listo y una tarjeta por hallazgo.

## Estados

- **Vacío**: caja punteada con el campo de URL, el arrastre y dos acciones (Abrir archivo, Ver ejemplo). Debajo del
  campo, un resumen vivo dice qué falta ("Falta la URL o el archivo."), como en cualquier formulario de la casa.
- **Leyendo**: el botón de URL dice "Leyendo…" y el formulario queda `aria-busy`.
- **Error**: en rojo bajo el campo, con la causa y la acción (URL que no existe, sin CORS, JSON de otro formato).
  El campo queda `aria-invalid`; nunca una página a medias.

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
archivo se guarda pero no se puede re-chequear (no hay de dónde volver a leerlo). El ejemplo no se guarda.

## Exportar

En el tile de Score: **JSON** (el pack tal cual), **Brief .md** (lo mismo que `slop-fix.md`), **Tareas .csv** (una fila por
hallazgo) y **Copiar brief**. Todo se genera en el navegador; no sube nada.

## Listas largas

Tells, evidencia y tareas se muestran de a una página (`Mostrar N más` / `Mostrar todos`, con cuántos faltan), y las
listas que más crecen (tabla de tells, tareas) tienen alto máximo con scroll propio. Un reporte de cientos de hallazgos
no alarga la página.

## Forma

Radio concéntrico (regla de la casa: interno = externo − padding): tile `rounded-tile` > tarjeta `rounded-card` >
bloque de código dentro de una tarjeta `rounded-control`. Pills y barras, `rounded-full`. La severidad se escribe
con mayúscula inicial: Alta, Media, Baja.

## Accesibilidad

Contraste AA con los tokens del tema; severidad con etiqueta además de color; `summary` nativo para la evidencia;
el botón de copiar anuncia "Copiado" en un `aria-live`; foco visible heredado de `@wefaber/tokens`.
