# syntax=docker/dockerfile:1
# make image で使う。NODE_VERSION は Makefile が versions.env の値を渡す
ARG NODE_VERSION=26.14.0

FROM docker.io/library/node:${NODE_VERSION}-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM docker.io/library/node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# next.config.ts の output: "standalone" で作られた、実行に必要なファイルだけをコピーする
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
