# Repository Guidelines

## Project Structure & Module Organization

This is a React 19 and TypeScript agent workbench built with Vite and Ant Design.

- `src/App.tsx` coordinates chat streaming, run history, and snapshot hydration; `src/main.tsx` mounts the app.
- `src/component/` contains UI components such as `ChatInput.tsx` and `ToolCallCard.tsx`.
- `src/store/` contains Zustand stores; `src/types/` defines shared run and timeline types.
- `src/domain/` holds rerun and retry logic; `src/persistence/` handles snapshot validation, storage, and recovery.
- Reducers, SSE parsing, and the stream client live directly under `src/`.
- `public/` contains static SVG assets. `dist/` is generated build output.

## Build, Test, and Development Commands

Run commands from the repository root:

- `npm ci`: install dependencies from `package-lock.json`.
- `npm run dev`: start Vite with hot reload.
- `npm run build`: run TypeScript project checks and build into `dist/`.
- `npm run preview`: serve the production build locally.
- `npm run lint`: run ESLint across the repository.
- `npm test`: run Vitest once; `npm run test:watch` starts watch mode.

The development proxy forwards `/chat` to `http://localhost:3000`; run a compatible backend separately for streaming chat.

## Coding Style & Naming Conventions

Follow surrounding formatting: application files commonly use double quotes and semicolons, with indentation varying between two and four spaces. Avoid unrelated formatting changes. ESLint checks TypeScript, React Hooks, and React Refresh; no formatter is configured.

Use PascalCase for components, `use…Store.ts` for Zustand hooks, kebab-case for domain modules, and camelCase for functions and variables. Use type-only imports where appropriate. Keep domain transitions and persistence rules separate from UI rendering.

## Testing Guidelines

Vitest runs in Node and discovers `src/**/*.{test,spec}.{ts,tsx}`. Colocate tests with the relevant module. The existing `src/domain/tool-retry-flow.test.ts` is empty; no coverage threshold is configured. Add behavioral tests for reducer transitions, retry decisions, and snapshot recovery when changing those paths. Run tests, lint, and the build before submitting.

## Commit & Pull Request Guidelines

Git metadata is unavailable in this checkout, so existing commit conventions cannot be verified. Use concise, imperative subjects such as `Fix snapshot recovery after interrupted runs`.

PRs should explain the behavior change, link relevant issues, and report validation results. Include screenshots for UI changes and describe any backend or snapshot-format compatibility requirements.
