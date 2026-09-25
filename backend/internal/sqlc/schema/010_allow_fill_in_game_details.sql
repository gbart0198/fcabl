-- Allow fill-in players from non-participating teams to receive game_details rows.
--
-- Previous constraint required user's roster team to be one of the two teams
-- in the game, which blocks valid substitution use-cases.

ALTER TABLE game_details
DROP CONSTRAINT IF EXISTS user_team_must_play_in_game;
