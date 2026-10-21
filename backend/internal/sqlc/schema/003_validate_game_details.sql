-- Migration: Validate user's team participated in game
-- This ensures that a user can only have game_details entries for games 
-- where their team (home or away) actually played.

-- Create a function to check if a user's team played in a specific game
CREATE OR REPLACE FUNCTION validate_user_team_in_game(u_user_id BIGINT, p_game_id BIGINT)
RETURNS BOOLEAN AS $$
DECLARE
    user_team_id BIGINT;
    game_home_team_id BIGINT;
    game_away_team_id BIGINT;
BEGIN
    SELECT team_id INTO user_team_id
    FROM users
    WHERE id = u_user_id;
    
    -- If user has no team, return false
    IF user_team_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    SELECT home_team_id, away_team_id INTO game_home_team_id, game_away_team_id
    FROM games
    WHERE id = p_game_id;
    
    -- Check if user's team matches either home or away team
    RETURN (user_team_id = game_home_team_id OR user_team_id = game_away_team_id);
END;
$$ LANGUAGE plpgsql STABLE;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'user_team_must_play_in_game'
    ) THEN
        ALTER TABLE game_details
            ADD CONSTRAINT user_team_must_play_in_game
            CHECK (validate_user_team_in_game(user_id, game_id));
    END IF;
END $$;
