# Changelog

## [2.0.1] - 2026-12-22

### Fixed
- Files saved with a BOM (common on Windows) are accepted
- A file as target, or an `mcp.json` that is not an object, is refused before anything is written
- `upgrade` remembers `--no-mcp` and `--mcp-only`
- A second stack in the same folder needs `--force` instead of silently replacing the first
- Extra arguments and `--no-mcp --mcp-only` are rejected
- Automated version bumps also update the kit MCP tables and are committed by the repository owner

## [2.0.0] - 2026-12-22

### Fixed
- Claude Code now reads the shared rules: `CLAUDE.md` imports `AGENTS.md`
- Claude Code now gets the MCP servers, in `.mcp.json`
- `upgrade` updates MCP pins and unedited files instead of treating them as local edits
- Unknown options are rejected (a mistyped `--dryrun` used to install for real)
- Invalid `mcp.json` gives a clear error before anything is written
- `--diff` shows real line diffs
- Version updates follow npm publish dates, so filesystem and memory are no longer frozen
- This changelog is valid UTF-8 again

### Changed
- **Breaking:** archived and deprecated MCP servers are gone. GitHub is now the official remote server, Brave is Brave's own package, Postgres was removed. `upgrade` removes the old entries only if you never edited them
- Kits target Next.js 16, Nuxt 4 and NestJS 12
- Sample apps are built and called over HTTP
- Automated bumps are tested first and committed by `github-actions[bot]`

### Added
- Stack auto detection: `stackmind init`
- `--version`

[auto] - 2026-12-21
Updated
- @notionhq/notion-mcp-server: 2.6.2 -> 2.7.0

[auto] - 2026-12-16
Updated
- @supabase/mcp-server-supabase: 0.21.0 -> 0.22.0

[auto] - 2026-12-10
Updated
- @notionhq/notion-mcp-server: 2.6.1 -> 2.6.2

[auto] - 2026-11-27
Updated
- @supabase/mcp-server-supabase: 0.20.0 -> 0.21.0

[auto] - 2026-11-26
Updated
- @supabase/mcp-server-supabase: 0.19.0 -> 0.20.0

[auto] - 2026-11-20
Updated
- @supabase/mcp-server-supabase: 0.18.0 -> 0.19.0

[auto] - 2026-11-18
Updated
- @supabase/mcp-server-supabase: 0.17.0 -> 0.18.0

[auto] - 2026-11-13
Updated
- @supabase/mcp-server-supabase: 0.16.1 -> 0.17.0

## [1.4.1] - 2026-11-12

### Fixed
- MCP configs now match official server contracts: postgres DSN and filesystem roots are CLI args
- GitHub MCP uses `GITHUB_PERSONAL_ACCESS_TOKEN` (not `GITHUB_TOKEN`)
- Cursor env interpolation uses `${env:NAME}` and `${workspaceFolder}` (no fake `MCP_FS_ROOT` / `POSTGRES_DSN` env keys)
- All `npx` launches pass `-y` so installs are non-interactive
- Version checker no longer treats npm semver `latest` as an upgrade over calendar pins (e.g. `2026.8.31` vs `2.3.0`)
- Restores filesystem/memory calendar pins after auto-updater wrongly moved them to semver `latest`
- `live_smoke` resolves a real Python binary (skips `python_live` locally when only the Windows Store stub exists; still fails in CI)
- `examples/nextjs_live` pinned to Next.js `15.5.29` and Zod `4.6.7` (closes critical Next advisories in the sample)

### Added
- Shared MCP shape + version compare checks wired into `validate`, `doctor`, `cli_smoke`, and `demo_proof`

### Changed
- MCP pins: Notion `2.6.1`, Stripe `0.3.4`, Supabase `0.16.1`


[auto] - 2026-11-11
Updated
- @modelcontextprotocol/server-filesystem: 2.2.0 -> 2.3.0
- @modelcontextprotocol/server-memory: 2.1.0 -> 2.1.1

[auto] - 2026-11-06
Updated
- @supabase/mcp-server-supabase: 0.16.0 -> 0.16.1

[auto] - 2026-11-05
Updated
- @modelcontextprotocol/server-filesystem: 2.1.0 -> 2.2.0
- @modelcontextprotocol/server-memory: 2.0.1 -> 2.1.0
- @stripe/mcp: 0.3.3 -> 0.3.4
- @supabase/mcp-server-supabase: 0.15.0 -> 0.16.0

[auto] - 2026-10-30
Updated
- @notionhq/notion-mcp-server: 2.6.0 -> 2.6.1

[auto] - 2026-10-29
Updated
- @modelcontextprotocol/server-filesystem: 2.0.1 -> 2.1.0
- @modelcontextprotocol/server-memory: 2.0.0 -> 2.0.1
- @supabase/mcp-server-supabase: 0.14.0 -> 0.15.0

[auto] - 2026-10-28
Updated
- @notionhq/notion-mcp-server: 2.5.2 -> 2.6.0

[auto] - 2026-10-26
Updated
- @modelcontextprotocol/server-filesystem: 2.0.0 -> 2.0.1

[auto] - 2026-10-19
Updated
- @modelcontextprotocol/server-filesystem: 1.0.0 -> 2.0.0
- @modelcontextprotocol/server-memory: 1.0.0 -> 2.0.0

[auto] - 2026-10-15
Updated
- @supabase/mcp-server-supabase: 0.13.0 -> 0.14.0

[auto] - 2026-10-12
Updated
- @modelcontextprotocol/server-filesystem: 2026.8.31 -> 1.0.0
- @modelcontextprotocol/server-memory: 2026.8.31 -> 1.0.0

[auto] - 2026-09-21
Updated
- @notionhq/notion-mcp-server: 2.5.1 -> 2.5.2

[auto] - 2026-09-18
Updated
- @supabase/mcp-server-supabase: 0.12.0 -> 0.13.0

[auto] - 2026-09-07
Updated
- @supabase/mcp-server-supabase: 0.11.0 -> 0.12.0

[auto] - 2026-09-01
Updated
- @modelcontextprotocol/server-filesystem: 2026.7.10 -> 2026.8.31
- @modelcontextprotocol/server-memory: 2026.7.4 -> 2026.8.31

[auto] - 2026-08-21
Updated
- @supabase/mcp-server-supabase: 0.10.0 -> 0.11.0

All notable changes to this project will be documented in this file.

## [1.4.0] - 2026-08-15

### Added
- CI workflow: validate, doctor, cli_smoke, eval, demo_proof, live_smoke
- `meta/kit_schema.json` and kit.json schema checks in `npm run validate`
- `stackmind upgrade` (keeps local edits unless `--force`)
- `stackmind init --diff` / `upgrade --diff`
- Deterministic eval harness under `evals/`
- Scoped Cursor rules: api, db, security, tests (per stack depth)
- `recipes/` installed to `stackmind_recipes/` on init
- `npm run cli_smoke`, `npm run eval`, `npm test`, npm publish packaging (`publishConfig`)

### Changed
- Next.js and Python `AGENTS.md` anti-pattern blocks
- Version bump to 1.4.0

## [1.3.0] - 2026-08-15

### Added
- NestJS and Vue/Nuxt free kits
- Live sample apps: `examples/nextjs_live`, `examples/python_live`, `examples/nestjs_live`, `examples/vue_nuxt_live`
- `docs/demo.html` visual demo page
- `npm run live_smoke` for real app smoke/build/pytest
- Automated proof log `docs/PROOF_LOG.md`

### Changed
- Next.js and Python `AGENTS.md` updated from live sample learnings

## [1.2.0] - 2026-08-15

### Added
- `stackmind doctor` health checks
- Per kit `kit.json` discovery for the CLI
- Optional Stripe and Supabase MCP snippets (Next.js)
- `docs/DEMO.md`, `docs/LAUNCH.md`, `docs/ADDING_A_STACK.md`
- `npm run demo_proof` automated install proof

### Changed
- README rewritten as a calm free MIT product page
- Slimmer `CLAUDE.md` files for Next.js and FastAPI
- CONTRIBUTING updated for free only growth and kit.json


### Changed
- Renamed `SETUP_GUIDE.md` and `mcp_config.json` (no hyphen filenames)
- Canonical LICENSE and `.mailmap` under MOHAbdelkarim only
- README focused on discoverability (Cursor, AGENTS.md, MCP, FastAPI, Next.js)

### Removed
- Non canonical contributor identities from publish path (history squash to MOHAbdelkarim)


### Added
- CLI: `stackmind init <stack>` and `stackmind list`
- Canonical `AGENTS.md` as the single source of truth per kit
- Deterministic MCP version updater (no LLM / no API key)
- Applied examples under `examples/nextjs_applied` and `examples/python_applied`
- Next.js MCP snippet pack aligned with Python

### Changed
- Cursor overlays are short glob-scoped `.mdc` files that defer to `AGENTS.md`
- Removed legacy `.cursorrules` from install path
- Workflow renamed to MCP Config Auto Updater
- Dropped Cerebras dependency from automation

### Fixed
- Synced MCP config pins with `meta/versions.json` (filesystem, memory, notion drift)

## Prior auto updates

[auto] - 2026-07-26
Updated
- @notionhq/notion-mcp-server: 2.5.0 -> 2.5.1

[auto] - 2026-07-25
Updated
- @notionhq/notion-mcp-server: 2.4.1 -> 2.5.0

[auto] - 2026-07-10
Updated
- @modelcontextprotocol/server-filesystem: 2026.7.4 -> 2026.7.10

[auto] - 2026-07-05
Updated
- @modelcontextprotocol/server-filesystem: 2026.1.14 -> 2026.7.4
- @modelcontextprotocol/server-memory: 2026.1.26 -> 2026.7.4

[auto] - 2026-06-23
Updated
- @notionhq/notion-mcp-server: 2.4.0 -> 2.4.1

[auto] - 2026-06-18
Updated
- @notionhq/notion-mcp-server: 2.2.1 -> 2.4.0

[auto] - 2026-05-05
Updated
- @modelcontextprotocol/server-filesystem: 2025.1.14 -> 2026.1.14
- @notionhq/notion-mcp-server: 1.3.2 -> 2.2.1
- @modelcontextprotocol/server-memory: 0.6.3 -> 2026.1.26

## [1.0.0] - 2026-05-05

### Added
- Initial release with Next.js 15 and Python/FastAPI configuration kits
- Cursor rules (`.cursorrules` + `.mdc` format)
- `CLAUDE.md` templates for Claude Code
- `AGENTS.md` universal agent configuration
- MCP config snippets for Postgres, GitHub, Filesystem, Brave Search, Notion, Memory
- Automated daily update system via GitHub Actions

