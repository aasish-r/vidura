# 134: The rules for reading a sentence come after the first day

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). The rules for reading are gone. The second file stays, with what is left to do about a sentence.*

**V4, 22 December 2026.** Ordered by the lead, because opening the app had become 40% slower within a day.

**The choice.** The engine is two files. The first one shows: the records, the days, every page. The second one, `packages/engine/src/reading.ts`, holds every rule about a sentence: what may leave, what is not kept, what is refused, and what is made of it. The worker fetches it half a second after the first day stands there, or at once when somebody speaks, picks an answer or says what they want to be called.

## Figures

One machine, slowed four times, 300 records, the middle one of three to seven. The versions were opened in turn, there and back:

| | Opening to the first day | First sentence, 3 to 5 seconds later | One said as the day appears |
| --- | --- | --- | --- |
| This morning, 1c1f146 | 1,408 ms | 440 to 490 ms | 470 ms |
| `trial/next` 39b6e78 | 1,900 ms | 1,470 ms | 1,450 ms |
| This | 1,162 ms | 400 to 460 ms | 1,850 ms |

The worker loads 281 KB at once and 506 KB afterwards. This morning it was 666 KB, and 1,089 KB with only the tables made later.

**What it costs:** a sentence said in the very moment the day appears waits for the rules, and that takes longer than it did this morning. Counted from the opening its answer still comes sooner than on `trial/next` 39b6e78 (3.0 s for 3.4 s), and later than this morning (1.9 s).

Two things made the difference. The bigger file by itself cost about 180 ms. The rest was one call: the first day asked the rules which of its example sentences this device reads by itself, and that filled every table before anything was drawn. The answer is the same for everybody and on every day, so it is a list now (`EXAMPLES.here`), and a test asks the rules for each of them.

## The practice

To load the rules is not enough. A browser reads a long expression only when it first runs, and all of them together took two seconds on a slow phone, in the first sentence of the day. It does so once for plain letters and once more for words with any other sign in them, such as ₹. So in the quiet after the first day four sentences are read that nobody said (`packages/assistant/src/practice.ts`), in some 240 small pieces with room for everything else between them. Their hands hold nothing: nothing is looked up, written down, sent or shown, and a test says so.

## Expressions that are ready at once

Most of what was left was one flag. With `i` and `u` together a browser works out for every letter class which other letters it stands for, some twenty long lists at 3 to 15 ms each, and each of them up to four times. `packages/assistant/src/even.ts` puts text and words into small letters instead and compares those. And where a text holds only plain letters, "any letter" is a to z, so a light version of the same expression serves it. No word of any list changed. A test goes through all 3,000 letters that have another form, and random sentences are asked both ways.

| Slowed four times, middle of four | Before | After |
| --- | --- | --- |
| One said as the day appears, 300 records | 2,130 ms | 1,310 ms |
| The same with 50,000 records, a life used every day | 3,870 ms | 3,600 ms |
| The same after years away | 5,240 ms | 4,490 ms |

**With 50,000 records most of that wait is for the records and not for the rules:** the day is drawn from the few around today, and the rest is still being read for about 2.3 seconds. Nothing is written before all of them are there, and that stays. What would shorten it is to read the old half of the history only when somebody asks for it. That is a change to the core and was not made.

**"The first day after years away" says something else than its name.** It is measured in a browser that never opened the app before. The same build needs 1,512 ms for a life used every day and 1,597 for one left for years, both in such a browser. Old values are now taken off the disk after the first day stands there and not while a sentence is read, and a minute after the opening at the latest, whoever is speaking. **The promise does not wait for that:** what a person may see of the history (`History` in `packages/core/src/store.ts`) holds no value that is older than thirty days, for an undo, a page or an export, whether it still lies on the disk or not. What sends, merges and folds reads the history as it lies there, because two devices whose clocks differ must not work with two of them. **Whose clock:** what is shown goes by the best one there is at the moment. What leaves the disk goes by the server's where there is a vault, and waits for its word. And what this device wrote since it was opened is never old, whatever its clock says.

## The first opening in a new browser (22 December, evening)

The lead asked for 800 ms on a fair machine with 50,000 records, where it was near 1,000. Looked at first, then changed: a trace of one opening, and after each step both versions in turn, each opening on a fresh copy of the same records.

| Step | Middle of five to seven, slowed four times, on one machine about half as fast as the fair one |
| --- | --- |
| Before | 1,394 ms (1,361 to 1,455) |
| The first look only looks | about 175 less |
| The thread starts before the page's script has been read | about 65 less |
| Today goes along with the first look | about 30 less |
| SQLite is made ready beside the thread | about 55 less |

**On GitHub's machine, nearly a fair one (735 ms of 720): 794 ms for the middle of five, 885 for the slowest,** which is 778 and 867 on a fair machine. Five openings of a life used every day took 737 to 793.

- **The largest part was a slip of this very decision.** The day after some years is made by a small engine of its own that holds only the records around today. Nobody had told it that a day is still to be shown, so it fetched the rules at once, in front of the day it was making. That was so at every opening with more than 3,000 records. It answers now and does nothing by itself, and a test counts how often the rules are fetched.
- **A browser starts a thread only when the page's script takes a break,** and ours draws the whole first page in one go. So a file of half a kilobyte (`apps/web/src/early.ts`) comes before it and asks for the thread, and the page takes one turn's break before it draws. A thread that has not been told to open touches no records.
- **The page would ask for today a moment later in any case.** The thread works it out before it reads on, and sends it along. It counts once and only until the engine is there.
- **SQLite's program** was fetched only after the thread had read all of its own code. The page compiles it meanwhile and hands it over. If it cannot, the thread fetches it itself, with three tries.
- **The price:** the empty page with its bar stands some 40 ms later on that machine, because the thread now has work at the same time.

## Later: a sentence said as the day appears

With 50,000 records such a sentence waited over three seconds on a slow phone: one to read everything, 0.4 to put it together, and more than one and a half to read the sentence and answer. In turn on one machine, five openings each, the middle wait went from 3,224 ms to 2,488. The first day is as fast as before.

- **The old half of the history comes later.** After some years nearly every change is too old to be undone and says only which fields it wrote. Reading those took more than a quarter of the time, and an ordinary sentence asks for none of them. They stay on the disk until somebody asks (`Log` in `packages/core/src/store.ts`) or until a quiet moment. Whoever asks for one, or walks through all, gets all of them, so nothing can be missing, only slower. A change that can still be undone is always read at once, whatever its date. `packages/core/test/later.test.ts` asks two stores the same things in any order, one that read everything and one that did not.
- **One sentence draws the pages once.** It changes the records up to three times, and every page was made again each time. Now they are made when the answer is there, or as soon as the sentence waits for something itself, such as a model.
- **The practice waits for a sentence.** On a slow phone it began in the middle of the real one.
- **Two walks through all records are gone** that nobody needed: one for what the phone reads was made up to five times, and the words for a day were made ready for "Lunch 400".

**Tried and dropped:** fetching the rules while the records are read. The answer came 330 ms sooner after the records, and the records 315 ms later, because it is one thread.

**The price:** an undo, or a look at an old sentence, in the first second after the opening waits for the rest of the history: about a tenth of a second here, four tenths on a slow phone.

## Nothing gets past the rules because they are not there yet

- **There is one way to them,** `read` in `host.ts`. A sentence, a choice and an answer all go through it, and it gives them to nobody before the file is there. So a sentence said early waits. Nothing of it is written down, sent, sealed or answered meanwhile.
- **If the file does not come,** the engine refuses by name (`NotRead`). The page puts the words back into the bar and says: "I could not read that yet. Your words are in the bar again." They do not go off by themselves later. The next try asks for the file again.
- **It is among the app's own files,** so it is there with no connection too.
- `test/halves.test.ts` follows every import from the worker and is red when a rule comes along with the first file. `e2e/early.spec.ts` shows both cases in two browsers.

## Two traps on the way

- **What waits must be looked at before an early sentence.** The look for older sentences also runs when the rules arrive. Behind an early sentence it would find that one too and read it twice.
- **A thread's own file must have one address.** The example life was started as `example.js?at=…`. A file fetched later shares code with it by its plain address, so the browser ran it a second time: two engines in one thread, one with the answer and one without. The moment travels as the thread's name now.

## Weighed

- **Only making the tables later** (`build/opening`): needed, and joined here. Alone it gained little, because the first day filled them itself.
- **A thread of its own for the rules:** the records would have to cross to it for every sentence, and the lock on them would have two holders.
- **The words written down at once, and read later:** then a card number would stand in the records until the rules come. No.

## What would change our mind

A phone on which fetching the second file holds up somebody's first sentence by more than it saves at the opening.
