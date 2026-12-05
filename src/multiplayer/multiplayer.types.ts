export type LobbyVisibility = 'PUBLIC' | 'PRIVATE';
export type LobbyStatus = 'OPEN' | 'MATCHING' | 'ALLOCATING' | 'ACTIVE' | 'CLOSED';
export type MatchmakingStatus = 'QUEUED' | 'MATCHED' | 'CANCELLED' | 'EXPIRED';
export type ServerLifecycleStatus = 'PROVISIONING' | 'HEALTHY' | 'DRAINING' | 'STOPPED' | 'FAILED';

export interface RegionPayload {
  id: string;
  name: string;
  enabled: boolean;
  countries: string[];
}

export interface SessionCredential {
  token: string;
  expiresIn: number;
  audience: string;
  sessionId: string;
}
