# ADR 0003 — reporte de diseños: mismo contrato, región en vez de línea

- **Estado:** aceptada
- **Fecha:** 2026-12-06

## Contexto

El kit (`@wefaber/slop`) también puntúa diseños gráficos y sociales (PNG, JPG, WEBP) y escribe el mismo
`slop-report.json` que para código. Esta vista tiene que mostrar esos reportes sin calcular nada.

## Decisión

- **Mismo contrato**: `SlopFixPack` con `subject: "image"` y `images`. Un pack de código no cambia: `subject` y `images`
  son opcionales y `parsePack` no los agrega si faltan.
- **Región en vez de línea**: una evidencia de imagen tiene `line: 0` y `region` normalizada `{ x, y, w, h }`. La página
  dibuja la caja sobre la miniatura; no hay `:0` en ninguna parte.
- **Miniaturas inline** (`data:image/...`): el reporte se basta a sí mismo, se puede abrir, compartir o guardar en el
  historial sin el servidor ni los archivos. Una miniatura que no sea `data:image/` se descarta.
- **El server sólo orquesta**: recibe los archivos, los escribe en un temp dir, llama `checkImages` del kit y `fixPack`,
  borra el temp dir y devuelve el pack. Las marcas son nombres de carpetas bajo `DESIGN_SYSTEMS_DIR`; el server rechaza
  rutas y `..` antes de unir nada.
- **Sin kit nuevo, 501**: si el kit no tiene `checkImages`, `POST /api/image` responde 501 con la versión que hace falta.

## Consecuencias

- Un hallazgo de imagen se filtra por diseño (no por línea); la tabla de tells y las tareas se filtran igual.
- Una subida no se puede re-chequear (no hay de dónde releer los archivos), como un archivo JSON.
- Cambiar el contrato de imágenes es un cambio en dos repos, igual que el de código (ADR 0001).
