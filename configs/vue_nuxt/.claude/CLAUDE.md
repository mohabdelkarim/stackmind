# CLAUDE.md — Vue / Nuxt

@../AGENTS.md

## Project
Nuxt 4, TypeScript, Vue 3 Composition API, Pinia, Nitro, Vitest.

## Conventions
- `<script setup lang="ts">`
- Pages in `app/pages/`, API in `server/api/`
- Composables for shared logic
- No secrets in client code

## Key files
- `nuxt.config.ts`
- `app/app.vue`
- `server/api/`
- `app/stores/`

## Commands
- `npm run dev`
- `npm run build`
- `npm run test`

## Env
Use `runtimeConfig` / `.env` (never commit real values).

## Expect
Brief plan, full paths, typed Vue/Nuxt code.
