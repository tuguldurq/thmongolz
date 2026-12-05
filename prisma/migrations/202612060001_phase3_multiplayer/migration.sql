CREATE TYPE "LobbyVisibility" AS ENUM ('PUBLIC', 'PRIVATE');
CREATE TYPE "LobbyStatus" AS ENUM ('OPEN', 'MATCHING', 'ALLOCATING', 'ACTIVE', 'CLOSED');
CREATE TYPE "LobbyMemberStatus" AS ENUM ('READY', 'NOT_READY', 'LEFT');
CREATE TYPE "MatchmakingStatus" AS ENUM ('QUEUED', 'MATCHED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "ServerLifecycleStatus" AS ENUM ('PROVISIONING', 'HEALTHY', 'DRAINING', 'STOPPED', 'FAILED');

ALTER TABLE "server_registrations"
  ADD COLUMN "game_version_id" UUID REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  ADD COLUMN "capabilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "max_players" INTEGER NOT NULL DEFAULT 64 CHECK ("max_players" BETWEEN 1 AND 500),
  ADD COLUMN "active_players" INTEGER NOT NULL DEFAULT 0 CHECK ("active_players" >= 0),
  ADD COLUMN "health_interval_seconds" INTEGER NOT NULL DEFAULT 90,
  ADD COLUMN "lifecycle_status" "ServerLifecycleStatus" NOT NULL DEFAULT 'PROVISIONING',
  ADD COLUMN "callback_url" TEXT,
  ADD COLUMN "last_health_payload" JSONB;

ALTER TABLE "game_sessions"
  ADD COLUMN "lobby_id" UUID,
  ADD COLUMN "match_id" UUID,
  ADD COLUMN "credential_jti" TEXT UNIQUE,
  ADD COLUMN "credential_consumed_at" TIMESTAMPTZ(3),
  ADD COLUMN "realtime_sequence" BIGINT NOT NULL DEFAULT 0;

CREATE TABLE "lobbies" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "owner_account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "visibility" "LobbyVisibility" NOT NULL,
  "status" "LobbyStatus" NOT NULL DEFAULT 'OPEN',
  "region_id" TEXT NOT NULL REFERENCES "regions"("id") ON DELETE RESTRICT,
  "invite_code_hash" TEXT,
  "max_players" INTEGER NOT NULL CHECK ("max_players" BETWEEN 1 AND 500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closed_at" TIMESTAMPTZ(3)
);
CREATE INDEX "lobbies_allocation_idx"
  ON "lobbies" ("game_id", "game_version_id", "region_id", "status", "visibility");

CREATE TABLE "lobby_members" (
  "lobby_id" UUID NOT NULL REFERENCES "lobbies"("id") ON DELETE CASCADE,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "status" "LobbyMemberStatus" NOT NULL DEFAULT 'NOT_READY',
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("lobby_id", "account_id")
);
CREATE INDEX "lobby_members_account_status_idx" ON "lobby_members" ("account_id", "status");

CREATE TABLE "matchmaking_tickets" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "lobby_id" UUID NOT NULL REFERENCES "lobbies"("id") ON DELETE CASCADE,
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "region_id" TEXT NOT NULL REFERENCES "regions"("id") ON DELETE RESTRICT,
  "player_count" INTEGER NOT NULL CHECK ("player_count" BETWEEN 1 AND 500),
  "status" "MatchmakingStatus" NOT NULL DEFAULT 'QUEUED',
  "enqueue_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "matched_at" TIMESTAMPTZ(3),
  "match_id" UUID,
  "cancelled_at" TIMESTAMPTZ(3)
);
CREATE INDEX "matchmaking_tickets_queue_idx"
  ON "matchmaking_tickets" ("game_id", "game_version_id", "region_id", "status", "enqueue_at");
CREATE INDEX "matchmaking_tickets_expiry_idx"
  ON "matchmaking_tickets" ("status", "expires_at");

CREATE TABLE "session_participants" (
  "session_id" UUID NOT NULL REFERENCES "game_sessions"("id") ON DELETE CASCADE,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "connected_at" TIMESTAMPTZ(3),
  "disconnected_at" TIMESTAMPTZ(3),
  "last_heartbeat_at" TIMESTAMPTZ(3),
  PRIMARY KEY ("session_id", "account_id")
);
CREATE INDEX "session_participants_account_idx"
  ON "session_participants" ("account_id", "connected_at");

CREATE TABLE "realtime_messages" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "session_id" UUID NOT NULL REFERENCES "game_sessions"("id") ON DELETE CASCADE,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "sequence" BIGINT NOT NULL,
  "event_type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("session_id", "sequence")
);
CREATE INDEX "realtime_messages_session_created_idx"
  ON "realtime_messages" ("session_id", "created_at");

CREATE TABLE "server_health_events" (
  "id" BIGSERIAL PRIMARY KEY,
  "server_id" UUID NOT NULL REFERENCES "server_registrations"("id") ON DELETE CASCADE,
  "active_sessions" INTEGER NOT NULL,
  "player_count" INTEGER NOT NULL,
  "cpu_percent" NUMERIC(5,2),
  "memory_bytes" BIGINT,
  "incident_nonce" TEXT,
  "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "server_health_events_server_received_idx"
  ON "server_health_events" ("server_id", "received_at" DESC);

ALTER TABLE "game_sessions"
  ADD CONSTRAINT "game_sessions_lobby_fk"
  FOREIGN KEY ("lobby_id") REFERENCES "lobbies"("id") ON DELETE SET NULL;
CREATE INDEX "game_sessions_match_status_idx"
  ON "game_sessions" ("match_id", "status");
CREATE INDEX "server_registrations_allocation_idx"
  ON "server_registrations" ("game_id", "game_version_id", "region_id", "healthy", "active_players");
