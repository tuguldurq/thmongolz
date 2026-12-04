CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Authoritative DDL is generated from prisma/schema.prisma.
-- This baseline creates only foundational objects that Phase 1 services depend on.
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "StudioRole" AS ENUM ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER');
CREATE TYPE "GameStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'SUSPENDED', 'ARCHIVED');
CREATE TYPE "VersionStatus" AS ENUM ('DRAFT', 'VALIDATED', 'PUBLISHED', 'ROLLED_BACK', 'REJECTED');
CREATE TYPE "ServerMode" AS ENUM ('PLATFORM_HOSTED', 'EXTERNAL');
CREATE TYPE "SessionStatus" AS ENUM ('PENDING', 'ACTIVE', 'COMPLETED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "AuditOutcome" AS ENUM ('SUCCEEDED', 'FAILED', 'DENIED');

CREATE TABLE "accounts" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL UNIQUE,
  "password_hash" TEXT,
  "username" TEXT NOT NULL UNIQUE,
  "display_name" TEXT NOT NULL,
  "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
  "email_verified_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "accounts_status_created_at_idx" ON "accounts" ("status", "created_at");

CREATE TABLE "studios" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE "studio_memberships" (
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "studio_id" UUID NOT NULL REFERENCES "studios"("id") ON DELETE CASCADE,
  "role" "StudioRole" NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("account_id", "studio_id")
);
CREATE INDEX "studio_memberships_studio_id_role_idx" ON "studio_memberships" ("studio_id", "role");

CREATE TABLE "regions" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "countries" TEXT[] NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "games" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "studio_id" UUID NOT NULL REFERENCES "studios"("id") ON DELETE RESTRICT,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" "GameStatus" NOT NULL DEFAULT 'DRAFT',
  "server_mode" "ServerMode" NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  UNIQUE ("studio_id", "slug")
);
CREATE INDEX "games_status_updated_at_idx" ON "games" ("status", "updated_at");

CREATE TABLE "game_regions" (
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE CASCADE,
  "region_id" TEXT NOT NULL REFERENCES "regions"("id") ON DELETE RESTRICT,
  PRIMARY KEY ("game_id", "region_id")
);
CREATE INDEX "game_regions_region_id_game_id_idx" ON "game_regions" ("region_id", "game_id");

CREATE TABLE "game_versions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "version" TEXT NOT NULL,
  "status" "VersionStatus" NOT NULL DEFAULT 'DRAFT',
  "manifest_hash" TEXT NOT NULL,
  "manifest" JSONB NOT NULL,
  "published_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("game_id", "version")
);
CREATE INDEX "game_versions_game_id_status_idx" ON "game_versions" ("game_id", "status");

CREATE TABLE "server_registrations" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "region_id" TEXT NOT NULL REFERENCES "regions"("id") ON DELETE RESTRICT,
  "mode" "ServerMode" NOT NULL,
  "endpoint" TEXT NOT NULL,
  "capability_token_hash" TEXT NOT NULL UNIQUE,
  "last_health_at" TIMESTAMPTZ(3),
  "healthy" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "server_registrations_game_id_region_id_healthy_idx"
  ON "server_registrations" ("game_id", "region_id", "healthy");

CREATE TABLE "game_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "server_id" UUID REFERENCES "server_registrations"("id") ON DELETE SET NULL,
  "region_id" TEXT,
  "status" "SessionStatus" NOT NULL DEFAULT 'PENDING',
  "token_hash" TEXT NOT NULL UNIQUE,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "connected_at" TIMESTAMPTZ(3),
  "ended_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "game_sessions_account_id_created_at_idx" ON "game_sessions" ("account_id", "created_at");
CREATE INDEX "game_sessions_server_id_status_idx" ON "game_sessions" ("server_id", "status");
CREATE INDEX "game_sessions_expires_at_idx" ON "game_sessions" ("expires_at");

CREATE TABLE "audit_events" (
  "id" BIGSERIAL PRIMARY KEY,
  "actor_account_id" UUID REFERENCES "accounts"("id") ON DELETE SET NULL,
  "studio_id" UUID REFERENCES "studios"("id") ON DELETE SET NULL,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "outcome" "AuditOutcome" NOT NULL,
  "request_id" TEXT NOT NULL,
  "ip_hash" TEXT,
  "metadata" JSONB NOT NULL,
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "audit_events_studio_id_occurred_at_idx"
  ON "audit_events" ("studio_id", "occurred_at" DESC);
CREATE INDEX "audit_events_actor_account_id_occurred_at_idx"
  ON "audit_events" ("actor_account_id", "occurred_at" DESC);
CREATE INDEX "audit_events_resource_type_resource_id_idx"
  ON "audit_events" ("resource_type", "resource_id");

REVOKE ALL ON "audit_events" FROM PUBLIC;
CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events are append-only';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER audit_events_append_only
BEFORE UPDATE OR DELETE ON "audit_events"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
