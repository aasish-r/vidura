# 091 "Plan my week" finds no room for work that the look ahead lays out

**When: before the first invite. Size: about ten lines, but one thing is open (below).** For V4, whose look ahead it is.

**What is wrong.** Two parts of the app put work into free hours, by different rules. The look ahead ([196](https://github.com/aasish-r/vidura/blob/main/docs/decisions/196-the-plan-before-and-after-a-new-yes.md)) uses the hours of work and cuts long work into pieces. "Plan my week" (`planWeek`) never cuts, and keeps everything that is not marked as work **out** of the hours of work. A task that was said in words is not marked as work. The same job gets two answers.

**Proof:** [`091/two.mts`](091/two.mts), on 4da250d1, without a model. An empty app on Monday at 9 am, "I work 9 to 5 on weekdays", then the pitch deck, due Friday of next week (8 January).

| Length | Taken on, "Keep this plan" | "Finish the pitch deck …", then "Plan my week" |
| --- | --- | --- |
| 2 hours | today, 09:00 | today, **17:00, after work** |
| 6 hours | today, 09:00 | **Saturday, 09:00** |
| 14 hours | today and Tuesday | **"No placed. One did not fit."** |
| 20 hours | today to Wednesday | **"No placed. One did not fit."** |

Ten working days are free. "Plan my week" is one of the sentences that the app itself offers to somebody new.

**What it costs to leave it.** The line of the first page is "shows how your plan changes". Whoever tries both sees that Vidura does not agree with itself, and the worse answer sends them to work on a Saturday.

**The change,** tried: [`091/one-planner.patch`](091/one-planner.patch). "Plan my week" gives work with a length and a last day to `lookAhead`, which can already take a task that is on the list (`mine`), with nothing moving for it (`still`). Errands go into what is left, as before. The table's two columns are then the same, in every row.

In 60 lives by dice ([`091/mix.mts`](091/mix.mts)) nothing overlaps and nothing is late, before and after. Works with a last day that got no hours: 6 before, 1 after. 207 tests nearest to it are green.

**Open, and V4's to settle**
- **The first opening gets 4.5 KB too big,** because `lookAhead` comes along with the filing. It has to be fetched when it is needed, as the look ahead is. My patch does not do that, so it cannot join as it is.
- "Plan tomorrow" still goes the old way.
- The page behind the answer (`planned`) counts pieces, and the line counts works.

**Beside it, one line:** when nothing fits, the answer is "No placed. One did not fit." It should be a sentence: "I found no room for it this week." The same in the other languages.

**Not run:** the whole unit run, the planted faults, pages, Android.

**The four questions:** nothing new is read, kept or sent.
