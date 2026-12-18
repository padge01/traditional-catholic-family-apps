# Oremus for a home server: the built site behind nginx, with the optional recordings from a mounted folder.
FROM node:24-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/oremus/content/package.json apps/oremus/content/package.json
COPY apps/oremus/web/package.json apps/oremus/web/package.json
COPY apps/oremus/tv/package.json apps/oremus/tv/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts --filter @oremus/web... --filter @oremus/tv...

COPY apps/oremus/content/src apps/oremus/content/src
COPY apps/oremus/content/media apps/oremus/content/media
COPY apps/oremus/web apps/oremus/web
COPY apps/oremus/tv apps/oremus/tv

RUN pnpm --filter @oremus/tv export:web

# The chant list's writer, with its one package, outside node_modules so Node runs its TypeScript as it is.
RUN mkdir -p /opt/oremus/apps/oremus/content/node_modules /opt/oremus/apps/oremus/web/scripts /opt/oremus/apps/oremus/web/node_modules/@oremus \
    && cp -r apps/oremus/content/package.json apps/oremus/content/src /opt/oremus/apps/oremus/content/ \
    && cp -rL apps/oremus/content/node_modules/valibot /opt/oremus/apps/oremus/content/node_modules/valibot \
    && cp apps/oremus/web/scripts/link-audio.mjs /opt/oremus/apps/oremus/web/scripts/ \
    && ln -s /opt/oremus/apps/oremus/content /opt/oremus/apps/oremus/web/node_modules/@oremus/content

FROM node:24-alpine AS runner

RUN apk add --no-cache nginx \
    && mkdir -p /srv/oremus /run/nginx

COPY --from=build /app/apps/oremus/tv/dist/web /srv/oremus
COPY --from=build /opt/oremus /opt/oremus
COPY apps/oremus/web/docker/nginx.conf /etc/nginx/http.d/default.conf
COPY apps/oremus/web/docker/entrypoint.sh /usr/local/bin/oremus-entrypoint
RUN chmod +x /usr/local/bin/oremus-entrypoint

EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/oremus-entrypoint"]
