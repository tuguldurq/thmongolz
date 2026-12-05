CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');
CREATE TYPE "HostingServerState" AS ENUM (
  'REQUESTED', 'PROVISIONING', 'HEALTHY', 'DRAINING', 'TERMINATING', 'STOPPED', 'FAILED'
);
CREATE TYPE "RuntimeKind" AS ENUM ('BROWSER', 'DOWNLOADABLE');

CREATE TABLE "hosting_plans" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "billing_cycle" "BillingCycle" NOT NULL,
  "monthly_price_cents" INTEGER NOT NULL CHECK ("monthly_price_cents" >= 0),
  "included_cpu_seconds" BIGINT NOT NULL CHECK ("included_cpu_seconds" >= 0),
  "included_memory_mib_seconds" BIGINT NOT NULL CHECK ("included_memory_mib_seconds" >= 0),
  "included_bandwidth_bytes" BIGINT NOT NULL CHECK ("included_bandwidth_bytes" >= 0),
  "included_storage_mib_seconds" BIGINT NOT NULL CHECK ("included_storage_mib_seconds" >= 0),
  "cpu_millicore_second_price" NUMERIC(14,8) NOT NULL CHECK ("cpu_millicore_second_price" >= 0),
  "memory_mib_second_price" NUMERIC(14,8) NOT NULL CHECK ("memory_mib_second_price" >= 0),
  "bandwidth_byte_price" NUMERIC(14,8) NOT NULL CHECK ("bandwidth_byte_price" >= 0),
  "storage_mib_second_price" NUMERIC(14,8) NOT NULL CHECK ("storage_mib_second_price" >= 0),
  "max_platform_servers" INTEGER NOT NULL CHECK ("max_platform_servers" > 0),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "hosting_plans" (
  "id", "name", "billing_cycle", "monthly_price_cents",
  "included_cpu_seconds", "included_memory_mib_seconds",
  "included_bandwidth_bytes", "included_storage_mib_seconds",
  "cpu_millicore_second_price", "memory_mib_second_price",
  "bandwidth_byte_price", "storage_mib_second_price", "max_platform_servers"
) VALUES
  ('free-monthly', 'Free monthly', 'MONTHLY', 0, 3600000, 184320000, 10737418240, 184320000,
   0.00000000, 0.00000000, 0.00000000, 0.00000000, 1),
  ('developer-monthly', 'Developer monthly', 'MONTHLY', 4900, 86400000, 4423680000, 536870912000, 4423680000,
   0.00000002, 0.00000001, 0.00000002, 0.00000001, 10),
  ('developer-annual', 'Developer annual', 'ANNUAL', 47000, 86400000, 4423680000, 536870912000, 4423680000,
   0.00000002, 0.00000001, 0.00000002, 0.00000001, 10);

CREATE TABLE "studio_hosting_subscriptions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "studio_id" UUID NOT NULL UNIQUE REFERENCES "studios"("id") ON DELETE CASCADE,
  "plan_id" TEXT NOT NULL REFERENCES "hosting_plans"("id") ON DELETE RESTRICT,
  "spending_limit_cents" INTEGER NOT NULL DEFAULT 0 CHECK ("spending_limit_cents" >= 0),
  "alert_threshold_percent" INTEGER NOT NULL DEFAULT 80
    CHECK ("alert_threshold_percent" BETWEEN 1 AND 100),
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "game_hosting_policies" (
  "game_id" UUID PRIMARY KEY REFERENCES "games"("id") ON DELETE CASCADE,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "min_instances" INTEGER NOT NULL DEFAULT 0 CHECK ("min_instances" BETWEEN 0 AND 100),
  "max_instances" INTEGER NOT NULL DEFAULT 2 CHECK ("max_instances" BETWEEN 1 AND 100),
  "target_players_per_instance" INTEGER NOT NULL DEFAULT 32 CHECK ("target_players_per_instance" BETWEEN 1 AND 500),
  "scale_up_threshold_percent" INTEGER NOT NULL DEFAULT 75 CHECK ("scale_up_threshold_percent" BETWEEN 1 AND 100),
  "scale_down_idle_seconds" INTEGER NOT NULL DEFAULT 600 CHECK ("scale_down_idle_seconds" BETWEEN 60 AND 86400),
  "max_lifetime_seconds" INTEGER NOT NULL DEFAULT 86400 CHECK ("max_lifetime_seconds" BETWEEN 300 AND 604800),
  "drain_timeout_seconds" INTEGER NOT NULL DEFAULT 300 CHECK ("drain_timeout_seconds" BETWEEN 30 AND 3600),
  "cpu_milli" INTEGER NOT NULL CHECK ("cpu_milli" BETWEEN 100 AND 16000),
  "memory_mib" INTEGER NOT NULL CHECK ("memory_mib" BETWEEN 128 AND 65536),
  "storage_mib" INTEGER NOT NULL CHECK ("storage_mib" BETWEEN 64 AND 65536),
  "max_processes" INTEGER NOT NULL CHECK ("max_processes" BETWEEN 16 AND 4096),
  "egress_allowlist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "enabled_regions" TEXT[] NOT NULL DEFAULT ARRAY['sea-sin-1']::TEXT[],
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("min_instances" <= "max_instances")
);

CREATE TABLE "runtime_launches" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "account_id" UUID REFERENCES "accounts"("id") ON DELETE SET NULL,
  "runtime_kind" "RuntimeKind" NOT NULL,
  "platform" TEXT NOT NULL,
  "launch_token_hash" TEXT UNIQUE,
  "issued_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "runtime_launches_game_version_issued_idx"
  ON "runtime_launches" ("game_version_id", "issued_at" DESC);

CREATE TABLE "hosting_lifecycle_events" (
  "id" BIGSERIAL PRIMARY KEY,
  "server_id" UUID NOT NULL REFERENCES "server_registrations"("id") ON DELETE CASCADE,
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "previous_state" "HostingServerState",
  "next_state" "HostingServerState" NOT NULL,
  "reason" TEXT NOT NULL,
  "actor_account_id" UUID REFERENCES "accounts"("id") ON DELETE SET NULL,
  "request_id" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "hosting_lifecycle_events_server_occurred_idx"
  ON "hosting_lifecycle_events" ("server_id", "occurred_at" DESC);

CREATE TABLE "hosting_usage_measurements" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "server_id" UUID NOT NULL REFERENCES "server_registrations"("id") ON DELETE RESTRICT,
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "studio_id" UUID NOT NULL REFERENCES "studios"("id") ON DELETE RESTRICT,
  "source_event_id" BIGINT NOT NULL UNIQUE,
  "measured_at" TIMESTAMPTZ(3) NOT NULL,
  "interval_seconds" INTEGER NOT NULL CHECK ("interval_seconds" > 0),
  "cpu_millicore_seconds" BIGINT NOT NULL CHECK ("cpu_millicore_seconds" >= 0),
  "memory_mib_seconds" BIGINT NOT NULL CHECK ("memory_mib_seconds" >= 0),
  "storage_mib_seconds" BIGINT NOT NULL CHECK ("storage_mib_seconds" >= 0),
  "bandwidth_bytes" BIGINT NOT NULL CHECK ("bandwidth_bytes" >= 0),
  "active_sessions" INTEGER NOT NULL CHECK ("active_sessions" >= 0),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "hosting_usage_measurements_studio_measured_idx"
  ON "hosting_usage_measurements" ("studio_id", "measured_at" DESC);

ALTER TABLE "server_registrations"
  ADD COLUMN "desired_state" "HostingServerState" NOT NULL DEFAULT 'REQUESTED',
  ADD COLUMN "orchestrator_id" TEXT,
  ADD COLUMN "drain_started_at" TIMESTAMPTZ(3),
  ADD COLUMN "terminated_at" TIMESTAMPTZ(3),
  ADD COLUMN "started_at" TIMESTAMPTZ(3),
  ADD COLUMN "bandwidth_bytes" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "last_metered_health_event_id" BIGINT,
  ADD COLUMN "runtime_profile" JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX "server_registrations_hosting_desired_idx"
  ON "server_registrations" ("game_id", "desired_state", "started_at");
