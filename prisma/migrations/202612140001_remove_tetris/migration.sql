DELETE FROM ranked_game_results
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM ranked_game_runs
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';

UPDATE beta_feedback
SET game_id = NULL
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';

DELETE FROM hosting_lifecycle_events
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM hosting_usage_measurements
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM runtime_launches
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM game_sessions
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM server_registrations
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM lobbies
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';

UPDATE games
SET published_version_id = NULL
WHERE id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';

DELETE FROM game_hosting_policies
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM game_versions
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM game_regions
WHERE game_id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';
DELETE FROM games
WHERE id = 'd9e2d63f-42a4-4ac4-8e82-5c7d2c4ab801';

DELETE FROM studio_memberships
WHERE studio_id = '8dd8d5d4-95d9-4f8c-9957-b8b01ad2f5d0';
DELETE FROM studios
WHERE id = '8dd8d5d4-95d9-4f8c-9957-b8b01ad2f5d0';
