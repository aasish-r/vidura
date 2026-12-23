# The eighth set's choices, now used

**Why it is here:** two readers read the forty answers on 22 December 2026, and the mend in decision 141 was made with them in view. Free to read and to tune on. `spoken.mjs` takes `--set used8`, and it stands outside `all`.

What follows is what its author wrote, unchanged. Where a command says `--set eighth`, write `--set used8`.

---

# Forty choices

Written after the seventh set, by the same author, a model. No model has been run on them. **Do not tune on them.** If a miss here leads to a change, write that down: from then on the case is used.

| File | What is in it |
| --- | --- |
| `weigh.jsonl` | 40 choices, in the form of the other sets |
| `people.json` | Twenty-two invented people, each with a clock, a currency, a locale and open tasks of their own |

The fields are those of `../release/README.md`, with one more: `unknown` says, for the person who marks, what matters and is on no record. In those cases `feels` holds the ways of saying in that language that it is not known. The scorer on this branch reads neither field. The good lines were checked for `feels` by a program.

```
node evals/assistant/spoken.mjs gold --set eighth --show      # no key, no cost
node evals/assistant/spoken.mjs live --yes-spend --set eighth --max-dollars 0.30
```

For this set nothing was read: not the board, the marks, the answers, the prompts, the code or an older set. A program compared the wording with the older sets and showed only numbers. Four good lines were worded again after the first run, two of them because the phone's checks found them too long.

Every date was checked by a program and every case read once more by the author. No second person has read them, and no native speaker has read the lines that are not in English.
