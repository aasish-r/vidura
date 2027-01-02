# 257: Hours that are named for some days hold for those days

**1 January 2027. The owner decided it.** Asked whether "This week I work until 7" shall hold for that week only: "Obviously".

Held by: `packages/engine/test/this-week.test.ts` "from an empty app", "each stretch holds on its own days", "said in the middle of the week", "from now on", "the later sentence holds", "a look ahead counts the same hours", "a day off stays one", "two devices", "switched off", "the version that is online beside ours"; `apps/web/e2e/switched-on.spec.ts` "the usual hours stay"

## The choice

- **A stretch is a record of its own beside the usual hours**: the same kind of thing that repeats, with a first and a last day in its rule, and one field, `forDays`, with the sentence that said so. On its days it stands in place of the usual hours. These are never written to, so they come back by themselves, and Undo takes away one record.
- **One place decides which hours hold on a day** (`hoursOnly` in the store, asked by `between`). The week page, the day, the plan, the look ahead and the answer all read from there.
- **What was said last holds.** All of one sentence holds together: two parts of a day, or this week and the next one.
- **Only the days that were named.** Monday to Wednesday until seven leaves Thursday as it is. Days that are over keep what they had.
- **"From now on" changes the usual hours,** as before. What was named for some days stays, and the answer says so.
- **One day alone, with nothing that says "each week",** may be that day or a beginning. Then it is that day only, the line names it ("Tomorrow until 13:00. From Wednesday as before."), and Undo stands beside it.
- **A day off stays one.** Taken before, it is left out of the stretch and the line says so. Taken in such a week, both hours of that day go, or Undo of the stretch would bring work back onto it.
- **Hours for some days say nothing about the others.** Where nobody has told the usual ones, a look ahead takes the same eight hours as before for the other days, and says so.

## What an older version does with it

The record is marked with format 3 ([064](064-a-record-nobody-can-read.md)). An older version would lay both hours on top of each other, so it sets the record aside: it goes on with the usual hours, its bell says that a newer Vidura wrote something, and it never writes over it. Once it is updated it shows the stretch. New usual hours that are told on the older one arrive here, and the stretch stands.

## Switched on, 1 January 2027

`SOME_DAYS` in `apps/web/src/some-days.ts`, and the switch of the same name for the wording in `packages/assistant/src/prompts/act.ts`. Both are on, or both are off. Off, such hours become the usual ones, and the answer says so. The version that reads format 3 was online before. What another device wrote counts either way.

An app from before this, beside a relay with the new wording, still makes hours for some days the usual ones, as it did, and says so. So the app and the relay go online together.

## What the AI is told

The form of its acts has all that is needed: `day`, `until` and `from`. In recorded answers it already gives the first and the last day of a week. Three things its instructions do not say: one day alone has both days, "from now on" has neither, and an hour that was not said is the usual one. The new wording lies beside the old one in `packages/assistant/src/prompts/act.ts`, with a switch of its own. These sentences were for the run that tried it, each said by somebody who works Monday to Friday, 9 to 5, on Monday 28 December 2026:

| Sentence | What should come back |
| --- | --- |
| This week I work until 7 | 09:00 to 19:00, 28 December to 1 January |
| I'm working till 8 until Friday | 09:00 to 20:00, 28 December to 1 January |
| Tomorrow I work until 1 | 09:00 to 13:00, 29 December, as first and last day |
| Next week I start at 10 | 10:00 to 17:00, 4 to 8 January |
| From the 12th to the 16th I work 10 to 7 | 10:00 to 19:00, 12 to 16 January |
| On Saturday I have to work from 10 to 1 | 10:00 to 13:00, 2 January, as first and last day |
| From now on I work until 6 | 09:00 to 18:00, without days |
| From February I work 10 to 6 | 10:00 to 18:00, from 1 February, without a last day |
| Normally I work 9 to 5, but this week until 7 | both, the second with its days |
| I worked until 7 yesterday | no hours of work: it is something that happened |

## Four questions

What new can be read, and by whom: nothing, and nothing more leaves the device. Who could misuse it: nobody new. What stops a wrong answer: only real days, at most two years ahead, and 1 to 16 hours. What happens when that fails: nothing is written, and the line says so.

## Usual hours that begin later, and a day with hours of its own (2 January 2027)

Held by: `packages/engine/test/hours-later.test.ts` "begins in February", "do not count today", "takes the place of hours", "the other is named", "no day counts twice", "it reads hours that begin later"

- **"From February I work 10 to 6" begins in February.** It began at once, although the AI gave the day. The hours of now end on the day before, and the answer says both. Every version can read it: these are two rules of the usual kind.
- **Until then nothing of it counts:** not for the AI, not for the longest day, and not for hours of this week.
- **"From now on" takes the place of what was to begin later,** and says so. What was said last holds.
- **"Monday to Thursday 9 to 5, Friday until 1" is five days.** Friday had nothing, and the other four had both. Where two stretches meet on a day, that day has the hours that were said for fewer days. Two that do not meet both stand.
- **Two beginnings in one sentence:** the first is written, and the other one is named as not done.

The AI's instructions are as they were. What it gives for the first sentence was asked of the real AI on 1 January (`week8`); for the second one nobody has asked it yet.

## Weighed

- **End the usual hours, and begin them anew after the stretch.** Every version can read that. But two devices that are apart then write the usual hours twice, and "from now on" in such a week has three records to put right.
- **Write each day by itself.** Also readable everywhere, and up to sixty records for one sentence, which hang on usual hours that may change meanwhile.

## Not covered

Two devices that change the usual hours while they are apart, on two different days: both stretches then stand on the same days, and the hours count twice. It was so before, and hours that begin later can come to it too.

## What would change our mind

If many take a stretch back right after they said it, it is heard too often, and then it is asked.

## What the run with the real AI showed, 1 January 2027

Nine of the ten held. "Normally I work 9 to 5, but this week until 7" gave only this week, because the usual hours were on record already. The instructions now say that this is two acts, and the sentence then held. The others were not asked again after that change. The ten stand as `week1` to `week10` in `evals/road/tries.jsonl`. Both switches were off in that run's version and went on the same day, by the owner's decision, without another paid run: what was decided and what was not asked stands in [255](255-a-medicine-is-a-repeating-task.md#switched-on-without-the-large-set-about-danger).
