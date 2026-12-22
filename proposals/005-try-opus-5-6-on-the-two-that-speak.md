# 005 Try Claude Opus 5.6 on the two jobs that speak

**When: later, with V4's next paid run. Size: an hour, and about a dollar by my estimate from the token counts in 041.**

**What is new.** `claude-opus-5-6` came out on 21 December 2026, the same day as `claude-sonnet-5-6`, which we use. Read on platform.claude.com on 22 December: 4 dollars for a million tokens in and 20 out, as Opus 5.5. Thinking is always on, medium by default. It is not in `TRIALS` in `evals/assistant/live.mjs`, and decision 041 compared Opus **5.5**.

**Which jobs.** `weigh` and `recall`, the two whose line a person reads. In 041 two readers marked 6 and 5 of 48 answers "no" for Sonnet 5.6 at medium, and 12 and 12 for Opus 5.5 at low. That compares two efforts as well as two models, so it does not say what Opus 5.6 at medium does. Not `understand`: Sonnet reads 94 to 96%, and what matters there is the wait.

**The smallest change.** One row in `TRIALS`, then both jobs at low and at medium on a set nobody has tuned on, marked blind by the same two readers. Look at the slowest twentieth too: the phone waits 12 seconds.

**What would settle it.** It costs twice as much for each token. Unless "no" falls by at least half, Sonnet stays. If it wins, the change is two lines in `jobs.ts`, one price in `relay.ts` and one line in the test that names the models allowed. I tried that and threw it away: the compiler asks for the price, and tests ask for the worst case and the allowed names.

**To check first.** Opus 5.6 needs 30 days of retention at the provider, unless an account is allowed none. The privacy page says "within 30 days", so it fits, but not if we ever ask for no retention.
