# slop-report — design

Extiende el estándar de la casa (`handbook/DESIGN.md`, sincronizado en `~/.claude/standards/DESIGN.md`) y no lo
contradice. Acá sólo lo específico.

## Qué analiza

La misma vista sirve para dos fuentes: una página (HTML + CSS tal como los sirve el server, sin render) y un
`slop-report.json` ya escrito. En los dos casos la evidencia apunta al archivo y la línea reales (`page.html:71` o
`src/App.css:365`), nunca a un número sin origen.

## Tema

`forest` (`@wefaber/tokens/themes/forest.css`), oscuro por defecto y claro con `data-theme="light"` (lo cambia el
botón de tema, guardado en `localStorage`). Es una herramienta, no un producto: se lee sentado frente al código.

## Pantalla única

Una sola vista, cuatro tiles:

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

## Accesibilidad

Contraste AA con los tokens del tema; severidad con etiqueta además de color; `summary` nativo para la evidencia;
el botón de copiar anuncia "Copiado" en un `aria-live`; foco visible heredado de `@wefaber/tokens`.
