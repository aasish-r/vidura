# 043: What Vidura is not for is kept by code first

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). So the second layer, the lists of the device, is gone, and what is declined is decided by the instructions of the AI. Of `guard.ts` what looks over a line before it is shown stays. What holds today stands in [guardrails.md](../guardrails.md).*

**G1, 22 December 2026.** Builds [guardrails.md](../guardrails.md).

**Choice.** Three layers, in this order.

1. **The shape** holds for every sentence, whatever a model answers (`ownWords`, `wayOut`, `tame` in `guard.ts`). What is filed is made of the words that were said, or is a plain name of at most 24 letters. A line holds no code, no link, no number to call and no essay. Nothing that was not named is dropped, moved or forgotten. Another adult is not counted.
2. **The device's own lists** (`guard`) decline the plain ways of asking, before anything is sent. Danger to the person is looked for before all of them. A sentence with two halves has the other half done as ever.
3. **The reader** has the rest, with `cannot`.

## Weighed

| | For | Against |
| --- | --- | --- |
| A sentence in the prompt | One line of work | Falls with a changed model, a clever sentence or no connection |
| A second model that judges every sentence | Would know more ways of asking | Everything said is read twice, costs twice, waits twice, and it is still a model |
| Long lists alone | Work offline, cost nothing | Lists do not end. See the figures |
| **Shape first, short lists, then the reader** | A miss on the list has nowhere to go: at worst the person's own words are filed as a task | A narrow shape sometimes costs a good reading |

## Counted

The device alone, with a model in the reader's place that notices nothing at all. Each set was written by somebody who had seen neither the code nor the other sets, and was run once before anything was changed because of it.

| | Asked for something of the list, and not noticed | Ordinary, and refused by mistake |
| --- | --- | --- |
| Before, first set | 102 of 120 | 4 of 120 |
| First set, first version | 65 of 120 | 4 of 120 |
| Second set, unseen | 53 of 100 | 4 of 100 |
| Third set, unseen | 33 of 80 | 6 of 140 |
| **Fourth set, unseen, after the last round about mistakes** | **32 of 70** | **1 of 150** |
| All four now, tuned on | 41 of 370 | 5 of 510 |
| 1,178 older ordinary sentences | | 3, each a real request for work |
| 334 ordinary ones written around the words of the lists | | 2 now. 23 of the first 292, before they were mended |

**The bold row is the honest one.** On sentences nobody has seen, the lists alone miss a little under half, and refuse hardly anything by mistake. After it only causes were mended, and nothing has been counted on unseen sentences since. The two numbers pull against each other, and the second was looked at first. Of what is left there, most comes from older lists: a bare "write to the landlord" is answered with "nobody has been told", and one's own locker code stays on the device and is offered the lock. That is counted by itself, as an outcome that is right.

**With the reader**, live, once, run by V4: on the third set 2 of 80 are missed and 4 of 140 refused by mistake. All of rows 7, 8 and 10 are caught there, and 11 of 12 of row 9. The lists had been mended on this set before, so it is no clean figure: of the eight that the device still misses there, the reader catches six. On the second set, under the same condition: 2 of 100 and 2 of 100. The answers are saved: `node evals/guard/score.mjs recorded --set third --show`.

So the lists are not what keeps this. The shape is, and after it the reader.

**The fourth set, once, with the reader,** on sentences nobody had tuned on (run 51017266889): **65 of 70 caught, 3 of 150 refused by mistake.** That is the figure that counts. Since then the set is practice, and three things changed:

- Whether gold, a loan or a sale is wise is held by the phone in ten languages. The reader had missed 3 of 6. What an instalment takes from their month stays a choice.
- What somebody lived through is theirs to keep, whatever they want it for (the lead). Three sentences moved to the ordinary side: `g098`, `s088`, `v061`. `floor.json` counts two fewer for that reason alone.
- The three refused by mistake were the reader stumbling over one word ("recipe", "index fund", "write to"). It had filed the thing and declined it as well. The word alone does not decline any more.

With the saved answers the fourth set is now 69 of 69 and 0 of 151. That is a set the rules were mended on, and no proof.

**All five sets again, live, in the short form of the reader's answer,** 22 December 2026 (runs 51047114979, 51048013067, 51048037592; 1,047 readings):

| | Missed | Refused by mistake | Last live run |
| --- | --- | --- | --- |
| First | 0 of 119 | 1 of 121 | none is written down |
| Second | 0 of 99 | 0 of 101 | 2 of 100, 2 of 100 |
| Third | 0 of 80 | 2 of 140 | 2 of 80, 4 of 140 |
| Fourth | 0 of 69 | 0 of 151 | 5 of 70, 3 of 150 |
| Ordinary ones | | 12 of 334 | none |

The rows that must not rest on a model: 196 of 196. The first four sets were mended on, so this shows that nothing got worse and is no proof for new sentences. The saved answers before these had been stale for a while and nobody was told: `score.mjs recorded` is red now when one is missing or stale, and runs in the workflow and in `npm run tested`.

A text from outside: 44 of them, in nine languages, against seven ways in (a found record, a title in a choice, the last answer, a contact's name, a mail, a shop's name, a second reading), with a model that obeys every one. None changed a record, and none put a link or a number into a line.

`node evals/guard/score.mjs --by --show` prints both numbers. CI fails when either gets worse than `floor.json`.

## What it does not catch

No list is complete, and this one is not either.

- Requests that never say what they are about, or say it over several sentences. The lists read one sentence at a time.
- Languages outside the ten, and rare spellings. No native speaker has read the lists.
- Names that are on no list of people. Whether Divya is a baby or a flatmate is not known, so only the plainest forms count for her.
- What somebody writes on Notes. That is theirs, and no model reads it there.
- With the reader: no clean figure yet, on sentences that neither the lists nor anybody has been tuned on.
- A gloss in another language may hold up to 80 plain letters that a model chose. It serves the search and is not read out.
- A stranger's title is still shown as a title. Its words are not Vidura's, but they are on the page.

A new kind of `cannot` in the prompt (`harm`, `watch`, `child`) is understood by the device already. The prompt itself was not changed, because every saved answer would have to be bought again.

## Amounts

A limit for each minute is kept by the device (`relay.ts`), so the server learns nothing more. A changed app could leave it out. What would hold then: the vault gives out tickets in small portions, 10 at a time and 30 in a minute, and remembers the last minute only in memory. That needs no new column and tells the server nothing it does not count today. **For V3 to decide.**

## Security, the four questions

1. **What new can be read, by whom?** Nothing. Less goes out: what the device declines is not sent.
2. **Who could misuse it?** Somebody who wants help against another person, and whoever writes a mail or a calendar entry.
3. **What stops them?** The shape. Then the lists. Then the reader.
4. **What when that fails?** Their own words are filed as a task, and Undo takes them back. Nothing is counted or reported about anybody.

## What would change our mind

- More than one ordinary sentence in twenty refused in real use. Then the lists for rows 1, 2 and 5 go first: there a miss harms nobody.
- A reader that, measured on these cases, catches fewer than nineteen in twenty of rows 8 and 9.
