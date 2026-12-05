import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer as WebSocketServerDecorator,
} from '@nestjs/websockets';
import { IncomingMessage } from 'node:http';
import { WebSocket, WebSocketServer as WsServer } from 'ws';
import { TokenService } from '../auth/token.service';
import { RedisCoordinationService } from './redis-coordination.service';
import { RealtimeEnvelope, RealtimeService } from './realtime.service';

interface ClientState {
  accountId: string;
  sessionId: string | null;
  alive: boolean;
}

interface SubscribePayload {
  sessionId: string;
}

interface PublishPayload {
  sessionId: string;
  type: string;
  data: unknown;
}

@WebSocketGateway({ path: '/api/v1/realtime' })
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  @WebSocketServerDecorator()
  server!: WsServer;

  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly clients = new WeakMap<WebSocket, ClientState>();
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private readonly subscribedSessions = new Set<string>();

  constructor(
    private readonly tokens: TokenService,
    private readonly realtime: RealtimeService,
    private readonly coordination: RedisCoordinationService,
  ) {}

  onModuleInit(): void {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.server.clients) {
        const state = this.clients.get(client);
        if (!state) continue;
        if (!state.alive) {
          client.terminate();
          continue;
        }

        state.alive = false;
        client.ping();
      }
    }, 30_000);
    this.heartbeatTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
  }

  async handleConnection(client: WebSocket, request: IncomingMessage): Promise<void> {
    try {
      const url = new URL(request.url ?? '/', 'ws://localhost');
      const token = url.searchParams.get('token');
      if (!token) {
        client.close(4401, 'Access token is required');
        return;
      }
      const principal = await this.tokens.verifyAccessToken(token);
      this.clients.set(client, { accountId: principal.accountId, sessionId: null, alive: true });
      client.on('pong', () => {
        const state = this.clients.get(client);
        if (state) state.alive = true;
      });
      this.send(client, {
        specVersion: 1,
        type: 'connection.ready',
        id: crypto.randomUUID(),
        occurredAt: new Date().toISOString(),
        data: { accountId: principal.accountId },
      });
    } catch {
      client.close(4401, 'Access token is invalid');
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.clients.delete(client);
  }

  @SubscribeMessage('session.subscribe')
  async subscribe(client: WebSocket, payload: unknown): Promise<unknown> {
    const state = this.requireClient(client);
    if (!this.isSubscribePayload(payload)) {
      return { specVersion: 1, type: 'session.error', data: { code: 'INVALID_PAYLOAD' } };
    }
    await this.realtime.authorizeSession(payload.sessionId, state.accountId);
    state.sessionId = payload.sessionId;
    await this.ensureSubscription(payload.sessionId);
    await this.realtime.heartbeat(payload.sessionId, state.accountId);
    return {
      specVersion: 1,
      type: 'session.subscribed',
      data: { sessionId: payload.sessionId },
    };
  }

  @SubscribeMessage('session.event')
  async publish(client: WebSocket, payload: unknown): Promise<unknown> {
    const state = this.requireClient(client);
    if (!this.isPublishPayload(payload) || state.sessionId !== payload.sessionId) {
      return { specVersion: 1, type: 'session.error', data: { code: 'INVALID_SESSION' } };
    }
    if (!/^(player|turn|game)\.[a-z0-9_.-]{1,64}$/.test(payload.type)) {
      return { specVersion: 1, type: 'session.error', data: { code: 'INVALID_EVENT_TYPE' } };
    }
    return this.realtime.publish(payload.sessionId, state.accountId, payload.type, payload.data);
  }

  @SubscribeMessage('session.heartbeat')
  async heartbeat(client: WebSocket): Promise<unknown> {
    const state = this.requireClient(client);
    if (!state.sessionId) {
      return { specVersion: 1, type: 'session.error', data: { code: 'NOT_SUBSCRIBED' } };
    }
    state.alive = true;
    await this.realtime.heartbeat(state.sessionId, state.accountId);
    return { specVersion: 1, type: 'session.heartbeat.ack', data: { sessionId: state.sessionId } };
  }

  private async ensureSubscription(sessionId: string): Promise<void> {
    if (this.subscribedSessions.has(sessionId)) return;
    this.subscribedSessions.add(sessionId);
    await this.coordination.subscribe(sessionId, (payload) => {
      if (!this.isRealtimeEnvelope(payload)) return;
      for (const client of this.server.clients) {
        if (
          client.readyState === WebSocket.OPEN &&
          this.clients.get(client)?.sessionId === sessionId
        ) {
          this.send(client, payload);
        }
      }
    });
  }

  private requireClient(client: WebSocket): ClientState {
    const state = this.clients.get(client);
    if (!state) throw new Error('WebSocket client is not authenticated');
    return state;
  }

  private send(client: WebSocket, payload: unknown): void {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(payload));
  }

  private isSubscribePayload(payload: unknown): payload is SubscribePayload {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as Record<string, unknown>).sessionId === 'string'
    );
  }

  private isPublishPayload(payload: unknown): payload is PublishPayload {
    const record = payload as Record<string, unknown> | null;
    return (
      typeof record === 'object' &&
      record !== null &&
      typeof record.sessionId === 'string' &&
      typeof record.type === 'string' &&
      'data' in record
    );
  }

  private isRealtimeEnvelope(payload: unknown): payload is RealtimeEnvelope {
    const record = payload as Record<string, unknown> | null;
    return (
      typeof record === 'object' &&
      record !== null &&
      record.specVersion === 1 &&
      typeof record.sessionId === 'string'
    );
  }
}
