-- +goose Up

-- Add a playoff flag to games so the schedule can mark playoff games.
-- The flag is stored on the game row and copied into the history table when a
-- schedule is backed up.
ALTER TABLE games
ADD COLUMN IF NOT EXISTS is_playoff BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE games_history
ADD COLUMN IF NOT EXISTS is_playoff BOOLEAN NOT NULL DEFAULT FALSE;
