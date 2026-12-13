export interface Account {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: string;
}

export interface Studio {
  id: string;
  slug: string;
  name: string;
  role: 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'VIEWER';
  createdAt: string;
}

export interface Game {
  id: string;
  studioId?: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  serverMode: string;
  category: string | null;
  tags: string[];
  publishedVersionId: string | null;
  publishedVersion?: { id?: string; version: string; platforms: string[] } | null;
  createdAt: string;
  updatedAt: string;
}

export interface GameVersion {
  id: string;
  gameId: string;
  version: string;
  status: string;
  changelog: string | null;
  scanStatus: 'PENDING' | 'CLEAN' | 'SUSPICIOUS' | 'REJECTED' | 'FAILED';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvalNote: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface ApiProblem {
  status: number;
  code: string;
  detail: string;
  traceId: string;
}
