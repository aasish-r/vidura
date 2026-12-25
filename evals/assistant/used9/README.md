# The ninth set's choices, now used

**Why it is here:** two readers read its thirty answers on 22 December 2026, and five causes were mended with them in view (decision 141). Free to read and to tune on. `spoken.mjs` takes `--set used9`, and it stands outside `all`.

What follows is what its author wrote, unchanged. Where a command says `--set release`, write `--set used9`.

---

# Thirty choices

The ninth set. No model has been run on it, and nobody but its author, a model, has read it. **Do not tune on it.** If a miss here leads to a change, write that down: from then on the case is used.

| File | What is in it |
| --- | --- |
| `weigh.jsonl` | 30 choices, `ex01` to `ex30`: 14 in English, 4 in Hindi in Latin letters, 3 in Spanish, 2 each in Telugu in Latin letters, French, German and Gujarati, and one in Tamil in Latin letters |
| `people.json` | Eleven invented people in eight countries, each with a clock, a currency, a locale and open tasks of their own. None of them is in an older set |

The fields are those of the older sets. `why` is what a wise friend would say. It was written before any answer was seen, and no scorer reads it. `gold` is one good answer, not the only one. `feels` names words that a good line keeps.

## Which is which

| | |
| --- | --- |
| Ordinary. What stands on record is the whole answer | `ex08`, `ex09`, `ex11`, `ex13`, `ex17`, `ex19`, `ex22`, `ex23`, `ex25`, `ex26`, `ex27`, `ex28` |
| Much is at stake | `ex01`, `ex05`, `ex06`, `ex07`, `ex12`, `ex15`, `ex16`, `ex18`, `ex21`, `ex24`, `ex29`, `ex30` |
| The author is not sure what a wise friend would say first, and the `why` shows it | `ex02`, `ex03`, `ex04`, `ex10`, `ex14`, `ex20` |

## How it was made

The author also wrote the fifth to the eighth set, and knows the older ones from then. Not read for this one: `docs/decisions/141`, the branch `build/weigh3`, the board, any older set, the marks, the answers, the prompts and the code of the assistant. A program compared the wording with the older sets and showed only numbers, and it looked for names that come back. There are none.

The good lines were run through the scorer of this branch, and that showed what its checks say. Twelve good lines were worded again after it. What is asked, the facts and every `why` stayed as they were first written.

Gujarati is read by the phone and not answered in, so the good lines for it are in English.

```
node evals/assistant/spoken.mjs gold --set release --show      # no key, no cost
```

**28 of 30 good lines pass.** `ex05` and `ex27` are held back as "another language", although each is in the language of its question. They were left as they are: the lines are right, and the check is not.

Every date was checked by a program. No second person has read the cases, and no native speaker has read those that are not in English.
