#!/bin/sh
set -eu

# The recordings, if a folder holding audio/ is mounted (default /media): linked in, and the chant list written from
# what is there. Without them the site runs as it is, with no chant button.
OREMUS_MEDIA="${OREMUS_MEDIA:-/media}" OREMUS_PUBLIC=/srv/oremus node /opt/oremus/apps/oremus/web/scripts/link-audio.mjs

exec nginx -g 'daemon off;'
