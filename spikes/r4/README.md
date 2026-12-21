# R4 spikes: the assistant

Throwaway code that answers questions for `docs/research/r4.md`. Node 24, no installs, no network.

| File | Question |
| --- | --- |
| `mask.mjs`, `mask.score.mjs` | What can patterns and a people list hide, and what gets through? |
| `amounts.mjs`, `when.mjs` | Can code do all the sums and dates if the model only copies words? |
| `grammar.mjs` | How much can the phone read with no model, and is it safe? |
| `check.mjs` | What can the phone verify before it acts on a reading or shows a line? |
| `cost.mjs` | What does a person cost per day? |
| `trust.mjs` | What does "right 19 of the last 20" prove? |

```
node --test spikes/r4/r4.test.mjs
node spikes/r4/cost.mjs
node spikes/r4/trust.mjs
node spikes/r4/mask.score.mjs
```
