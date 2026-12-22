# R4 spikes: the assistant

Two calculations behind `docs/research/r4.md`. Everything else that was here is now real code in `packages/assistant`, and its scores are in `evals/`.

| File | Question |
| --- | --- |
| `cost.mjs` | What does a person cost per day? It reads the prompts from the package. |
| `trust.mjs` | What does "right 19 of the last 20" prove? The rule in `packages/assistant/src/guess.ts` comes from it. |

```
node spikes/r4/cost.mjs
node spikes/r4/trust.mjs
```
