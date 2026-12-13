DO $$
BEGIN
  INSERT INTO studios (id, slug, name)
  VALUES (
    '8dd8d5d4-95d9-4f8c-9957-b8b01ad2f5d0',
    'themongolz-arcade',
    'The Mongolz Arcade'
  )
  ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO games (
    id,
    studio_id,
    slug,
    title,
    description,
    status,
    server_mode,
    category,
    tags
  )
  VALUES (
    'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801',
    '8dd8d5d4-95d9-4f8c-9957-b8b01ad2f5d0',
    'tetris',
    'Tetris',
    'Stack falling blocks, clear complete rows, and keep the board alive in this fast browser puzzle classic.',
    'DRAFT',
    'EXTERNAL',
    'Puzzle',
    ARRAY['classic', 'blocks', 'single-player', 'arcade']::TEXT[]
  )
  ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      description = EXCLUDED.description,
      category = EXCLUDED.category,
      tags = EXCLUDED.tags;

  INSERT INTO game_versions (
    id,
    game_id,
    version,
    status,
    manifest_hash,
    manifest,
    changelog,
    scan_status,
    approval_status,
    published_at
  )
  VALUES (
    'e7f14f43-31d5-4ec0-a8a2-2eb8f5e2db02',
    'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801',
    '1.0.0',
    'PUBLISHED',
    'd6d6c2b1c6ebd8f6caee7f39b1c9d8b8f0c5b5f5d11d7dc5fb3a5d7f2ab1c0a1',
    '{
      "schemaVersion": 1,
      "gameId": "d9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801",
      "version": "1.0.0",
      "kind": "browser",
      "engine": {"name": "React", "version": "19.2"},
      "platforms": ["web"],
      "entrypoint": "index.html",
      "artifacts": [{
        "path": "index.html",
        "sha256": "d6d6c2b1c6ebd8f6caee7f39b1c9d8b8f0c5b5f5d11d7dc5fb3a5d7f2ab1c0a1",
        "sizeBytes": 1,
        "mediaType": "text/html"
      }],
      "multiplayer": {
        "mode": "none",
        "serverAuthority": false,
        "minPlayers": 1,
        "maxPlayers": 1,
        "protocol": "none"
      },
      "resources": {
        "cpuMilli": 100,
        "memoryMiB": 128,
        "storageMiB": 64,
        "maxProcesses": 16
      }
    }'::JSONB,
    'Initial browser release.',
    'CLEAN',
    'APPROVED',
    CURRENT_TIMESTAMP
  )
  ON CONFLICT (id) DO UPDATE
  SET status = 'PUBLISHED',
      scan_status = 'CLEAN',
      approval_status = 'APPROVED';

  UPDATE games
  SET status = 'PUBLISHED',
      published_version_id = 'e7f14f43-31d5-4ec0-a8a2-2eb8f5e2db02',
      updated_at = CURRENT_TIMESTAMP
  WHERE id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
END
$$;
