# AGENTS.md - AI Coding Agent Guidelines

This document provides guidelines for AI coding agents working in the FCABL (Fairfield County Adult Basketball League) frontend codebase.

## Project Overview

- **Framework**: SolidJS with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Package Manager**: Bun (bun.lock present)
- **Module System**: ES Modules (`"type": "module"`)

## Build, Dev, and Lint Commands

```bash
# Install dependencies
bun install

# Start development server (with API proxy to localhost:8080)
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview

# Type checking (no dedicated script, run manually)
bunx tsc --noEmit
```

### Testing

No testing framework is currently configured. If adding tests:
- Vitest is recommended for SolidJS projects
- Test files should use `*.test.ts` or `*.test.tsx` naming
- Run single test with: `bunx vitest run path/to/file.test.ts`

## Project Structure

```
src/
├── api/           # API client and endpoint functions
├── components/
│   ├── layout/    # App shell (Navbar, Footer)
│   ├── schedule/  # Schedule-related components
│   ├── sections/  # Home page sections
│   └── ui/        # Reusable UI primitives (Button, Card, Modal)
├── pages/         # Route page components
├── types/         # TypeScript type definitions
├── utils/         # Utility functions and constants
├── App.tsx        # Main app with routing
├── index.css      # Global styles with Tailwind
└── index.tsx      # App entry point
```

## Code Style Guidelines

### TypeScript

- **Strict mode enabled** - All TypeScript strict checks are active
- **Path alias**: Use `@/*` for imports from `src/*` (e.g., `@/components/ui/Button`)
- **Type imports**: Use `import type` for type-only imports
- **Interfaces over types** for object shapes, especially props
- **Export types** from `src/types/index.ts` for shared types

### Components

- **Function components only** - No class components
- **Default exports** for components
- **Props interface** defined above component:
  ```typescript
  interface ButtonProps {
    variant?: ButtonVariant;
    onClick?: () => void;
    children: JSX.Element;
  }

  export default function Button(props: ButtonProps) {
    // ...
  }
  ```
- **Component type annotation**: Use `Component` from solid-js for pages
- **Use `class` attribute** (SolidJS style, NOT `className`)
- **Helper components** can be defined in the same file when closely related

### SolidJS Patterns

- **Reactive primitives**: `createSignal`, `createResource`, `createMemo`
- **Control flow**: Use `Show`, `For`, `Switch`/`Match` components
- **Accessor pattern**: Access reactive values as functions `games()` not `games`
- **Props access**: Always access props directly `props.value` (no destructuring)
  ```typescript
  // Correct - preserves reactivity
  const variant = () => props.variant ?? 'primary';
  
  // WRONG - breaks reactivity
  const { variant } = props;
  ```

### Routing

- Router: `@solidjs/router`
- Use `A` component for internal links (not `<a>`)
- Routes defined in `App.tsx`

### API Layer

- Centralized client in `src/api/client.ts`
- Custom `ApiError` class for error handling
- Typed responses with generics: `apiClient<GamesResponse>('/game')`
- API base path: `/api` (proxied to backend in dev)

### Styling

- **Tailwind CSS utility classes** for all styling
- **Custom colors** in tailwind.config.js: `primary`, `secondary` with variants
- **Responsive prefixes**: `sm:`, `md:`, `lg:` for breakpoints
- **Template literals** for dynamic classes: `` class={`${base} ${variant()}`} ``

### Formatting

- **2-space indentation**
- **Single quotes** for strings
- **Semicolons** required
- **Trailing commas** in multi-line structures
- **PascalCase** for component files (e.g., `GameCard.tsx`)
- **camelCase** for utilities and variables
- **UPPER_SNAKE_CASE** for constants

### File Organization

- One main component per file
- Related helper components can be in the same file
- Barrel exports via `index.ts` for component directories:
  ```typescript
  export { default as DateHeader } from './DateHeader';
  export { default as GameCard } from './GameCard';
  ```

### Documentation

- **JSDoc comments** for utility functions with description and return type

### Error Handling

- Use `ApiError` class for API errors with status codes
- Components should handle loading, error, and empty states using `Show`
- Use nullish coalescing `??` for fallbacks

### Imports Order

1. External dependencies (solid-js, @solidjs/router)
2. Internal absolute imports (@/...)
3. Relative imports (../, ./)
4. Type imports last within each group
