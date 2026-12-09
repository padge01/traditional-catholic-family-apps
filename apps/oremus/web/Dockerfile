# Oremus for a home server: the built site behind nginx, with the optional recordings from a mounted folder.
# The calendar, Masses and pictures are built on the Mac (pnpm oremus:content) and come in with the site, since the
# Masses need the Divinum Officium engine; the recordings are never in the image.
FROM node:22-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/oremus/content/package.json apps/oremus/content/package.json
COPY apps/oremus/web/package.json apps/oremus/web/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts --filter @oremus/web...

COPY apps/oremus/content/src apps/oremus/content/src
COPY apps/oremus/web apps/oremus/web

# No recordings in the build: the chant list is written again when the container starts (docker/entrypoint.sh).
ENV OREMUS_MEDIA=/nonexistent
RUN test -d apps/oremus/web/public/content/missal || (echo "oremus: build the content first (pnpm oremus:content)" >&2; exit 1) \
    && pnpm --filter @oremus/web build

# The chant list's writer, with its one package, outside node_modules so Node runs its TypeScript as it is.
RUN mkdir -p /opt/oremus/apps/oremus/content/node_modules /opt/oremus/apps/oremus/web/scripts /opt/oremus/apps/oremus/web/node_modules/@oremus \
    && cp -r apps/oremus/content/package.json apps/oremus/content/src /opt/oremus/apps/oremus/content/ \
    && cp -rL apps/oremus/content/node_modules/valibot /opt/oremus/apps/oremus/content/node_modules/valibot \
    && cp apps/oremus/web/scripts/link-audio.mjs /opt/oremus/apps/oremus/web/scripts/ \
    && ln -s /opt/oremus/apps/oremus/content /opt/oremus/apps/oremus/web/node_modules/@oremus/content

FROM node:22-alpine AS runner

RUN apk add --no-cache nginx \
    && mkdir -p /srv/oremus /run/nginx

COPY --from=build /app/apps/oremus/web/build/client /srv/oremus
COPY --from=build /opt/oremus /opt/oremus
COPY apps/oremus/web/docker/nginx.conf /etc/nginx/http.d/default.conf
COPY apps/oremus/web/docker/entrypoint.sh /usr/local/bin/oremus-entrypoint
RUN chmod +x /usr/local/bin/oremus-entrypoint

EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/oremus-entrypoint"]
