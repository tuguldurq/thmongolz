export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface Account {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}

export interface Lobby {
  id: string;
  gameId: string;
  gameVersionId: string;
  ownerAccountId: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  status: 'OPEN' | 'MATCHING' | 'ALLOCATING' | 'ACTIVE' | 'CLOSED';
  regionId: string;
  maxPlayers: number;
  inviteCode: string | null;
  createdAt: string;
  playerCount?: number;
  members?: LobbyMember[];
}

export interface LobbyMember {
  accountId: string;
  username: string;
  displayName: string;
  status: 'READY' | 'NOT_READY' | 'LEFT';
  joinedAt: string;
}

export interface MatchmakingTicket {
  ticketId: string;
  lobbyId: string;
  status: 'QUEUED' | 'MATCHED' | 'CANCELLED' | 'EXPIRED';
  expiresAt: string;
  sessionId: string | null;
}

export interface SessionCredentials {
  sessionId: string;
  matchId: string | null;
  token: string;
  expiresIn: number;
  endpoint: string;
}

export interface RealtimeEnvelope<T = unknown> {
  specVersion: 1;
  type: string;
  id: string;
  occurredAt: string;
  sequence: number;
  sessionId: string;
  accountId: string;
  data: T;
}

export type PresenceState = 'online' | 'reconnecting' | 'offline';
export type EventHandler<T = unknown> = (event: RealtimeEnvelope<T>) => void;
