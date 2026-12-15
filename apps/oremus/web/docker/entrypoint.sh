#!/bin/sh
set -eu

OREMUS_MEDIA="${OREMUS_MEDIA:-/media}" OREMUS_PUBLIC=/srv/oremus node /opt/oremus/apps/oremus/web/scripts/link-audio.mjs

exec nginx -g 'daemon off;'
