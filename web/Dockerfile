FROM node:24.11-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24.11-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG API_URL=http://api:3000/api/v1
ENV API_URL=$API_URL
RUN npm run build

FROM node:24.11-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001
RUN groupadd --system --gid 10002 themongolz && \
    useradd --system --uid 10002 --gid themongolz --create-home themongolz
COPY --from=build --chown=themongolz:themongolz /app/public ./public
COPY --from=build --chown=themongolz:themongolz /app/.next/standalone ./
COPY --from=build --chown=themongolz:themongolz /app/.next/static ./.next/static
USER themongolz
EXPOSE 3001
CMD ["node", "server.js"]
