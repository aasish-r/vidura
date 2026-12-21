# R7 spikes

No dependencies except in `preview.mjs`. Node 24.

| File | What it settles | Run |
| --- | --- | --- |
| `contrast.mjs` | Contrast of every pair in both themes, from `docs/design/tokens.json` | `node spikes/r7/contrast.mjs` |
| `audit.mjs` | Links and buttons on the drawn screens lower than 44 px | `node spikes/r7/audit.mjs` |
| `r7.test.mjs` | Contrast, persona records, and the forty example lines | `node --test spikes/r7/r7.test.mjs` |
| `reviews.mjs` | What low-star reviews complain about. Reads Apple's public review feeds, prints counts only | `node spikes/r7/reviews.mjs` |
| `preview.mjs` | Repaints eight screens in the dark theme, and counts what breaks at 130% and 200% text | In CI, `.github/workflows/r7-preview.yml`, on this branch only. Needs Playwright |

`preview.mjs` paints over the drawn screens by guessing each colour's role from its place. It previews the colours. The product must use the role names.
