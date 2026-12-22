# The fifth release set, now used

**Why it is here:** it was run once on the fifth voice round, and its misses in reading were read. They led to changes, so nothing here is unseen any more. Free to read and to tune on. `run.mjs`, `perfect.mjs` and `caught.mjs` take `--set used5`. The cases are as their author wrote them.

90 sentences in seventeen languages and ways of writing, 40 of them English, by seventeen invented people. Everything else is as in `../used4/README.md`.

- `weigh.jsonl` holds its 32 choices and `recall.jsonl` its 16 questions about the past. They were judged by two readers, and what they found is mended by its form ([#13](https://github.com/aasish-r/vidura/issues/13), `packages/assistant/test/weighing.test.ts`).
- **No answers are saved for these sentences on this branch,** so the set is not part of `all` for saved answers. `perfect.mjs` runs it with a reader that is always right.
- Every sealed number is made up: a serial or a first digit that is never given out, or a check digit that is wrong.
