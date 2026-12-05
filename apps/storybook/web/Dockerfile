FROM node:22-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/storybook/core/package.json apps/storybook/core/package.json
COPY apps/storybook/content/package.json apps/storybook/content/package.json
COPY apps/storybook/web/package.json apps/storybook/web/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts --filter @storybook-app/web...

COPY apps/storybook/core apps/storybook/core
COPY apps/storybook/content apps/storybook/content
COPY apps/storybook/web apps/storybook/web

ENV STORYBOOK_MEDIA=/nonexistent
RUN pnpm --filter @storybook-app/web build
RUN pnpm --filter @storybook-app/content deploy --legacy --prod --ignore-scripts /opt/storybook-content

FROM node:22-alpine AS runner

RUN apk add --no-cache nginx \
    && mkdir -p /srv/storybook /run/nginx

COPY --from=build /app/apps/storybook/web/build/client /srv/storybook
COPY --from=build /opt/storybook-content /opt/storybook-content
COPY apps/storybook/web/docker/nginx.conf /etc/nginx/http.d/default.conf
COPY apps/storybook/web/docker/entrypoint.sh /usr/local/bin/storybook-entrypoint
RUN chmod +x /usr/local/bin/storybook-entrypoint

EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/storybook-entrypoint"]
