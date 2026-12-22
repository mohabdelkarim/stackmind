# Eval harness

Deterministic coverage checks that each kit contains the guidance needed for fixed prompts.

```bash
npm run eval
```

- `cases/*.json` — prompt + `must_contain` needles (empty corpus must miss; kit corpus must hit)
- `fixtures/*.md` — human readable before/after behavior notes for demos

This does not call an LLM. It is a regression guard: it shows the guidance is still in the kit, not that an agent follows it.
