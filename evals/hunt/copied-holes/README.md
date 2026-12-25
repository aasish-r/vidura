# Lives with a restored copy and a hole

A player for #109: three devices write, read, fold and forget, and in between a box goes bad or a device comes back from an old copy. It judges, but it is no part of `npm test`: the four stories in `fail.txt` fail until #109 is mended. Then they belong into `packages/sync/test/going-on.test.ts`.

- Dice, for so many seconds: `SECS=50 node evals/hunt/copied-holes/lives.ts`; with copies: `COPY=1` before it.
- The four: `COPY=1 LIST=evals/hunt/copied-holes/fail.txt node evals/hunt/copied-holes/lives.ts`
- One story: `STORY="a write p 0,b jot p 0,..." node evals/hunt/copied-holes/lives.ts`
