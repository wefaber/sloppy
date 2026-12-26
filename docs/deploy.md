# Deploy de sloppy — slop.wefaber.net

Push a `main` → `.github/workflows/deploy.yml` (runner self-hosted de wefaber) → `deploy/deploy.sh` (blue/green).
Nunca se despliega a mano: si el workflow falla, se arregla el workflow.

```
check -> build -> /srv/sloppy/<slot> -> sloppy@<slot> activo -> vhost + nginx -t + reload
      -> loopback con reintentos (pagina, API, 404 reales) -> /srv/sloppy/current = <slot>
```

El slot anterior queda corriendo: `./deploy/deploy.sh --rollback` vuelve sin reconstruir.

## Una sola vez en el VPS (aplicado el 2026-12-06)

Hecho: usuario `sloppy`, `/srv/sloppy`, unidad, snippet de headers, `/etc/nginx/snippets/sloppy-headers.conf`,
`/etc/sudoers.d/sloppy-runner`, certificado (vence 2027-03-06, renueva certbot), CNAME `slop` proxied, vhost con
slot `blue` y `slop.wefaber.net` en `sites.json` de well-known. Pendiente: acceso del runner al repo y el primer deploy
por el pipeline (ver "Dependencia pendiente"). Los pasos siguen acá para rehacerlo en otro host.

1. **Usuario y carpetas**
   ```bash
   sudo useradd --system --no-create-home --shell /usr/sbin/nologin --gid www-data sloppy
   sudo install -d -o hermes -g www-data -m 0755 /srv/sloppy
   ```
   `/opt/bun/bun` ya existe. El runner corre como `deploy`, que no está en `www-data` y no puede abrir el socket
   (`0770 sloppy:www-data`): `deploy.sh` espera el servicio activo y prueba el HTTP real por nginx, reintentando hasta 20 s.
2. **Unidad**: copiar `deploy/sloppy@.service` a `/etc/systemd/system/` y `sudo systemctl daemon-reload`.
   `deploy.sh` no la instala: cada vez que cambia en el repo hay que copiarla de nuevo.
   Los sockets viven en `/run/wefaber`, compartida con los demás productos: `root:www-data`, modo `0770`. La crea
   `systemd-tmpfiles` en cada boot con `/etc/tmpfiles.d/wefaber.conf` (lo instalan los deploys de codemode). En un host
   sin codemode, antes de arrancar sloppy:
   ```bash
   echo 'd /run/wefaber 0770 root www-data -' | sudo tee /etc/tmpfiles.d/wefaber.conf
   sudo systemd-tmpfiles --create /etc/tmpfiles.d/wefaber.conf
   ```
3. **Headers**: copiar `deploy/sloppy-headers.conf` a `/etc/nginx/snippets/sloppy-headers.conf` (el CSP es propio:
   `security-headers.conf` no lleva CSP a propósito).
4. **sudoers** (`/etc/sudoers.d/sloppy-runner`; sudo-rs no admite comodines, todo literal):
   ```
   hermes ALL=(root) NOPASSWD: /usr/bin/systemctl start sloppy@blue, /usr/bin/systemctl start sloppy@green, /usr/bin/systemctl stop sloppy@blue, /usr/bin/systemctl stop sloppy@green, /usr/bin/systemctl status sloppy@blue *, /usr/bin/systemctl status sloppy@green *, /usr/bin/systemctl reload nginx, /usr/sbin/nginx -t
   ```
   Validar con `visudo -cf`.
5. **Certificado**: `slop.wefaber.net` con certbot `dns-cloudflare` (como los demás: `jobs.wefaber.net`).
6. **DNS**: registro `slop` proxied (naranja) en la zona wefaber.net, `~/deploy/cf-add-subdomain.py`.
7. **Vhost**: sembrarlo y enlazarlo una vez (los siguientes los reescribe `deploy.sh`; sin archivo, el symlink rompe `nginx -t`):
   ```bash
   sed s/@SLOT@/blue/g deploy/nginx.conf > /home/hermes/deploy/nginx/slop.wefaber.net
   sudo ln -s /home/hermes/deploy/nginx/slop.wefaber.net /etc/nginx/sites-enabled/slop.wefaber.net
   ```
   Requiere el certificado del paso 5 ya emitido.
8. **well-known**: sumar `slop.wefaber.net` a `~/deploy/wellknown/gen.py`.

## Dependencia de `@wefaber/slop`

El server importa `@wefaber/slop`, ya declarado en `dependencies` (`^0.5.4`) y en `bun.lock`; `bun install --production --frozen-lockfile` lo instala en cada slot. `deploy.sh` copia `src/` completo (no sólo `src/server/`) porque `server.ts` importa también `src/lib/`.

## Verificar un deploy

```bash
curl -fsS https://slop.wefaber.net/api/health
curl -s -o /dev/null -w '%{http_code}\n' https://slop.wefaber.net/no-existe.png     # 404, no 200
curl -sI https://slop.wefaber.net/ | grep -i -E 'content-security|strict-transport'
```

Desde el host, sin pasar por el edge: `curl --resolve slop.wefaber.net:443:127.0.0.1 https://slop.wefaber.net/`.
