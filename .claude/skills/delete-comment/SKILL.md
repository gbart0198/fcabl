---
name: delete-comment
description: Audit and remove code comments in this repo. Classify each comment (tautology, excuse, stale or decision record), delete it, file a GitHub issue for each excuse, move each decision record into docs/adr/, then lower the comment ratchet baseline. Use when the user runs /delete-comment, asks to clean up or audit comments, or when the comment ratchet fails in CI.
argument-hint: "[path ...]  (default: the whole repo)"
---

# /delete-comment

Comments are banned in this repo ([ADR 0001](../../../docs/adr/0001-no-code-comments.md)). CI runs
a per-file **ratchet**: counts may go down, never up. This skill removes comments that are still
grandfathered, and comments that got in from elsewhere, without losing information.

Scope: `$ARGUMENTS` if given, otherwise the whole repo.

## 1. Inventory

The tokenizer-based tools are the source of truth. Do not grep for `//`: it matches URLs and
JSX text.

```sh
cd backend  && go run ./tools/nocomments -list        # Go + SQL; skips sqlc-generated files
cd frontend && npm run -s lint:comments -- --list     # TS/TSX/JS/CSS/HTML; handles JSX {/* */}
```

The linters do not cover YAML, Compose, Dockerfiles or shell scripts. Check them by hand:

```sh
git ls-files | grep -E '\.ya?ml$|Dockerfile|\.sh$' | xargs grep -nE '^\s*#[^!]'
```

The tools exempt directives:

- Go: `//go:`, `//nolint`
- SQL: sqlc `-- name:`, goose `-- +goose`
- TS: `@ts-expect-error`, `/* @refresh reload */`, JSDoc `@type`

Never delete a directive by hand.

## 2. Classify every comment

Read each comment **in context**, together with the code it describes. A comment's category
depends on whether the code still matches it.

| Category | Test | Action |
|---|---|---|
| **Tautology** | The code already says it: a name restated, a section banner, `// increment i` | Delete |
| **Stale** | It describes something that is no longer true: removed helpers, old endpoints, numbers that contradict the code | Delete. If the mismatch hides a real bug, report it to the user |
| **Excuse** | It justifies a hack or postpones a fix: "ideally…", "for now", "TODO", "BUG: test documents current behaviour", "kept so old code resolves", safety `break`s | Delete **and** file a GitHub issue |
| **Decision Record** | It explains a non-obvious *why* that the code cannot show: a security trade-off, an ordering constraint, a league rule, a deploy invariant | Move it into an ADR, then delete it |

How to tell them apart:

- **Prove an excuse against the code.** For example, "kept for old components" next to a token
  that nothing uses is an excuse for dead config. Put the evidence in the issue.
- **Prove staleness against the code too.** For example, check a "not returned by the list
  endpoint" claim against the SQL query.
- **When unsure between tautology and decision record**, ask: "Would a competent engineer
  change this code wrongly without the comment?" If yes, it is a decision record.
- **A comment can be two things at once.** Use the stronger category (excuse beats decision)
  and still move the decision part into an ADR.

Write the classification to a table in the scratchpad with these columns: location, first line,
category, destination. The user will want it.

## 3. Act

**Excuses → issues.**

- Check `list_issues` for duplicates first.
- Give each issue:
  - the quoted comment;
  - the file and function;
  - the concrete failure scenario;
  - a suggested fix;
  - the GitHub comment footer.
- Group comments that share a root cause into one issue (for example, every missing
  transaction).

**Decision records → ADRs.**

- Extend an existing record in `docs/adr/` when the topic matches. Otherwise create
  `NNNN-kebab-title.md` with the next number and add a row to `docs/adr/README.md`.
- Use this shape: Status, Context (optional), Decision, Consequences (optional), and
  **Former comment locations**.
- Write the decision itself, not a paste of the comment.
- Never copy secrets or real hostnames or IPs into an ADR.

**Delete.** Once the issues and ADRs are written, strip the comments mechanically:

```sh
cd backend  && go run ./tools/nocomments -strip <files...>       # gofmt runs automatically
cd frontend && npm run -s lint:comments -- --strip <files...>     # unwraps JSX {/* */} shells
```

- Stripping removes lines that are left empty. It does not collapse blank lines it did not
  create.
- To keep one comment in a file, edit by hand instead of stripping the whole file.
- For YAML, Compose, Dockerfiles and shell scripts, edit by hand, then parse the YAML to check
  it.

## 4. Known traps

- **PL/pgSQL `$$` bodies.** The SQL scanner treats a `$$ … $$` body as a string, so comments
  inside it are not counted or stripped. The two in `internal/sqlc/schema/003` are in the
  frozen initdb snapshot: leave them.
- **Do not edit sqlc-generated Go.** Edit `internal/sqlc/queries/*.sql` and run `sqlc generate`.
- **`git stash` or temporary commits while verifying.** Do not do this. Compare against
  `git show HEAD:<path>` instead.
- **Removing a comment can leave dead code** (for example `_ = callCount`). Do not refactor it
  in the same change. File it under the excuse issue.

## 5. Verify and ratchet

```sh
cd backend  && go vet ./... && go test ./... && go build ./cmd/api
cd frontend && npx tsc --noEmit && npm test && npm run build
```

- If any SQL changed, load the schema, seed data and migrations into a throwaway Postgres for
  both `HEAD` and the working tree. Compare table checksums and `pg_dump -s`.
- Lock in the progress. The update commands refuse to raise a count.

  ```sh
  cd backend  && go run ./tools/nocomments -update-baseline
  cd frontend && npm run -s lint:comments -- --update-baseline
  ```

- Commit `.comment-baseline` together with the deletions.

## 6. Report

Give the user:

- counts per category;
- the issue links;
- the ADRs that were created or extended;
- the lines removed (`git diff --shortstat`);
- anything left behind, with the reason;
- any stale comment that exposed a real bug.
