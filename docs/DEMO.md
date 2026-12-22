# Demo and proof

stackmind is proven with automated installs plus live sample apps under `examples/*_live`.

## Visual demo

Open [demo.html](demo.html) in a browser (or screen record it for social posts).

GitHub file link: https://github.com/mohabdelkarim/stackmind/blob/main/docs/demo.html

## Automated proof

```bash
npm test            # installs every kit into temp folders and checks the result
npm run live_smoke  # builds the sample apps and calls their health endpoints
```

## Before / after

| Before | After |
|--------|-------|
| Agent invents random folders | Follows kit structure (`app/`, `lib/`, or Nest/Nuxt layouts) |
| Client Components everywhere (Next) | Server Components by default |
| Fat FastAPI routers | Thin `app/api` + `app/services` |
| Unpinned MCP | Pinned `@package@version` in `.cursor/mcp.json` |

