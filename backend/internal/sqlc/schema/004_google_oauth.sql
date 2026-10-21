-- Migration 004: Add Google OAuth support
--
-- Changes:
--   1. Add google_id column (nullable, unique) to link users to their Google account.
--   2. Make password_hash nullable — Google-only users have no password.
--   3. Make phone_number nullable — Google-only users don't provide a phone at signup.
--      NULL values are treated as distinct by Postgres UNIQUE, so uniqueness is
--      preserved for non-null phone numbers without any extra partial index.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE,
  ALTER COLUMN password_hash DROP NOT NULL,
  ALTER COLUMN phone_number DROP NOT NULL;
