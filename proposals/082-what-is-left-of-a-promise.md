# 082 What is left of a promise: "It fits", while 14 hours are forgotten

**When: now, with V4's other points before the next version goes online. Size: three lines in the core, two tests and a planted fault; the patch is there.** For V4, on `build/plan-read`.

**What is wrong.** Somebody keeps "Take on the Meridian website, 14 hours, due the 8th" as a plan: 8 hours on Monday, 6 on Tuesday. The week goes otherwise, and nothing is ticked. On Wednesday they are asked for something new. The page says "It fits", and the website is not in the picture, not in the free hours and not named. On Thursday it is back, with all 14 hours, also where 8 of them were ticked as done.

**Proof:** [`082/counts.mts`](082/counts.mts), on `main` b7f1d885; the same on `build/plan-read` 8d4f7695. Hours of the website that a new look counts, up to Friday 8:

| Asked on | Mon | Tue | Wed | Thu |
| --- | --- | --- | --- | --- |
| nothing marked, today | 14 | 6 | **0** | 14 |
| nothing marked, with the patch | 14 | 14 | 14 | 14 |
| 8 hours ticked, today | 6 | 6 | **0** | **14** |
| 8 hours ticked, with the patch | 6 | 6 | 6 | 6 |

Asked on Wednesday for 60 more hours by the 8th, `main` says "It fits". Free are 50 and not 64.

**The cause.** `lookAhead` counts an older promise only if it has no plan at all, and it looks for plans from yesterday on. So a piece of yesterday hides the whole promise for a day, and a piece still to come hides those that went by unmarked. Where it does count, it takes the full length (`t.minutes`) and not what is left. Every keeping of a look makes such pieces, so everybody who uses the page gets there.

**The change,** tried: [`082/left.patch`](082/left.patch). One function says what is left of a promise: its length, without the pieces that are done and without those still ahead. Both places ask it.

**Checked with it on 1dc6e481:** types, the 149 tests of `core`, and the 1,885 of `engine`: 1,884 green, none red, one skipped. On `build/plan-read`: 142 tests of the look, none red. They were green without it too, so no test holds this. **Not run:** lint, sizes, planted faults, a page. It fits on b7f1d885.

**One question for the LEAD.** Nobody said whether the hours that went by were worked. I count them as still to be done, as the code does today from the second day on. The page could add "I count the 8 hours of Monday as still to be done"; the patch does not.

**Not the same as U2's find** by dice (free hours after the picture): I did not try whether this mends it.

**The four questions:** nothing new is read, kept or sent.
