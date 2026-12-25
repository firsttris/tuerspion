# Türspion: one image for amd64 and arm64. The build stage bundles the server into dist/, so the
# runtime stage needs only Bun, the bundle, the migrations and go2rtc.
FROM docker.io/oven/bun:1.5 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY project.inlang ./project.inlang
COPY messages ./messages
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM docker.io/alexxit/go2rtc:1.10.0 AS go2rtc

FROM docker.io/oven/bun:1.5-alpine
WORKDIR /app
# go2rtc turns a frame of the stream into the picture of the message with it
RUN apk add --no-cache ffmpeg
ENV NODE_ENV=production \
    PORT=8095 \
    DATA_DIR=/data \
    TZ=UTC
COPY --from=build /app/dist ./dist
COPY --from=build /app/serve.ts ./serve.ts
COPY --from=build /app/src/db/migrations ./src/db/migrations
COPY --from=go2rtc /usr/local/bin/go2rtc /usr/local/bin/go2rtc
RUN mkdir -p /data && chown bun:bun /data
USER bun
VOLUME /data
EXPOSE 8095
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD bun -e "fetch('http://localhost:' + (process.env.PORT || 8095) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["bun", "serve.ts"]
