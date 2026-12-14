UPDATE beta_feedback
SET game_id = NULL
WHERE game_id IS NOT NULL;

DELETE FROM ranked_game_results;
DELETE FROM ranked_game_runs;

DELETE FROM hosting_lifecycle_events;
DELETE FROM hosting_usage_measurements;
DELETE FROM runtime_launches;

DELETE FROM matchmaking_tickets;
DELETE FROM lobbies;
DELETE FROM game_sessions;

UPDATE server_registrations
SET game_version_id = NULL
WHERE game_version_id IS NOT NULL;
DELETE FROM server_registrations;

UPDATE games
SET published_version_id = NULL
WHERE published_version_id IS NOT NULL;

DELETE FROM game_hosting_policies;
DELETE FROM game_regions;
DELETE FROM game_versions;
DELETE FROM games;
