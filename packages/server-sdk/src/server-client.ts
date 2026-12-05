export interface ServerSdkOptions {
  apiBaseUrl: string;
  serverId: string;
  capabilitySecret: string;
  fetch?: typeof globalThis.fetch;
  heartbeatIntervalSeconds?: number;
}

export interface ServerHeartbeat {
  activeSessions: number;
  playerCount: number;
  cpuPercent?: number;
  memoryBytes?: number;
  bandwidthBytes?: number;
  incidentNonce?: string;
}

export interface SessionIdentity {
  active: true;
  accountId: string;
  gameId: string;
  versionId: string;
  sessionId: string;
  regionId: string;
  serverId: string;
  jti: string;
}

export class ThemongolzServer {
  private readonly baseUrl: string;
  private readonly request: typeof globalThis.fetch;
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private heartbeatProvider?: () => ServerHeartbeat | Promise<ServerHeartbeat>;
  private readonly options: ServerSdkOptions;

  constructor(options: ServerSdkOptions) {
    this.options = options;
    this.baseUrl = options.apiBaseUrl.replace(/\/$/, '');
    this.request = options.fetch ?? globalThis.fetch;
  }

  async introspect(token: string): Promise<SessionIdentity> {
    const response = await this.request(
      `${this.baseUrl}/servers/${this.options.serverId}/sessions/introspect`,
      {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ token }),
      },
    );
    if (!response.ok) {
      throw new Error(`Session credential rejected (${String(response.status)})`);
    }
    return (await response.json()) as SessionIdentity;
  }

  async heartbeat(health: ServerHeartbeat): Promise<void> {
    const response = await this.request(
      `${this.baseUrl}/servers/${this.options.serverId}/heartbeat`,
      {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(health),
      },
    );
    if (!response.ok) {
      throw new Error(`Server heartbeat rejected (${String(response.status)})`);
    }
  }

  startHeartbeat(
    provider: () => ServerHeartbeat | Promise<ServerHeartbeat>,
    onError: (error: unknown) => void = console.error,
  ): void {
    this.stopHeartbeat();
    this.heartbeatProvider = provider;
    const send = async () => {
      try {
        if (this.heartbeatProvider) await this.heartbeat(await this.heartbeatProvider());
      } catch (error) {
        onError(error);
      }
    };
    void send();
    this.heartbeatTimer = setInterval(
      () => void send(),
      (this.options.heartbeatIntervalSeconds ?? 90) * 1_000,
    );
    this.heartbeatTimer.unref();
  }

  stopHeartbeat(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    delete this.heartbeatTimer;
    delete this.heartbeatProvider;
  }

  private headers(): HeadersInit {
    return {
      'content-type': 'application/json',
      authorization: `Bearer ${this.options.capabilitySecret}`,
    };
  }
}
