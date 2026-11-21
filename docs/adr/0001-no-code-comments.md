# 0001. Code comments are banned; decisions go in ADRs

- Status: Accepted
- Date: 2026-11-21

## Context

An audit of the codebase on 2026-11-21 found 787 comment lines:
749 in Go, SQL, TypeScript, CSS and HTML, plus 38 in workflow, Compose, Dockerfile and shell config.
Most of them fell into three groups:

- **Tautologies.** These restated the code, for example `// NewJWTService creates a new JWTService`
  or `// ─── Helpers ───` banners.
- **Stale comments.** These described code that had since changed. One documented a `/player`
  endpoint that does not exist. Another said "0 is a valid value" next to `binding:"gt=0"`.
- **Excuses.** These let a hack stand, for example "ideally this would be a transaction… we will
  do this later". New code copied the hack, and nobody revisited it.

Only a small fraction recorded a real, non-obvious decision, and those records were scattered
across the code where nobody would look for them.

## Decision

1. Code comments are not allowed in application source:
   - Go and SQL under `backend/`
   - TS, TSX, JS, CSS and HTML under `frontend/`
2. When something needs explaining:
   - make the code say it, with better names, smaller functions or types;
   - record a decision as an ADR in `docs/adr/`;
   - track a known hack as a GitHub issue.
3. Machine-read directives are not comments and stay allowed:
   - Go: `//go:`, `//nolint`, `//line`, `//export`
   - SQL: sqlc `-- name:`, goose `-- +goose`
   - TS: `@ts-expect-error`, `/// <reference>`, `/* @refresh reload */`, JSDoc `@type`
4. sqlc-generated files are exempt. They carry the `Code generated … DO NOT EDIT` header.
5. The rule is enforced as a **ratchet**:
   - Each side has a `.comment-baseline` file, which grandfathers per-file counts.
   - CI fails if any file goes above its baseline.
   - CI also fails if a file drops below its baseline without the baseline being lowered,
     so progress is locked in.
   - The update command refuses to raise a count.

| Side | Check | Lower the baseline |
|------|-------|--------------------|
| backend | `go run ./tools/nocomments` | `go run ./tools/nocomments -update-baseline` |
| frontend | `npm run lint:comments` | `npm run lint:comments -- --update-baseline` |

## Consequences

- The `/delete-comment` skill (`.claude/skills/delete-comment/`) repeats the audit: classify,
  delete, file issues, write ADRs, ratchet.
- Doc comments on exported Go identifiers are gone. `go doc` output is thinner, so names and
  signatures have to carry the meaning.
- Workflow YAML, Compose files, Dockerfiles and shell scripts are not linted: they have no
  tokenizer here that is safe to use. They were still cleaned in the initial sweep, and their
  decisions moved to [0012](0012-pull-based-deployment.md).
