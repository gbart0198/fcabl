ALTER TABLE refresh_token
    ALTER COLUMN next_token_id DROP DEFAULT;

UPDATE refresh_token
SET next_token_id = NULL,
    updated_at = NOW()
WHERE next_token_id = id;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'refresh_token_next_token_id_fkey'
    ) THEN
        ALTER TABLE refresh_token
            ADD CONSTRAINT refresh_token_next_token_id_fkey
            FOREIGN KEY (next_token_id) REFERENCES refresh_token(id) ON DELETE SET NULL;
    END IF;
END $$;
