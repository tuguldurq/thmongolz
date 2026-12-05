import { Account, AuthSession, Lobby, MatchmakingTicket, SessionCredentials } from './types.js';
import { ThemongolzApiError } from './errors.js';
import { RealtimeClient, WebSocketFactory } from './realtime.js';

export interface ThemongolzClientOptions {
  baseUrl: string;
  accessToken?: string;
  refreshToken?: string;
  fetch?: typeof globalThis.fetch;
  websocketFactory?: WebSocketFactory;
  onTokenRefreshed?: (session: AuthSession) => void;
}

interface ApiProblem {
  detail?: string;
  code?: string;
  traceId?: string;
}

export class ThemongolzClient {
  private accessToken: string | undefined;
  private refreshToken: string | undefined;
  private readonly fetch: typeof globalThis.fetch;
  private readonly baseUrl: string;
  private readonly websocketFactory: WebSocketFactory | undefined;
  private readonly onTokenRefreshed: ((session: AuthSession) => void) | undefined;

  constructor(options: ThemongolzClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.accessToken = options.accessToken;
    this.refreshToken = options.refreshToken;
    this.fetch = options.fetch ?? globalThis.fetch;
    this.websocketFactory = options.websocketFactory;
    this.onTokenRefreshed = options.onTokenRefreshed;
  }

  async register(input: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }): Promise<{ account: Account; session: AuthSession }> {
    const result = await this.request<{ account: Account; tokens: AuthSession }>(
      '/auth/register',
      { method: 'POST', body: input },
      false,
    );
    this.setSession(result.tokens);
    return { account: result.account, session: result.tokens };
  }

  async login(email: string, password: string): Promise<AuthSession> {
    const session = await this.request<AuthSession>(
      '/auth/login',
      { method: 'POST', body: { email, password } },
      false,
    );
    this.setSession(session);
    return session;
  }

  async logout(): Promise<void> {
    if (this.refreshToken) {
      await this.request<void>('/auth/logout', {
        method: 'POST',
        body: { refreshToken: this.refreshToken },
      });
    }
    this.accessToken = undefined;
    this.refreshToken = undefined;
  }

  async me(): Promise<Account> {
    return this.request<Account>('/auth/me');
  }

  setSession(session: AuthSession): void {
    this.accessToken = session.accessToken;
    this.refreshToken = session.refreshToken;
  }

  async createLobby(input: {
    gameId: string;
    gameVersionId: string;
    regionId: string;
    visibility: 'PUBLIC' | 'PRIVATE';
    maxPlayers: number;
  }): Promise<Lobby> {
    return this.request<Lobby>('/lobbies', { method: 'POST', body: input });
  }

  listLobbies(gameId: string, regionId: string): Promise<Lobby[]> {
    return this.request<Lobby[]>(
      `/lobbies?gameId=${encodeURIComponent(gameId)}&regionId=${encodeURIComponent(regionId)}`,
    );
  }

  lobby(lobbyId: string): Promise<Lobby> {
    return this.request<Lobby>(`/lobbies/${lobbyId}`);
  }

  joinLobby(lobbyId: string, inviteCode?: string): Promise<Lobby> {
    return this.request<Lobby>(`/lobbies/${lobbyId}/members`, {
      method: 'POST',
      body: inviteCode ? { inviteCode } : {},
    });
  }

  setReady(lobbyId: string, ready: boolean): Promise<Lobby> {
    return this.request<Lobby>(`/lobbies/${lobbyId}/members/me`, {
      method: 'PATCH',
      body: { ready },
    });
  }

  leaveLobby(lobbyId: string): Promise<void> {
    return this.request<void>(`/lobbies/${lobbyId}/members/me`, { method: 'DELETE' });
  }

  enqueue(lobbyId: string): Promise<MatchmakingTicket> {
    return this.request<MatchmakingTicket>('/matchmaking/tickets', {
      method: 'POST',
      body: { lobbyId },
      idempotencyKey: crypto.randomUUID(),
    });
  }

  matchmakingStatus(ticketId: string): Promise<MatchmakingTicket> {
    return this.request<MatchmakingTicket>(`/matchmaking/tickets/${ticketId}`);
  }

  cancelMatchmaking(ticketId: string): Promise<void> {
    return this.request<void>(`/matchmaking/tickets/${ticketId}`, {
      method: 'DELETE',
      idempotencyKey: crypto.randomUUID(),
    });
  }

  sessionCredentials(sessionId: string): Promise<SessionCredentials> {
    return this.request<SessionCredentials>(`/game-sessions/${sessionId}/credentials`, {
      method: 'POST',
    });
  }

  realtime(): RealtimeClient {
    if (!this.accessToken) throw new Error('A platform access token is required');
    const url = new URL(this.baseUrl.replace(/^http/, 'ws'));
    url.pathname = `${url.pathname}/realtime`;
    url.searchParams.set('token', this.accessToken);
    return new RealtimeClient(url, this.websocketFactory);
  }

  private async request<T>(
    path: string,
    options: { method?: string; body?: unknown; idempotencyKey?: string } = {},
    authenticated = true,
    retried = false,
  ): Promise<T> {
    const headers = new Headers({ 'content-type': 'application/json' });
    if (authenticated && this.accessToken)
      headers.set('authorization', `Bearer ${this.accessToken}`);
    if (options.idempotencyKey) headers.set('idempotency-key', options.idempotencyKey);
    const init: RequestInit = {
      method: options.method ?? 'GET',
      headers,
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    const response = await this.fetch(`${this.baseUrl}${path}`, init);
    if (response.status === 401 && authenticated && !retried && this.refreshToken) {
      await this.refresh();
      return this.request<T>(path, options, authenticated, true);
    }
    if (!response.ok) {
      const problem = (await response.json().catch(() => ({}))) as ApiProblem;
      throw new ThemongolzApiError(
        problem.detail ?? 'The request could not be completed',
        response.status,
        problem.code,
        problem.traceId,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  private async refresh(): Promise<void> {
    if (!this.refreshToken) throw new Error('A refresh token is required');
    const session = await this.request<AuthSession>(
      '/auth/refresh',
      { method: 'POST', body: { refreshToken: this.refreshToken } },
      false,
    );
    this.setSession(session);
    this.onTokenRefreshed?.(session);
  }
}
