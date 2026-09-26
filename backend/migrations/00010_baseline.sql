-- +goose Up

-- Baseline marker: the base schema (001-009) is applied by the postgres
-- initdb scripts on fresh databases, so the goose migration chain starts
-- here. This migration is intentionally a no-op; its only job is to prove
-- the migration machinery works end-to-end and to anchor goose_db_version.
SELECT 1;
