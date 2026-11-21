# 0011. The Vite dev proxy strips the browser Origin

- Status: Accepted

## Decision

- **The dev proxy removes the `Origin` header** before forwarding `/api` to the backend on
  :8080.
- **This is safe** because the proxy is same-origin from the browser's point of view.
- **It is needed** because the API's CORS allowlist is hard-coded for production in
  `router/router.go`. Without stripping, dev servers reached over a LAN or a forwarded hostname
  would be rejected.

## Former comment locations

- `frontend/vite.config.ts`
