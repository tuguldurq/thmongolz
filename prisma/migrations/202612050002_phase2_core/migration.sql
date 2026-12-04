CREATE TYPE "PlatformRole" AS ENUM ('PLATFORM_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_ADMIN');
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED');
CREATE TYPE "PackageScanStatus" AS ENUM ('PENDING', 'CLEAN', 'SUSPICIOUS', 'REJECTED', 'FAILED');
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "account_platform_roles" (
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "role" "PlatformRole" NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("account_id", "role")
);
ALTER TABLE "accounts" ADD COLUMN "avatar_url" TEXT;

CREATE TABLE "refresh_tokens" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "token_hash" TEXT NOT NULL UNIQUE,
  "family_id" UUID NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "revoked_at" TIMESTAMPTZ(3),
  "replaced_by_id" UUID REFERENCES "refresh_tokens"("id") ON DELETE SET NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "refresh_tokens_account_id_revoked_at_idx"
  ON "refresh_tokens" ("account_id", "revoked_at");
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens" ("expires_at");

CREATE TABLE "account_action_tokens" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "purpose" TEXT NOT NULL CHECK ("purpose" IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET')),
  "token_hash" TEXT NOT NULL UNIQUE,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "consumed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "account_action_tokens_account_id_purpose_consumed_at_idx"
  ON "account_action_tokens" ("account_id", "purpose", "consumed_at");

CREATE TABLE "notification_outbox" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "kind" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "available_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processed_at" TIMESTAMPTZ(3),
  "attempts" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX "notification_outbox_pending_idx"
  ON "notification_outbox" ("available_at", "id") WHERE "processed_at" IS NULL;

CREATE TABLE "idempotency_records" (
  "actor_account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "endpoint" TEXT NOT NULL,
  "idempotency_key" TEXT NOT NULL,
  "request_hash" TEXT NOT NULL,
  "status" TEXT NOT NULL CHECK ("status" IN ('PROCESSING', 'COMPLETED')),
  "response" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  PRIMARY KEY ("actor_account_id", "endpoint", "idempotency_key")
);
CREATE INDEX "idempotency_records_expires_at_idx" ON "idempotency_records" ("expires_at");

CREATE TABLE "studio_invitations" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "studio_id" UUID NOT NULL REFERENCES "studios"("id") ON DELETE CASCADE,
  "email" TEXT NOT NULL,
  "role" "StudioRole" NOT NULL CHECK ("role" <> 'OWNER'),
  "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
  "token_hash" TEXT NOT NULL UNIQUE,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "invited_by_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "responded_at" TIMESTAMPTZ(3),
  UNIQUE ("studio_id", "email")
);
CREATE INDEX "studio_invitations_email_status_idx" ON "studio_invitations" ("email", "status");

ALTER TABLE "games"
  ADD COLUMN "category" TEXT,
  ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "suspended_reason" TEXT,
  ADD COLUMN "published_version_id" UUID REFERENCES "game_versions"("id") ON DELETE SET NULL;

ALTER TABLE "game_versions"
  ADD COLUMN "changelog" TEXT,
  ADD COLUMN "package_key" TEXT,
  ADD COLUMN "package_size_bytes" BIGINT,
  ADD COLUMN "package_sha256" TEXT,
  ADD COLUMN "scan_status" "PackageScanStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "scan_details" JSONB,
  ADD COLUMN "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "approval_note" TEXT;

ALTER TABLE "game_versions"
  ADD CONSTRAINT "game_versions_clean_package_required"
  CHECK ("status" <> 'PUBLISHED' OR "scan_status" = 'CLEAN');

CREATE INDEX "games_catalog_search_idx" ON "games" ("status", "category", "updated_at" DESC);
CREATE INDEX "game_versions_publishing_idx"
  ON "game_versions" ("approval_status", "scan_status", "created_at");
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE INDEX "games_catalog_text_idx" ON "games"
  USING GIN ("title" gin_trgm_ops, "slug" gin_trgm_ops);
