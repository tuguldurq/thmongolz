import { EventHandler, PresenceState, RealtimeEnvelope } from './types.js';

export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  send(data: string): void;
  close(): void;
}

export type WebSocketFactory = (url: URL) => WebSocketLike;

export class RealtimeClient {
  private socket?: WebSocketLike;
  private subscribedSession?: string;
  private readonly handlers = new Map<string, Set<EventHandler>>();
  private presenceListeners = new Set<(state: PresenceState) => void>();
  private heartbeat?: ReturnType<typeof setInterval>;
  private closedByCaller = false;
  private reconnectAttempts = 0;

  constructor(
    private readonly url: URL,
    private readonly websocketFactory?: WebSocketFactory,
  ) {}

  async connect(): Promise<void> {
    this.closedByCaller = false;
    await new Promise<void>((resolve, reject) => {
      const socket = this.websocketFactory?.(this.url) ?? this.defaultSocket(this.url);
      this.socket = socket;
      socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.setPresence('online');
        resolve();
      };
      socket.onerror = reject;
      socket.onclose = () => {
        this.setPresence('reconnecting');
        this.stopHeartbeat();
        if (!this.closedByCaller) this.scheduleReconnect();
      };
      socket.onmessage = ({ data }) => this.receive(data);
    });
  }

  subscribe(sessionId: string): void {
    this.subscribedSession = sessionId;
    this.send('session.subscribe', { sessionId });
  }

  publish(type: string, data: unknown): void {
    if (!this.subscribedSession) throw new Error('Subscribe to a game session first');
    this.send('session.event', { sessionId: this.subscribedSession, type, data });
  }

  on<T = unknown>(type: string, handler: EventHandler<T>): () => void {
    const listeners = (this.handlers.get(type) ?? new Set()) as Set<EventHandler<unknown>>;
    listeners.add(handler as EventHandler);
    this.handlers.set(type, listeners);
    return () => listeners.delete(handler as EventHandler);
  }

  onPresence(handler: (state: PresenceState) => void): () => void {
    this.presenceListeners.add(handler);
    handler(this.socket?.readyState === 1 ? 'online' : 'offline');
    return () => this.presenceListeners.delete(handler);
  }

  close(): void {
    this.closedByCaller = true;
    this.stopHeartbeat();
    this.socket?.close();
    this.setPresence('offline');
  }

  private receive(raw: string): void {
    const payload = JSON.parse(raw) as Partial<RealtimeEnvelope>;
    if (payload.type === 'connection.ready') this.startHeartbeat();
    if (payload.type === 'session.subscribed' && this.subscribedSession) {
      this.setPresence('online');
    }
    if (!payload.type) return;
    for (const handler of this.handlers.get(payload.type) ?? []) {
      handler(payload as RealtimeEnvelope);
    }
  }

  private send(event: string, data: unknown): void {
    if (!this.socket || this.socket.readyState !== 1) {
      throw new Error('Realtime client is not connected');
    }
    this.socket.send(JSON.stringify({ event, data }));
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeat = setInterval(() => {
      if (this.subscribedSession && this.socket?.readyState === 1) {
        this.send('session.heartbeat', {});
      }
    }, 20_000);
    this.heartbeat.unref();
  }

  private stopHeartbeat(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    delete this.heartbeat;
  }

  private scheduleReconnect(): void {
    const delay = Math.min(1_000 * 2 ** this.reconnectAttempts, 30_000);
    this.reconnectAttempts += 1;
    setTimeout(() => {
      void this.connect()
        .then(() => {
          if (this.subscribedSession) this.subscribe(this.subscribedSession);
        })
        .catch(() => this.scheduleReconnect());
    }, delay).unref();
  }

  private setPresence(state: PresenceState): void {
    for (const listener of this.presenceListeners) listener(state);
  }

  private defaultSocket(url: URL): WebSocketLike {
    if (typeof globalThis.WebSocket !== 'undefined') {
      return new globalThis.WebSocket(url) as unknown as WebSocketLike;
    }
    throw new Error('Provide websocketFactory in Node.js environments');
  }
}
