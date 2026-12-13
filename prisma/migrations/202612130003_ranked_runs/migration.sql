CREATE TABLE "ranked_game_runs" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "game_version_id" UUID NOT NULL REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "token_hash" TEXT NOT NULL UNIQUE,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE', 'COMPLETED', 'EXPIRED')),
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "completed_at" TIMESTAMPTZ(3)
);
CREATE INDEX "ranked_game_runs_account_started_idx"
  ON "ranked_game_runs" ("account_id", "started_at" DESC);
CREATE INDEX "ranked_game_runs_game_status_idx"
  ON "ranked_game_runs" ("game_id", "status");

CREATE TABLE "ranked_game_results" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "run_id" UUID NOT NULL UNIQUE REFERENCES "ranked_game_runs"("id") ON DELETE CASCADE,
  "game_id" UUID NOT NULL REFERENCES "games"("id") ON DELETE RESTRICT,
  "account_id" UUID NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "score" BIGINT NOT NULL CHECK ("score" >= 0),
  "lines" INTEGER NOT NULL CHECK ("lines" >= 0),
  "level" INTEGER NOT NULL CHECK ("level" >= 1),
  "points" BIGINT NOT NULL CHECK ("points" >= 0),
  "duration_seconds" INTEGER NOT NULL CHECK ("duration_seconds" >= 1),
  "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ranked_game_results_leaderboard_idx"
  ON "ranked_game_results" ("game_id", "completed_at" DESC, "score" DESC);
CREATE INDEX "ranked_game_results_account_game_idx"
  ON "ranked_game_results" ("account_id", "game_id");
