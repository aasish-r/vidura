# Spike R6: the model of a life

Settles the questions in `docs/research/r6.md`. Not product code, but the builders should start from `src/schema.ts`, `src/schema.sql` and the tests.

```sh
cd spikes/r6
npm install --ignore-scripts
npm test                      # 66 tests, about 10 seconds
npm run types
node bench/plan.ts 200        # greedy, search and HiGHS on generated weeks, about 2 minutes
node bench/db.ts 50000        # SQLite and memory
node bench/search.ts 5000     # the fifty questions
python3 bench/mutants.py      # breaks the code in 12 places; every line must say "caught"
```

Needs Node 24 or later. HiGHS, fast-check and TypeScript are for tests only; `src/` imports nothing.

| File | What it holds |
| --- | --- |
| `src/schema.ts` | Thing, happening, effect; `wrong()`, the rules one record must keep |
| `src/schema.sql` | The readable database on the device |
| `src/time.ts` | Clock time, zones, the day as lived, repeating rules |
| `src/store.ts` | Changes, merging, undo, the pieces sent to each audience |
| `src/futures.ts` | Two futures: `weigh`, `ways`, `choose` |
| `src/plan.ts` | Placing things: greedy, search, and the integer program used as a check |
| `src/lines.ts`, `src/coach.ts` | Buckets, gaps, paths; the one step |
| `src/facts.ts`, `src/proof.ts` | What the assistant and money teams asked for |
| `src/search.ts` | Folding, matching, ranking |
| `src/screens.ts` | The questions behind the screens |
| `src/meera.ts` | Meera's Thursday as records. Guesses are marked ASSUMED |
