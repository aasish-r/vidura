# 044: What goes is written down before it goes, and what came back is kept with it

**W1, 22 December 2026.** Issues 21 and 18, proposals 007 and 009 of the architect, and the lead's three answers on the board (7948590150). `packages/engine/src/turns.ts`, `relay.ts`, `went.ts`, `clean.ts`, `post.ts`.

**Choice**

1. **One place writes it.** Every job for a sentence passes `send` in `turns.ts`. Right before the words go, they are written into the sentence's own record and onto the disk. If that write fails, nothing goes. No answer can shorten the list afterwards, because `write` takes it from the record and never from the answer.
2. **When nothing left after all, the entry is taken out again.** A browser's `fetch` says only that it failed. `XMLHttpRequest` in a worker also says whether any of the request had been sent, in Chromium and in WebKit (`packages/engine/e2e/left.mjs`). When that is not known, it counts as gone. A device that knows it is offline tries nothing and writes nothing.
3. **"Gone" means that it left this device.** A sentence that reached our relay and no model, because the day's money was used up, is in the list too.
4. **What came back stands in the same entry:** `got`, the answer as it came; `by`, the model, its effort and a fingerprint of the instructions, which the relay puts beside every answer; `fault`, the kind and the place of a mistake of ours, never its message. They live in the record of the sentence, so they are on the person's other devices, in the locked copy and in the export, and go when the sentence is forgotten.
5. **What belongs under the lock is taken out of an answer** before it is kept (`kept`): by the rules that stop a sentence, and by the last gate for any number that did not stand in the words that went. If a secret appears only when the pieces are read together, only the shape of the answer stays.
6. **With a vault, a record of its own says that something went** (`reads:went`), and nothing about it. Another device may forget a sentence before it has heard that its words went, and "Forget everything" must still name the provider.

7. **What is forgotten leaves every question that took it along** (`packages/core/src/taken.ts`). A line of a request that holds words of another record is not in the text: it stands beside it with the ids of the records it came from. When one of these is forgotten, the words go and the ids stay, so the page can say "(a note that has since been forgotten)". What came back goes with them, and so does the answer, because both may repeat any of it. The question itself is the person's own and stays.
   - It holds for notes, sentences, what is known, rules, entries and what they are called after, tasks, counted lines, who somebody is, the hours of work, and the last answer with everything that had gone into it.
   - Each device does it by itself, in the record and in its history, for what it has and for what arrives later. So they agree in any order, and nobody has to be online at the same time.
   - The locked copy is folded within a day of a forget. When words turn up later than that, whoever finds them says the forget once more.
8. **Each device writes what it sent into a field of its own** (`sent_` and its tag). Two that read the same sentence in the same moment both stand in the list.

## Weighed

| | For | Against |
| --- | --- | --- |
| Write when the answer is there | No extra write | An app that is killed while it waits has sent something that is in no list |
| A small list beside the records, on this device only | A cheaper write | It has to be forgotten, copied and exported by rules of its own |
| **In the record, before it goes** | One home, and every rule for records holds | One more write for each job |

## What it costs

The app as it is built, a life of 50,000 records, Chromium four times slower, our own server beside it and a stand-in for the model that answers at once. Twelve sentences each, on one machine.

| | Before (`build/voice4` 7931534) | After |
| --- | --- | --- |
| Enter until the model has the words | middle 106 ms, slowest 124 | middle 145 ms, slowest 181 |
| Enter until the answer stands there | middle 236 ms, slowest 267 | middle 245 ms, slowest 317 |

With 3,000 records it is 64 and 88 ms until the model has them. The limit for an answer is 1,000 ms ([073](073-how-speed-is-measured.md)); a real model takes one to two seconds on top.

## The four questions

- **What new can be read, and by whom?** The model's answer to one's own sentence, on one's own devices. Our server learns nothing new: it already hands out the tickets.
- **Who could misuse it?** Whoever can open the records already.
- **What stops them?** The same lock.
- **When that fails?** They read little that the sentence beside it does not say.

## What it does not do

- An answer of more than 6,000 characters is not kept. The longest of our saved ones has 552.
- An app that is killed between the write and the first letter lists a sentence that did not go. That is the side to be wrong on.
- Something made from a note is a record of its own: a task, or a fact that somebody wrote down after an answer. It is forgotten by itself.
- What the model's provider holds is not ours to take out. "Forget everything" says how long that is.

## What would change our mind

A phone on which the write before sending can be felt.
