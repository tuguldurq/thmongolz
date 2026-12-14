ALTER TABLE ranked_game_results
  ADD COLUMN IF NOT EXISTS "game_version_id" UUID REFERENCES "game_versions"("id") ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS "metadata" JSONB NOT NULL DEFAULT '{}'::JSONB;

UPDATE ranked_game_results result
SET game_version_id = run.game_version_id
FROM ranked_game_runs run
WHERE result.run_id = run.id
  AND result.game_version_id IS NULL;

ALTER TABLE ranked_game_results
  ALTER COLUMN "game_version_id" SET NOT NULL;
