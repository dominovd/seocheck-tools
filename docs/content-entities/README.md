# content-entities: keyword and entity pass on the 20 tool pages

Same process as mictoo/docs/content-entities: DeepSeek drafts edits, Claude reviews them, accepted edits go into the pages, the audit is re-run.

## Files

- `keyword-rules.md`: density and placement rules, adapted from mictoo.
- `facts.md`: product facts and compliance copy rules every edit must respect.
- `keywords.json`: main keyword and core phrase per page (used by the audit).
- `briefs.json`: per page: keyword, variants, targets with the 2026-12-05 baseline, entities from the Google top, verified platform facts with official sources, claims not to state, search-style questions, tasks.
- `entities/<slug>.json`: raw research per page (top pages read, entities with coverage, facts, unverified claims). Source for `briefs.json`.
- `drafts/<slug>.json`: DeepSeek output, written by the script. Not applied automatically.

## Run

```
# key in .env.local or the environment
echo 'DEEPSEEK_API_KEY=sk-...' >> .env.local

node scripts/content-drafts.mjs --only youtube-tag-generator   # one page first
node scripts/content-drafts.mjs                                # all 20
node scripts/content-drafts.mjs --dry                          # prompts only, no API call
```

Model: `deepseek-chat` (override with `DEEPSEEK_MODEL`). One call per page, about 30 KB of prompt each.

Each draft lists edits as `find` / `replace` pairs against `app/tools/<slug>/page.tsx`. Edits whose `find` is not in the file exactly once are rejected by the script. Edits that add an em dash, score or percent wording, new numbers, hype words or the keyword twice in one sentence are flagged for review.

## Audit

```
node scripts/content-audit.mjs --base http://localhost:3000 --out /tmp/audit.json
```

Needs Playwright. Counts on the rendered page without the site header and footer.
