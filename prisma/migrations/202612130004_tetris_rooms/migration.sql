ALTER TABLE lobby_members
  ADD COLUMN "score" BIGINT NOT NULL DEFAULT 0 CHECK ("score" >= 0),
  ADD COLUMN "lines" INTEGER NOT NULL DEFAULT 0 CHECK ("lines" >= 0),
  ADD COLUMN "level" INTEGER NOT NULL DEFAULT 1 CHECK ("level" >= 1),
  ADD COLUMN "board" JSONB,
  ADD COLUMN "finished_at" TIMESTAMPTZ(3);

UPDATE game_versions
SET manifest = jsonb_set(
  jsonb_set(
    jsonb_set(manifest, '{multiplayer,mode}', '"real-time"'),
    '{multiplayer,minPlayers}',
    '2'
  ),
  '{multiplayer,maxPlayers}',
  '2'
)
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801'
  AND id = 'e7f14f43-31d5-4ec0-a8a2-2eb8f5e2db02';
