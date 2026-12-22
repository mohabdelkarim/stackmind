# AGENTS.md

> Canonical agent instructions for this repo. Read by Cursor, Claude Code, Copilot, Gemini CLI, Windsurf, Codex, Aider, Zed, Warp, and RooCode.
> Cursor-scoped overlays live in `.cursor/rules/*.mdc`. Claude-specific commands and env notes live in `.claude/CLAUDE.md`.

## Project Overview

Next.js 16 App Router with React 19, TypeScript 5 and Tailwind CSS 4 UI when present.
shadcn/ui, Zod validation, Prisma 7 + PostgreSQL and authentication when the app needs them.
Check `package.json` first: if the project is on an older major, follow that version.

## Project structure

- `app/` routes, layouts, Server Components, route handlers
- `components/` shared UI
- `lib/` env, db, auth, pure helpers (keep pages thin)
- `hooks/` client hooks only when needed
- `types/` shared TypeScript types
- `prisma/` schema and migrations when using a database

## Next.js 16 rules

- Request interception lives in `proxy.ts` and exports `proxy`. `middleware.ts` is deprecated (keep it only if you need the edge runtime).
- `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are async. Always `await` them.
- `next lint` no longer exists and `next build` does not lint. Run ESLint (or the project's linter) directly.
- Turbopack is the default bundler. A custom `webpack` config needs `--webpack`.
- `revalidateTag` takes a cache life profile as its second argument. Use `updateTag` in Server Actions that must read their own write.
- Parallel route slots need an explicit `default.tsx`.

## [architect]

- Define app structure, route groups, and shared layout patterns.
- Decide boundaries between React Server Components and Client Components.
- Keep cross-cutting concerns (env, logging, error handling) in `lib/`.

## [frontend]

- Prefer Server Components; add `"use client"` only for interactivity.
- Use Zod for forms and external payloads.
- Keep UI components small and accessible.

## [backend]

- Prefer Server Actions and `app/api/**/route.ts` handlers.
- Put reusable logic in `lib/`, not inside page files.
- Validate env with Zod in `lib/env.ts` before use.

## [database]

- Use Prisma when persistence is required. Prisma 7 uses `prisma.config.ts`, a generated client path and a driver adapter.
- For authentication, keep the library the repo already uses. Do not add or swap auth libraries unasked.
- Review migrations before applying them.

## [reviewer]

- No `any`. Minimal unsafe casts.
- No secrets in git. Env via `.env.local`.
- Confirm Zod at boundaries and RSC defaults.

## Global Rules

- Strict TypeScript; treat type errors as failures.
- Early returns over deep nesting.
- Show full file paths when editing (example: `app/api/health/route.ts`).
- Call out required env vars when changing config or auth.
- Smoke test every meaningful change (build, then hit the affected route).

## Anti-patterns

- Do not mark every component `"use client"` by default.
- Do not put business logic in `page.tsx` or route handlers; use `lib/`.
- Do not use `process.env.X!` without Zod validation in `lib/env.ts`.
- Do not commit secrets, `.env.local`, or raw connection strings.
- Do not skip migrations after Prisma schema changes.

## Recipes

Snippet recipes ship under `stackmind_recipes/` after `stackmind init` (health route, Zod env, Prisma client).
