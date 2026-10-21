---
type: "Reference"
title: "Frontend application structure"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-454c9bcdde0b77b35e0fc994
    resource: repo://frontend/src/App.tsx
  - id: openwiki-source-fa9bab538472e369ccf31bee
    resource: repo://frontend/src/index.tsx
  - id: openwiki-source-71cade68435ab3546fa87680
    resource: repo://frontend/src/routes.ts
  - id: openwiki-source-15b52c445d8fe86f4b17db8e
    resource: repo://frontend/src/store/toast.ts
  - id: openwiki-source-fe2e041fde20c03cce72a256
    resource: repo://frontend/tsconfig.json
  - id: openwiki-source-378e3cf05ab0d05d335c68d5
    resource: repo://frontend/vite.config.ts
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## Entrypoint and build

The frontend is a single-package SolidJS application built with Vite. The
entrypoint `frontend/src/index.tsx` loads the global stylesheet, finds the `root`
element in the page, and renders the `App` component into it. It throws when the
root element is missing.

`solid-devtools` is not imported in the source. It is added as a Vite plugin that
runs only in development mode, so the devtools bundle never reaches a
production build.

`frontend/vite.config.ts` defines the build plugins, the Vitest configuration,
the path alias, and the dev server proxy. The proxy forwards `/api` to
`http://localhost:8080`, which is where the Go API listens during development.

`frontend/tsconfig.json` maps the alias `@/*` to `src/*`, and the Vite config
defines the same alias for the bundler and the test runner. The TypeScript
compiler runs in strict mode with `jsx: preserve` and `jsxImportSource: solid-js`.

## Routing

The real route declarations live in `frontend/src/App.tsx` inside the
`<Router>` element. The app wraps the router in `AuthProvider`, so every page
can read the session state.

`frontend/src/routes.ts` holds a much smaller list of navigation items. It only
supplies the labels and the hrefs for the navbar links. It is not the route
table of the application.

The admin path uses a wrapper component. `AdminRoute` waits until the auth
loading flag clears, and it renders the admin page only when the session exists
and the user is an admin. Otherwise it redirects to the home path.

## The shared Layout

The `<Router>` root is the `Layout` component in `frontend/src/App.tsx`. Every
page renders inside it. The Layout owns the shared chrome and the shared
feedback surfaces:

- the navbar and the footer,
- the loading overlay that shows while the session is being restored,
- the toast stack at the bottom of the screen,
- the modal that confirms a verification email was sent.

The Layout also owns the effect that shows the unverified-email toast. It
creates the toast with the key `email-unverified`, and it removes that toast
when the auth state no longer reports an unverified email. The toast carries a
button that calls the auth context to request a new verification email, and it
shows the returned error text below the button.

A second effect shows the incomplete-profile toast. That toast offers a button
that asks the auth context to open the complete-profile modal and then navigates
to the profile page.

## Folder roles

The source tree separates the concerns by folder.

- `api/` holds one module per API area. Each module exports typed functions
  that call the shared client. The modules cover auth, games, game admin, teams,
  admin operations, profile, and payment.
- `components/ui/` holds the reusable primitives: the button, card, modal,
  toast, loading states, the phone input, the auth modal, and the complete
  profile modal.
- `components/schedule/` holds the public schedule widgets. The `index.ts`
  file in that folder re-exports the pieces that pages import.
- `components/admin/` holds the admin console tabs and modals.
- `components/layout/` holds the navbar and the footer.
- `components/sections/` holds the marketing sections used by the home page.
- `pages/` holds one file per routed screen.
- `store/` holds the shared reactive state. The auth store is a Solid context
  provider, and the toast store is a module-level store with helper functions.
- `utils/` holds the pure helpers. The schedule helpers format and group games,
  and the round-robin helper generates a season schedule.
- `types/` holds the shared TypeScript types that mirror the backend request
  and response shapes.

## The toast store

`frontend/src/store/toast.ts` uses a Solid store instead of a signal on
purpose. The store lets the code set the `exiting` flag on an existing toast
without replacing the item object. Solid keys list rows by reference, so
replacing the item would rebuild the DOM node and skip the fade-out
transition.

The store keeps at most two visible toasts at once. A new toast evicts the
oldest visible one when the limit is exceeded. A toast can carry a key, and a
new toast with a key that already exists is ignored, which keeps a repeated
effect from stacking duplicates. `dismissToastsByKey` removes every toast with
a given key.

## Styling

The codebase mixes Tailwind utility classes with substantial inline styles and
component-local CSS blocks. Several components declare a `<style>` element with
their own class names inside the component file. One component keeps a separate
CSS file next to the component. Follow the style already present in a file
instead of converting the whole file to one approach.

See [Frontend API Client and Automatic Token Refresh](../frontend/api-client-and-refresh.md)
for the request layer, and [Auth State, Profile, and Payment Screens](../frontend/auth-state-and-profile.md)
for the session state that the Layout depends on.
