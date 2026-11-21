# 0010. Toast store identity and global admin-modal styles

- Status: Accepted

## Decision

- **Toasts live in a Solid store, not a signal.**
  - Mutating `exiting` on an item keeps the same item reference.
  - `<For>` keys rows by reference. Replacing the object would recreate the DOM node and skip
    the CSS fade-out entirely.
  - A toast stays in the list until its fade completes. When the limit is exceeded, the oldest
    visible toast is evicted.
- **Admin modal styles are global.**
  - Admin modals render through a Portal to `<body>`, outside `.admin-page`.
  - Their styles in `index.css` therefore cannot be scoped under `.admin-page`.

## Former comment locations

- `frontend/src/store/toast.ts`
- `frontend/src/index.css`
