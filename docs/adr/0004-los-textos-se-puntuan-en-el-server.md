# ADR 0004 — textos: se analizan en el server y no se guardan

- **Estado:** propuesta (pendiente de OK de Faku)
- **Fecha:** 2026-12-26

## Contexto

`@wefaber/slop` v0.7.0 suma un modo texto: puntúa prosa en español o en inglés y devuelve el mismo pack que para código,
con cada hallazgo, su corrección cuando se puede escribir sin inventar un dato, y su peso en % del score. Esta vista
tiene que recibir un texto y mostrar ese pack.

## Decisión

- **`POST /api/text`**, JSON `{ text, name? }`, disponible también en producción. El server llama a `checkText` del kit
  y devuelve `fixPack`. La página sigue sin calcular nada (ADR 0001).
- **En el server y no en el navegador.** Las reglas son funciones puras y podrían correr en la página, pero el paquete
  importa `node:fs`, y tener dos caminos para el mismo análisis es cómo
  empiezan a dar números distintos. El costo es que el texto viaja: por eso no se escribe a disco, no se cachea y no
  se loguea.
- **Sin modelo.** Sólo corren las reglas determinísticas. Las pasadas con LLM del kit (`copyAuditor`, `verifier`) no se
  conectan: la de DeepSeek cuesta plata por texto y las dos harían que el mismo texto dé dos resultados.
- **Mismo contrato, campos opcionales**: `subject: "text"`, `texts`, `limits`, y `weight` y `correction` en tells,
  evidencia y tareas. Un reporte viejo no los tiene y se lee igual.
- **Dice qué mide**: escritura genérica. En un texto, la escala no habla de humanos ni de IA, porque el score no lo
  prueba.
- **Sin kit nuevo, 501**, igual que los diseños (ADR 0003).

## Consecuencias

- El cuerpo máximo del proceso pasa de 1 KiB a unos 256 KiB (60.000 caracteres). nginx abre sólo `= /api/text`, con su
  propio rate limit; el resto de `/api/` sigue en 404.
- El texto corregido queda en el historial del navegador de quien lo pegó, dentro del reporte.
- Un texto no se puede re-chequear: hay que volver a pegarlo, como un archivo.
- Otro producto puede usar `checkText` directo desde el kit sin pasar por acá.
