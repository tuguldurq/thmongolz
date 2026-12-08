import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { ThemongolzServer } from '@themongolz/server-sdk';
import { ReferenceServer } from './server.js';

interface ServerRuntimeOptions {
  apiBaseUrl: string;
  serverId: string;
  capabilitySecret: string;
  port: number;
  heartbeatIntervalSeconds: number;
}

const required = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
};

const positiveInteger = (name: string, fallback: number): number => {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
};

const options: ServerRuntimeOptions = {
  apiBaseUrl: required('API_URL'),
  serverId: required('SERVER_ID'),
  capabilitySecret: required('SERVER_CAPABILITY'),
  port: positiveInteger('GAME_SERVER_PORT', 7777),
  heartbeatIntervalSeconds: positiveInteger('GAME_HEALTH_INTERVAL_SECONDS', 90),
};

const platform = new ThemongolzServer({
  apiBaseUrl: options.apiBaseUrl,
  serverId: options.serverId,
  capabilitySecret: options.capabilitySecret,
  heartbeatIntervalSeconds: options.heartbeatIntervalSeconds,
});
const gameServer = new ReferenceServer(platform);

const respond = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
};

const readJson = async (request: IncomingMessage): Promise<Record<string, unknown>> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 16_384) throw new Error('Request body is too large');
    chunks.push(buffer);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('JSON body must be an object');
    }
    return value as Record<string, unknown>;
  } catch {
    throw new Error('Request body must be valid JSON');
  }
};

const stringValue = (body: Record<string, unknown>, name: string): string => {
  const value = body[name];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${name} is required`);
  return value;
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (request.method === 'GET' && url.pathname === '/health') {
      respond(response, 200, { status: 'ready', ...gameServer.metrics() });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/sessions/accept') {
      const body = await readJson(request);
      const sessionId = await gameServer.accept({ credential: stringValue(body, 'credential') });
      respond(response, 200, { sessionId });
      return;
    }

    const stateMatch = url.pathname.match(/^\/sessions\/([^/]+)$/);
    if (request.method === 'GET' && stateMatch) {
      respond(response, 200, gameServer.snapshot(decodeURIComponent(stateMatch[1])));
      return;
    }

    const moveMatch = url.pathname.match(/^\/sessions\/([^/]+)\/moves$/);
    if (request.method === 'POST' && moveMatch) {
      const body = await readJson(request);
      const distance = body.distance;
      if (typeof distance !== 'number') throw new Error('distance is required');
      const state = gameServer.move(
        decodeURIComponent(moveMatch[1]),
        stringValue(body, 'accountId'),
        distance,
      );
      respond(response, 200, state);
      return;
    }

    respond(response, 404, { error: 'Not found' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    respond(response, 400, { error: message });
  }
});

let stopping = false;
const stop = (signal: string): void => {
  if (stopping) return;
  stopping = true;
  console.log(`Received ${signal}; stopping game server`);
  platform.stopHeartbeat();
  server.close((error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
  });
};

process.once('SIGTERM', () => stop('SIGTERM'));
process.once('SIGINT', () => stop('SIGINT'));

server.listen(options.port, '0.0.0.0', () => {
  console.log(`Game server listening on port ${options.port}`);
  platform.startHeartbeat(() => ({
    ...gameServer.metrics(),
    memoryBytes: process.memoryUsage().rss,
  }));
});
