#!/bin/sh
set -eu

MEDIA_DIR="${STORYBOOK_MEDIA:-${BOOKS:-/books}}"

if [ -d "$MEDIA_DIR" ]; then
    ln -sfn "$MEDIA_DIR" /srv/storybook/media
    node /opt/storybook/apps/storybook/content/src/build.ts --media "$MEDIA_DIR" --out /srv/storybook/content
else
    echo "storybook: media directory '$MEDIA_DIR' not found; starting without media" >&2
fi

exec nginx -g 'daemon off;'
