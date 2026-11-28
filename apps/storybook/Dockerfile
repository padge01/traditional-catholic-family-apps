FROM node:26-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/tv-kit/package.json packages/tv-kit/
COPY packages/web-shell/package.json packages/web-shell/
COPY packages/ui/package.json packages/ui/
COPY apps/storybook/package.json apps/storybook/
RUN npm ci --workspace=apps/storybook --workspace=packages/tv-kit --workspace=packages/web-shell --workspace=packages/ui --include-workspace-root
COPY packages/tv-kit packages/tv-kit
COPY packages/web-shell packages/web-shell
COPY packages/ui packages/ui
COPY apps/storybook apps/storybook
RUN npm run build --workspace=apps/storybook

FROM node:26-alpine
# tzdata, so TZ=America/Los_Angeles is honoured ("today" turns over at local midnight).
RUN apk add --no-cache tzdata
WORKDIR /app
ENV NODE_ENV=production PORT=3000 BOOKS=/books DATA=/data BODY_SIZE_LIMIT=26M TZ=America/Los_Angeles
COPY --from=build /repo/apps/storybook/package.json ./
COPY --from=build /repo/apps/storybook/build ./build
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "build"]
