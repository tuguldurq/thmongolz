FROM node:24-alpine AS build

WORKDIR /app

COPY packages/sdk/package.json packages/sdk/package-lock.json packages/sdk/
COPY packages/sdk/src packages/sdk/src
COPY packages/sdk/tsconfig.json packages/sdk/
COPY packages/server-sdk/package.json packages/server-sdk/package-lock.json packages/server-sdk/
COPY packages/server-sdk/src packages/server-sdk/src
COPY packages/server-sdk/tsconfig.json packages/server-sdk/
RUN npm ci --prefix packages/sdk \
  && npm run build --prefix packages/sdk \
  && npm ci --prefix packages/server-sdk \
  && npm run build --prefix packages/server-sdk

COPY examples/turn-based-game/package.json examples/turn-based-game/package-lock.json \
  examples/turn-based-game/
COPY examples/turn-based-game/src examples/turn-based-game/src
COPY examples/turn-based-game/tsconfig.json examples/turn-based-game/vite.config.ts \
  examples/turn-based-game/
RUN npm ci --prefix examples/turn-based-game \
  && cd examples/turn-based-game \
  && npx tsc -p tsconfig.json

FROM node:24-alpine AS runtime

ENV NODE_ENV=production
WORKDIR /app/examples/turn-based-game

COPY --from=build /app/examples/turn-based-game/package.json ./
COPY --from=build /app/examples/turn-based-game/dist ./dist
COPY --from=build /app/examples/turn-based-game/node_modules/@themongolz \
  ./node_modules/@themongolz
COPY --from=build /app/packages/sdk/package.json /app/packages/sdk/
COPY --from=build /app/packages/sdk/dist /app/packages/sdk/dist
COPY --from=build /app/packages/server-sdk/package.json /app/packages/server-sdk/
COPY --from=build /app/packages/server-sdk/dist /app/packages/server-sdk/dist

USER node
EXPOSE 7777/tcp

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.GAME_SERVER_PORT||7777)+'/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "dist/server-runtime.js"]
