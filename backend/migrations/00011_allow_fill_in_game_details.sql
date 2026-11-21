-- +goose Up

ALTER TABLE game_details
DROP CONSTRAINT IF EXISTS user_team_must_play_in_game;
