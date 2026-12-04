# syntax=docker/dockerfile:1.7
FROM node:26.14-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26.14-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0
RUN groupadd --system --gid 10001 themongolz \
    && useradd --system --uid 10001 --gid themongolz --create-home themongolz \
    && apt-get update \
    && apt-get install -y --no-install-recommends dumb-init \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build --chown=themongolz:themongolz /app/package.json /app/package-lock.json ./
COPY --from=build --chown=themongolz:themongolz /app/node_modules ./node_modules
COPY --from=build --chown=themongolz:themongolz /app/dist ./dist
COPY --from=build --chown=themongolz:themongolz /app/scripts ./scripts
COPY --from=build --chown=themongolz:themongolz /app/prisma/migrations ./prisma/migrations
USER 10001:10001
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health/liveness').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
