# Next.js 16 MCP servers

Installed by `stackmind init nextjs`:

| Server | Source | Env vars |
|--------|--------|----------|
| github | `https://api.githubcopilot.com/mcp/` | `GITHUB_PERSONAL_ACCESS_TOKEN` |
| filesystem | `@modelcontextprotocol/server-filesystem@2.5.0` | none |
| memory | `@modelcontextprotocol/server-memory@2.2.4` | none |
| brave-search | `@brave/brave-search-mcp-server@2.2.0` | `BRAVE_API_KEY` |
| notion | `@notionhq/notion-mcp-server@2.7.0` | `NOTION_TOKEN` |

- Cursor reads `.cursor/mcp.json` (`${env:NAME}`).
- Claude Code reads `.mcp.json` (`${NAME}`) and asks you to approve project servers on first run.
- Optional servers are in `snippets/`. They are written in Cursor form; for Claude Code, replace `${env:NAME}` with `${NAME}` and add `"type": "http"` to URL servers.
- Never commit real keys. Prefer read only, least privilege tokens.
