-- +goose Up

-- Fold the previously orphaned schema file 010_allow_fill_in_game_details.sql
-- into the goose chain. It was never part of the initdb snapshot
-- (Dockerfile.db stops at 009), so fresh databases never got this constraint
-- drop and the replay-all deploy loop was the only thing that could apply it.
--
-- DROP CONSTRAINT IF EXISTS makes this safe on databases where it already ran.
ALTER TABLE game_details
DROP CONSTRAINT IF EXISTS user_team_must_play_in_game;
