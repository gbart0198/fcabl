# Repo Notes

- Single-package SolidJS app built with Vite; no monorepo tooling is present.
- Prefer `npm` here: `package-lock.json` exists and scripts are defined in `package.json` even though `bun.lock` is also checked in.

# Commands

- Install: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build`
- Test suite: `npm run test`
- Watch tests: `npm run test:watch`
- Type-check manually: `npx tsc --noEmit`
- Comment ratchet: `npm run lint:comments` (`-- --list`, `-- --strip <files>`, `-- --update-baseline`); comments are banned per `docs/adr/0001-no-code-comments.md`.

# Verification

- Usual focused verification is `npm run test` for API/client changes and `npm run build` for UI/routing changes.
- `npx tsc --noEmit` is clean on the current mainline.

# Architecture

- App entrypoint is `src/index.tsx`; it always imports `solid-devtools`.
- Real route declarations live in `src/App.tsx` inside `<Router>`; `src/routes.ts` only drives navbar labels/links.
- Auth state is centralized in `src/store/auth.tsx`; admin access is gated by `AuthProvider` state plus `AdminRoute` in `src/App.tsx`.
- API calls go through `src/api/client.ts`; it always uses `credentials: "include"`, assumes the frontend talks to `/api`, and performs automatic token refresh/retry on `401` except for `/auth/refresh` itself.
- Vite dev server proxies `/api` to `http://localhost:8080` in `vite.config.ts`; frontend-only work that hits live APIs expects the backend locally on port `8080`.

# Testing Notes

- Vitest is configured in `vite.config.ts` with `environment: "node"`; current tests are unit tests around `src/api/client.ts`, not browser/component tests.
- To run the existing focused test file: `npx vitest run src/api/client.test.ts`

# Style / Workflow

- Path alias `@/*` maps to `src/*` in both `tsconfig.json` and `vite.config.ts`; match that import style when touching app code.
- Tailwind is available, but this codebase also uses substantial inline styles and component-local CSS; follow the style already used in the file you edit instead of normalizing it.
