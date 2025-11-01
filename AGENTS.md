# Repository Guidelines

## Project Structure & Module Organization
- Frontend code lives in `src/`, with feature screens under `src/pages` and shared UI primitives in `src/components/ui`.
- Mobile-authenticated flows sit in `src/pages/app`, while marketing content remains in `src/pages/Index.tsx`.
- Design tokens are centralized in `src/index.css`; global helpers (e.g., `cn`) reside in `src/lib`.
- Static assets (illustrations, mockups) are stored in `src/assets` and exposed via Vite.

## Build, Test, and Development Commands
- `npm run dev` – start the Vite dev server with hot reload at `http://localhost:5173`.
- `npm run build` – produce the production bundle; CI should run this before deploys.
- `npm run build:dev` – create a development-mode bundle for quick manual validation.
- `npm run lint` – execute ESLint across the repository; fix findings before opening a PR.

## Coding Style & Naming Conventions
- Use TypeScript with ES modules; prefer functional React components and hooks.
- Adhere to Tailwind utility classes for styling; share repeated patterns via components in `src/components`.
- Stick to `camelCase` for variables/functions, `PascalCase` for React components, and `kebab-case` for file names except React components (`ComponentName.tsx`).
- Run `npm run lint` after significant changes; do not commit files skipped by the linter (e.g., `node_modules`).

## Testing Guidelines
- The project currently has no automated test suite; when adding tests, use React Testing Library and colocate specs next to components (`ComponentName.test.tsx`).
- Ensure new hooks/components include at least smoke tests and verify key interactions.
- Always run `npm run build` locally to catch type or bundler issues before submitting changes.

## Commit & Pull Request Guidelines
- Follow concise, imperative commit messages (e.g., `Add Today dashboard mock data`, `Fix bottom nav focus state`).
- Each PR should include: goal summary, screenshots or recordings for UI updates, and references to tracking issues.
- Rebase on the default branch before requesting review; remove `console.log` statements and unused imports.

## Security & Configuration Tips
- Secrets live in `.env`; copy from `.env.example` and avoid committing environment files.
- Supabase client keys are generated in `src/integrations/supabase`; rotate publishable keys if shared externally.
- Confirm that production builds finish without warnings, and review dependency updates for security notes.
