# 009 What came back from the model is kept from the first day

**When: before the first testers. It cannot be made up later. Size: half a day.**

**What is missing.** The philosophy says of every model job: "The log holds the job's name, the masked text that went, **what came back**, and any correction … it cannot be rebuilt later, so it is kept from the first day." We keep the job's name and what went. What came back is thrown away, and nothing says which model or prompt wrote it.

**Proof.** `sent` is `{ job, text }` on `build/first`, `voice4`, `guardrails`, `fix-records` and `measure`. I let three different things go wrong on `build/fix-server` 5ac4b49 and looked at all that was left on the device:

| What happened | What the person sees | What is left to find it by |
| --- | --- | --- |
| Our own code failed | "That one did not work. Your words are kept." | nothing |
| The model answered nonsense | a question back | what went |
| The model was right and our rule threw it away (006) | "Kept." | what went, and the wrong result |

In the third row nobody can tell afterwards whether the model or our code was wrong. That is the first question for each bad reading, and with a new model it is the only one.

Issue 11 makes it sharper. A better prompt no longer has a new number, which is right, so from then on not even the app knows which prompt answered.

**What it costs to leave.** The first ten people cannot be counted, so their bad readings are the most valuable thing they give us. Without this we have a sentence and a guess. The evaluation sets grow from real misses only if the miss is there.

**The smallest change.**
- An entry in `sent` gets `got`, the answer as it came, and `by`, a short mark that the relay puts beside its answer (model, effort, and a fingerprint of the prompt). An app of today reads only `out` and `no`, so one more field does it no harm.
- When our own code fails, the entry gets the class of the error and its place, never its message. `where()` in `workers/shared/src/log.ts` does exactly that for the server.
- Nothing new is shown and nothing new is sent. "Share this turn" in the philosophy can be built on it when it is wanted. I found nobody who has that task.

**Size on the disk.** An answer to a reading is 168 characters in the middle and 552 at most (406 saved ones). At 25 sentences a day that is about 1.5 MB a year before squeezing.

**The four questions.** New to read: the model's answer to one's own sentence, on one's own devices and in the locked copy. Who could misuse it: whoever can open the records already. What stops them: the same lock. When that fails: they read little that the sentence beside it does not say. It has to go when the sentence is forgotten, and that needs a test.

**Touches.** `hands.ts`, `turn.ts`, `turns.ts`, `relay.ts` in the engine, one line in the relay. Best with 007, in the same place.
