#!/usr/bin/env bash
# deploy.sh — blue/green de sloppy (slop.wefaber.net). Lo corre el runner self-hosted de wefaber (usuario hermes)
# desde el workspace ya construido (dist/ existe). Sin sudo salvo lo literal de docs/deploy.md.
#
#   1. elige el slot libre (blue/green) y copia ahí server.ts, src, dist y el lockfile
#   2. levanta sloppy@<slot> y espera /api/health por el socket
#   3. escribe el vhost apuntando al slot nuevo, nginx -t, reload
#   4. prueba el origen de verdad por loopback (pagina + API); si falla, vuelve al vhost anterior
#   5. marca el slot activo. El anterior sigue corriendo: rollback = ./deploy/deploy.sh --rollback
set -euo pipefail

BUN=/opt/bun/bun
SRV=/srv/sloppy
VHOST=/home/hermes/deploy/nginx/slop.wefaber.net
DOMAIN=slop.wefaber.net
SYSTEMCTL=/usr/bin/systemctl
NGINX=/usr/sbin/nginx
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log() { printf '[sloppy] %s\n' "$*"; }
die() { printf '[sloppy] ERROR: %s\n' "$*" >&2; exit 1; }

other() { [ "$1" = blue ] && echo green || echo blue; }
current() { cat "$SRV/current" 2>/dev/null || echo none; }

# El runner corre como deploy, fuera de www-data: no puede ni abrir ni mirar el socket (0770 sloppy:www-data).
# Sólo se consulta systemd; el HTTP real lo prueba origin_ok por nginx después del switch.
unit_up() {
  sudo -n "$SYSTEMCTL" is-active --quiet "sloppy@$1"
}

# Pruebas por loopback: pasa por nginx (TLS, headers, rutas) sin salir al edge.
origin_ok() {
  local r="--resolve $DOMAIN:443:127.0.0.1 --max-time 10 -fsS"
  # shellcheck disable=SC2086
  curl $r -o /dev/null "https://$DOMAIN/" &&
    curl $r "https://$DOMAIN/api/health" | grep -q '"ok":true' &&
    [ "$(curl --resolve "$DOMAIN:443:127.0.0.1" -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/no-existe.png")" = 404 ] &&
    [ "$(curl --resolve "$DOMAIN:443:127.0.0.1" -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/api/otra")" = 404 ]
}

render_vhost() { # $1 slot -> stdout
  sed "s/@SLOT@/$1/g" "$HERE/deploy/nginx.conf"
}

switch_to() { # $1 slot; deja el vhost anterior en .prev y revierte si nginx lo rechaza
  local slot="$1" tmp
  tmp="$(mktemp)"
  render_vhost "$slot" >"$tmp"
  [ -e "$VHOST" ] && cp -p "$VHOST" "$VHOST.prev"
  mv "$tmp" "$VHOST"
  chmod 644 "$VHOST"
  if ! sudo -n "$NGINX" -t; then
    [ -e "$VHOST.prev" ] && mv "$VHOST.prev" "$VHOST"
    die "nginx -t rechazó el vhost; quedó el anterior"
  fi
  sudo -n "$SYSTEMCTL" reload nginx
}

if [ "${1:-}" = "--rollback" ]; then
  cur="$(current)"; [ "$cur" != none ] || die "no hay slot activo"
  prev="$(other "$cur")"
  unit_up "$prev" || die "sloppy@$prev no está arriba; no hay a dónde volver"
  switch_to "$prev"
  origin_ok || die "el origen no responde después del rollback"
  echo "$prev" >"$SRV/current"
  log "rollback: activo $prev"
  exit 0
fi

[ -d "$HERE/dist" ] || die "falta dist/: corré bun run build antes"

cur="$(current)"
new="$(other "$cur")"; [ "$cur" = none ] && new=blue
dir="$SRV/$new"
log "activo: $cur -> nuevo: $new"

mkdir -p "$dir"
rsync -a --delete --exclude='*.test.ts' \
  "$HERE/server.ts" "$HERE/package.json" "$HERE/bun.lock" "$HERE/dist" "$dir/"
mkdir -p "$dir/src"
rsync -a --delete --exclude='*.test.ts' "$HERE/src/" "$dir/src/"
(cd "$dir" && "$BUN" install --production --frozen-lockfile)

sudo -n "$SYSTEMCTL" stop "sloppy@$new" || true
sudo -n "$SYSTEMCTL" start "sloppy@$new"
for _ in $(seq 1 20); do unit_up "$new" && break; sleep 1; done
unit_up "$new" || { sudo -n "$SYSTEMCTL" status "sloppy@$new" --no-pager || true; die "sloppy@$new no levantó"; }
log "sloppy@$new arriba; pruebo el origen"

switch_to "$new"
# `is-active` pasa apenas arranca el proceso, antes de que Bun abra el socket: se reintenta el HTTP real.
ok=0
for _ in $(seq 1 20); do origin_ok 2>/dev/null && { ok=1; break; }; sleep 1; done
if [ "$ok" = 0 ]; then
  log "el origen falla con $new: vuelvo al vhost anterior"
  if [ -e "$VHOST.prev" ]; then mv "$VHOST.prev" "$VHOST"; sudo -n "$SYSTEMCTL" reload nginx; fi
  sudo -n "$SYSTEMCTL" stop "sloppy@$new" || true
  die "deploy abortado; sigue $cur"
fi

echo "$new" >"$SRV/current"
log "activo: $new (anterior $cur sigue corriendo para rollback)"
