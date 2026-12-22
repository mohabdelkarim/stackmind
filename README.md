<p align="center">
  <img src="docs/assets/stackmind_readme_hero.png" alt="stackmind" width="920" />
</p>

<p align="center">
  <strong>One command gives Cursor and Claude Code the same rules and the same safe MCP setup for your stack.</strong>
</p>

<p align="center">
  <a href="https://github.com/mohabdelkarim/stackmind/actions/workflows/ci.yml"><img src="https://github.com/mohabdelkarim/stackmind/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1a2e24?style=flat-square&labelColor=0e1411" alt="MIT" /></a>
</p>

```bash
npx github:mohabdelkarim/stackmind init
```

The stack is detected from `package.json`, `requirements.txt` or `pyproject.toml`. You can also name it: `init nextjs`, `python`, `nestjs` or `vue_nuxt`.

## Why not just copy a rules file?

- **Both agents, one source.** `AGENTS.md` holds the rules. `CLAUDE.md` imports it. Cursor and Claude Code each get their MCP file in their own syntax.
- **Upgrades that respect your edits.** `upgrade` moves untouched files and servers forward and leaves your changes alone.
- **MCP you can trust.** Versions are pinned, archived and deprecated packages are rejected, and secrets stay in env vars.
- **Kept current.** A scheduled job bumps pins and runs the tests before committing.

## What lands in your repo

| File | Used by |
|------|---------|
| `AGENTS.md` | Every agent that supports it |
| `.claude/CLAUDE.md` | Claude Code |
| `.cursor/rules/*.mdc` | Cursor |
| `.mcp.json` | Claude Code MCP servers |
| `.cursor/mcp.json` | Cursor MCP servers |
| `stackmind.mcp.json` | Reference copy of the kit servers |
| `stackmind_recipes/` | Small snippets (health route, env, migrations) |
| `.stackmind/manifest.json` | What was installed, so upgrades are safe. Commit it |

Existing files are never overwritten unless you pass `--force`. Preview with `--dry-run --diff`.

## Stacks

| Kit | Targets |
|-----|---------|
| `nextjs` | Next.js 16 App Router, React 19, Zod, Prisma 7 |
| `python` | FastAPI, async SQLAlchemy 2, Pydantic v2 |
| `nestjs` | NestJS 12 feature modules |
| `vue_nuxt` | Nuxt 4 `app/` layout, Nitro server routes |

## MCP servers

| Server | Kits | Env var |
|--------|------|---------|
| GitHub (official, remote) | all | `GITHUB_PERSONAL_ACCESS_TOKEN` |
| filesystem, memory | all | none |
| Brave Search | nextjs, python | `BRAVE_API_KEY` |
| Notion | nextjs | `NOTION_TOKEN` |

Each kit folder has optional snippets such as Supabase and Stripe. Claude Code asks you to approve project servers on first run.

## Commands

```text
stackmind list
stackmind init [stack] [dir]     --force --dry-run --diff --no-mcp --mcp-only
stackmind upgrade [stack] [dir]  --force --dry-run --diff
stackmind doctor [dir]
stackmind --version
```

## Upgrading from 1.x

Run `npx github:mohabdelkarim/stackmind upgrade` in your project. Old servers you never edited are replaced or removed. If you edited `CLAUDE.md`, add the line `@../AGENTS.md` yourself.

## Develop

```bash
npm test             # config validation, unit tests, CLI smoke
npm run live_smoke   # builds and calls every sample app
```

New stacks are welcome: [`CONTRIBUTING.md`](CONTRIBUTING.md). Demo page: [`docs/demo.html`](docs/demo.html).

<p align="center"><sub>MIT © MOHAbdelkarim</sub></p>
