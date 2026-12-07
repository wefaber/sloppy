# Seguridad de sloppy

Revisión del 2026-12-06 sobre `server.ts`, `src/server/guard.ts`, `@wefaber/slop` (`netguard.ts`, `remote.ts`) y
`deploy/`. El riesgo central: **el server lee la URL que escribe cualquiera**.

## SSRF (lo que más importa)

| Control                                                                                                                                                                                           | Dónde                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Solo `http(s)`, sin credenciales en la URL, sin puertos raros                                                                                                                                     | `parseTarget` en `server.ts`         |
| Cada salto (incluidos los redirects, a mano, máx. 4) se valida: rangos IPv4/IPv6 privados, loopback, link-local (metadata), CGNAT/tailnet, mapped/NAT64, nombres `.local`/`.internal`/`localhost` | `assertPublicUrl` (kit)              |
| La resolución DNS se revisa antes de conectar                                                                                                                                                     | `remote.ts`                          |
| Cuerpo con tope (streaming), solo `text/*`, timeout                                                                                                                                               | `readCapped`, `getText`              |
| **Red**: el servicio no puede abrir sockets a rangos privados, loopback ni tailnet, aunque el código falle (DNS rebinding entre la revisión y la conexión)                                        | `IPAddressDeny` en `sloppy@.service` |

## Abuso y costo

- Rate limit por IP real (`X-Real-IP`, que escribe nginx y nunca el cliente) en la app **y** en nginx (`6r/m` en
  `/api/analyze`, burst 4, 429).
- Caché por URL (TTL); `fresh=1` salta el caché pero no antes de 30 s. Una puerta de concurrencia acota los análisis
  en vuelo. Timeout de 45 s por análisis.
- Solo GET; `client_max_body_size 1k`.

## Exposición

- Socket unix, ningún puerto TCP; grupo `www-data`, `UMask=0007`.
- nginx detrás del gate de Cloudflare (`$cf_edge_allowed`) y AOP opcional, como el resto de los vhosts; el origen
  responde 403 a quien le pida directo por IP.
- Errores públicos con mensajes fijos (nunca el stack ni el mensaje del fetch interno).
- Headers: CSP sin script inline, `nosniff`, `no-referrer`, HSTS, COOP, `frame-ancestors 'none'`. `connect-src https:`
  es a propósito: la página lee `?report=<url>` desde el navegador.
- Archivos estáticos: nginx sirve `dist/`; el server además bloquea `..` y rutas fuera de `dist`. Archivos ocultos 404.

## Privacidad

El log de nginx (`sloppy_anon`) no guarda IP ni query: la URL que alguien analiza puede ser privada. El historial vive
en el navegador (localStorage); el server no guarda nada.

## Sandbox del proceso

Usuario `sloppy` sin shell, `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp`, `NoNewPrivileges`, sin capabilities,
`MemoryMax=512M`, `TasksMax=128`.

## Diseños (`/api/image`, `/api/brands`)

- **Apagado en producción**: con `SOCKET` (producción) sólo responde con `IMAGES=1`, y nginx no lo proxya (`location
  /api/` devuelve 404). Con el modo apagado el cuerpo máximo sigue siendo 1 KiB. Abrirlo al público es una decisión
  aparte: sharp en el proceso pesa contra `MemoryMax=512M`.
- Prendido (local): sólo POST, hasta 30 imágenes PNG/JPG/WEBP de 20 MB, rate limit propio (4/min por IP) y una
  puerta de un análisis a la vez. Los archivos van a un directorio temporal con nombres saneados y se borran al
  terminar. La marca es un nombre de carpeta de `DESIGN_SYSTEMS_DIR`, nunca una ruta (`/`, `\`, `..` rechazados).
- Errores públicos fijos; el detalle va al log.

## Abierto

- `netguard` valida antes de conectar; el cierre real contra rebinding es `IPAddressDeny` (verificar en el VPS con
  `systemd-analyze security sloppy@blue` y un `curl` a `127.0.0.1`/metadata desde un análisis de prueba).
- AOP está en `optional`; pasa a `on` cuando lo haga el resto de los vhosts.
- Sin cuentas ni datos de usuario: no hay autenticación que revisar.
