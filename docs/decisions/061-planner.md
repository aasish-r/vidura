# 061 · Our own planner, with a solver only in the tests

Proposed by R6, 22 December 2026.

**Choice.** Greedy placement, then an exact search when there are few things, then exact search on small groups. Moving something already placed has a price. Limits count steps and never time. HiGHS checks the answers in tests.

**Weighed**, on 600 invented weeks:
- *Greedy alone.* Under 1 ms. Left out 319 tasks where 287 was the least possible, and moved more than twice as many as it had to after one new hour.
- *HiGHS in the app.* Always the best answer, 4.1 MB, 33 to 137 ms at the median.
- *Our search.* Left out 290, at 2.5 to 101 ms.

**Why.** It is small, runs anywhere JavaScript does, gives the same plan on every device, and each reason it gives is a term in its price.

**What would change our mind.** Testers with full weeks being told "I did not find a place" when there was one.
