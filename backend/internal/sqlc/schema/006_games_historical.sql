CREATE TABLE IF NOT EXISTS games_history (
    id BIGSERIAL PRIMARY KEY,
    home_team_id BIGINT,
    away_team_id BIGINT,
    home_score INT NOT NULL DEFAULT 0,
    away_score INT NOT NULL DEFAULT 0,
    game_time TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    status TEXT,
    CONSTRAINT teams_cannot_be_same CHECK (home_team_id <> away_team_id)
);

