# 173. A browser that does not answer

**Choice.** The engine's thread gives the browser ten seconds for each answer about its own store: who holds the lock, the small database beside the records, the folder, the files. Without one the client ends that thread and begins another, which waits twice as long, and so on. From the second one on the page says it after two seconds: "Your browser does not answer when I ask for your records. I keep asking."

**Why.** On the simulated iPhone the first start stood still three times on 23 December, and the browser did not even say which locks there are. None of these waits had an end. The page would have shown the word "Vidura" for good.

**Weighed.**
- *Wait longer and say so.* A question that got no answer may never get one, but a new one did (`packages/engine/e2e/awake.mjs`).
- *Load the whole page again.* It helps as well, but a half-written sentence flickers, and a page that loads itself again and again is worse than a sentence.
- *A new thread.* Chosen. What was asked meanwhile is asked again, but only if the thread before never had the records.

**Not covered.** The fetch of SQLite itself. A slow line and one that is dead look alike, and beginning again would throw away what has come.

**What would change our mind.** A phone that needs more than ten seconds when all is well: it would begin twice for nothing.

Held by: `packages/engine/e2e/silent.mjs` "the engine begins again"; `packages/engine/e2e/silent.mjs` "each time waits longer"; `packages/engine/e2e/silent.mjs` "that is no silence of the browser"

Seen in Chromium and WebKit. Firefox runs it on GitHub only.
