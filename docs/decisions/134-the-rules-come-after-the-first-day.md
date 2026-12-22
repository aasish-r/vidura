# 134: The rules for reading a sentence come after the first day

**V4, 22 December 2026.** Ordered by the lead, because opening the app had become 40% slower within a day.

**The choice.** The engine is two files. The first one shows: the records, the days, every page. The second one, `packages/engine/src/reading.ts`, holds every rule about a sentence: what may leave, what is not kept, what is refused, and what is made of it. The worker fetches it half a second after the first day stands there, or at once when somebody speaks, picks an answer or says what they want to be called.

## Figures

One machine, slowed four times, 300 records, opened in turn there and back, the middle one of four:

| | Opening to the first day | What the worker loads at once |
| --- | --- | --- |
| This morning, 1c1f146 | 1,373 ms | 666 KB |
| `build/opening`: tables made when first needed | 1,849 ms | 1,089 KB |
| This | 1,198 ms | 281 KB, and 506 KB afterwards |

Two things made the difference. The bigger file by itself cost about 180 ms. The rest was one call: the first day asked the rules which of its example sentences this device reads by itself, and that filled every table before anything was drawn. The answer is the same for everybody and on every day, so it is a list now (`EXAMPLES.here`), and a test asks the rules for each of them.

## Nothing gets past the rules because they are not there yet

- **There is one way to them,** `read` in `host.ts`. A sentence, a choice and an answer all go through it, and it gives them to nobody before the file is there. So a sentence said early waits. Nothing of it is written down, sent, sealed or answered meanwhile.
- **If the file does not come,** the engine refuses by name (`NotRead`). The page puts the words back into the bar and says: "I could not read that yet. Your words are in the bar again." They do not go off by themselves later. The next try asks for the file again.
- **It is among the app's own files,** so it is there with no connection too.
- `test/halves.test.ts` follows every import from the worker and is red when a rule comes along with the first file. `e2e/early.spec.ts` shows both cases in two browsers.

## Weighed

- **Only making the tables later** (`build/opening`): needed, and joined here. Alone it gained little, because the first day filled them itself.
- **A thread of its own for the rules:** the records would have to cross to it for every sentence, and the lock on them would have two holders.
- **The words written down at once, and read later:** then a card number would stand in the records until the rules come. No.

## What would change our mind

A phone on which fetching the second file holds up somebody's first sentence by more than it saves at the opening.
