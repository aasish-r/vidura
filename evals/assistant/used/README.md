# The used release sets

**Why they are here:** two independent readers marked real answers to these cases on 22 December 2026. The marks led to changes in the prompts and the code, so nothing here is unseen any more. It is free to read and to tune on. `run.mjs` and `spoken.mjs` take `--set used`.

| | First set | Second set |
| --- | --- | --- |
| People | Eight | Ten more |
| Names of the cases | `n01`, `nw01`, `nr01` and on | `q01`, `qw01`, `qr01` and on |
| Sentences, `cases.jsonl` | 80 | 80 |
| Choices, `weigh.jsonl` | 24 | 24 |
| Questions, `recall.jsonl` | 24 | 24 |

`people.json` holds the eighteen invented people. Each has a clock, a country, a currency and open tasks of their own. `phone.mjs` writes money as that country does.

- **`gold`** is a good line written by hand. `spoken.mjs gold` runs every one through the same checks as a model's line, and all must pass. The lines were rewritten in the third voice round, to the rules in `docs/design/voice.md`.
- **`expect.feels`** names the detail a good line keeps: the one that carries the feeling ("first since Monday"), the person's own rule, or who can tell when the phone cannot. Any one of the words is enough.
- In `nw19` the fact is in the person's own words, "Aaram ka din". In the second set nothing that is asked, and no fact, was changed.

Some facts here are thinner than the app's own: a thing that is "shorter" without saying by how much, a way that is offered although sleep is lost, and a bike whose sale is said to cost nothing. In `qw15` one more week at home on 5 January would not really miss the end of a quarter. In `qw16` a check on stitches six weeks after the operation is unlikely.

No native speaker has read the lines that are not in English.
