# 173. A browser that does not answer

**Choice.** The engine's thread knows what it has asked the browser about its own store, and when: its lock, the small database beside the records, the folder, each file. After ten seconds without an answer it asks one more, small question: which locks are there?
- **That one is answered and the first is not:** the answer is lost. The client ends this thread and begins another, which asks again and waits twice as long before it does the same.
- **That one is not answered either:** the browser is busy or asleep. The thread waits, and the page says so: "Your browser does not answer when I ask for your records. I keep asking." Only after a minute is a new thread tried.
- **Another window has the lock:** nothing is lost, and it is waited for as before.

**Why.** On the simulated iPhone the first start stood still three times on 23 December, and the browser did not even say which locks there are. There the answer was late and not lost: on another one it came by itself after 29.9 seconds. But none of these waits had an end, and with an answer that is lost the page showed the word "Vidura" for good.

**Weighed.**
- *A new thread after ten seconds, whatever the reason.* This was built first. A thread reads all of the engine again, so on a machine that is only slow it makes that worse.
- *Load the whole page again.* It helps as well, but a page that loads itself again and again is worse than a sentence.
- *Wait and say so, and no more.* A lost answer never comes.

What was asked meanwhile is asked again, but only if the thread before never had the records.

**Not covered.** The fetch of SQLite itself: a slow line and one that is dead look alike. It is to get a line of its own.

**What would change our mind.** A real phone that loses answers and needs longer than this, or one that answers the small question and only takes its time with the others.

Held by: `packages/engine/test/patience.test.ts` "another question is answered and this one is not"; `packages/engine/test/patience.test.ts` "only busy"; `packages/engine/e2e/silent.mjs` "the engine begins again"; `packages/engine/e2e/silent.mjs` "that is no silence of the browser"

Seen in Chromium and WebKit. Firefox runs it on GitHub only.
