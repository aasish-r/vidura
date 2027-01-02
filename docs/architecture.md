# How Vidura is put together

Settled by the lead on 22 December 2026 from seven research reports. Read this before you write code. Details live in the reports; where a report and this page differ, this page wins.

```
 a person's device                                            Cloudflare
┌───────────────────────────────────────────────┐     ┌──────────────────────────────┐
│ screens (Preact)      apps/web                │     │ Pages: the app's files       │
│    │ views, commands, say                     │     │   └ /v1/* handed on to:      │
│ engine (in a worker)  packages/engine         │     │ vault worker   workers/vault │
│    ├ core        planning, futures, undo      │ ──► │   one object per person,     │
│    ├ assistant   masking, checking, wording   │     │   locked boxes only          │
│    ├ money       statements, mail, currency   │     │ relay worker   workers/relay │
│    ├ sync        boxes, merging, snapshots    │ ──► │   job table and model access,│
│    ├ crypto      envelope, keyring            │     │   no idea whose request it is│
│    └ encrypted SQLite                         │     └──────────────────────────────┘
│ Phone interface ── Kotlin shell apps/android  │
└───────────────────────────────────────────────┘
```

## Who may import what

| Package | May import | Never |
| --- | --- | --- |
| `core` | nothing | the clock, random numbers, the network. They are passed in |
| `crypto` | `hpke`, `@noble/*`, `@panva/hpke-noble` | `core` |
| `money` | `core`, `pdfjs-dist` (in the thread that reads a paper) | the network |
| `assistant` | `core` | the network. It builds a request and reads an answer; the engine sends it |
| `sync` | `crypto` | `core`. It moves sealed parcels, and does not know what is in them. Its tests run against the real `core` |
| `engine` | `core`, `crypto`, `money`, `assistant`, `sync` | the page: no `document`, no `window` |
| `phone` | nothing | what a fact means. It hands facts over and rings what the core wrote |
| `apps/web` | `engine`, `phone`, `preact`, `@preact/signals`, and three things only: `@vidura/money/pdf-thread` (the thread that reads a paper, which the bundler must see), `@vidura/money/gmail` (what to ask Gmail, on the one page that may speak to it) and a type from `assistant`, for the example life. A screen asks through the engine's types and its client. The rest of `engine` is for the files that start it: the worker, the relay's address, the database and the example life | any other package |
| `apps/android` | `phone` and `@vidura/money/gmail` (their readers, for work with no screen). Its tests also use `@vidura/money/fixtures` | rules about a person's life, in Kotlin |
| `tools/safe` | nothing | anything that ships. It holds the rules for workflows and packages, and `npm run check` tries them |
| `workers/relay` | `@vidura/server`, `@vidura/assistant/jobs` (the job table), `@vidura/assistant/relay`, `@vidura/assistant/counting` (the public list of what a device may say about use, and no records), `@anthropic-ai/sdk` | `core`, `engine`, the rest of `assistant` |
| `workers/vault` | `@vidura/server`, `@vidura/crypto/server` (checking signatures), `@vidura/sync/protocol`, `@vidura/sync/cbor` and `@vidura/sync/server` (the messages, and what to store) | `core`, `engine`, the rest of `sync` and `crypto` |

`packages/core/test/imports.test.ts` reads this table and every `import` in the sources. A name in the second column is a whole package; `@vidura/x/y` is that one door of it.

## The five seams

1. **Screens ask, the engine answers.** `packages/engine/src/api.ts` is the whole contract. A screen calls `watch('day', { day })` and draws what comes back. It never computes a total, a date or a sentence. A view is a pure function of the records and the clock.
2. **One sentence is one change.** Everything a person does becomes one change with one Undo: a tap, a sentence, a choice between futures.
3. **The engine runs the same with or without a worker, a database, a server or a key.** Tests and the demo use memory. So every screen can be built and tested before sync exists.
4. **Kotlin moves facts.** Facts go into the inbox and the agenda comes out. The core decides.
5. **The relay runs jobs, not prompts.** A device sends a job name, its version, masked fields and a ticket. The version stands for the fields and the shape of the answer, which every app out there holds. The prompt and the model are the relay's own and change without a new version.
   Nothing is sent before the person has said yes. The answer is a record (`reads:model`), so it holds on every device and has an Undo, and one function in `packages/engine/src/host.ts` refuses every job without it, whoever hands in the way to the relay. After a yes only what waited for that question is read; older sentences are offered.

## Things every record must allow

These cost nothing now and are expensive later. The core has the fields already.

- Every record says who raised it (`by`), for whom (`onBehalfOf`), how it came (`via`) and what vouches for it (`from`).
- A question has named ways, each with its cost, and can wait for more than one yes.
- Whatever is told to someone else is written down, word for word, before it is sent (`told`).
- Whatever goes to a model is written down in the sentence's own record before it goes, and what came back is kept beside it ([044](decisions/044-what-went-is-written-down-first.md)).
- A record has one audience (`with`). What is shared lies in a vault of its own, one for each group ([212](decisions/212-sharing-between-people.md)).
- A record or field that this version does not know is kept and passed on, never dropped.
- **A new meaning is either harmless when an older version ignores it, or the record is marked** with a higher `format`. An older Vidura then leaves the whole record alone and says so ([064](decisions/064-a-record-nobody-can-read.md)). A new meaning gets a field of its own, never a place inside `when`, `rule` or `effects`, which are written whole. **A field that takes over what an older one said is not harmless when it is ignored:** an older app cannot take it back, so what is done there last does not hold. `did` and `lasts` ([146](decisions/146-what-was-done-was-done.md)) and `less`, on an answer that is about one medicine of its sentence (#86), are such fields, and all three are in the first version that others have. The next one raises `FORMAT` in `packages/sync/src/format.ts`. An app that is older then stops copying, asks for its update and keeps its words. `beside-online.test.ts` lets the app that is online and ours share one life, and tries that brake. A medicine that is marked does not ring on an older phone, so a second dose is a second routine.
- **A button that does something new is refused by an older version**, which says so and leaves the question open (`beyond` in `turns.ts`, #90). The same for a deed under it with a field that is unknown here, at the deed, at its `when` or at its `days` (#97): **a new meaning gets a new name,** because a new meaning under an old name still goes through. Only what is new beside the deeds, on the button itself, is followed without it, so whatever must not be lost gets a field that acts, and not one that only says how.
- **A field for a person's own words has a name that ends in `Words`**, unless it is `name`, `text` or `told`. When two devices write it apart, both versions are kept, also by a version that does not know the field.

## Keys, and what a server's owner could still see

**Where the keys are.** The way in is Google ([211](decisions/211-google-is-the-way-in.md)): one key, made on the first device, lies in this app's hidden folder in the person's own Drive and on each device that signed in. The page hands what it gets from it to the engine's worker, which holds the keyring. Passkeys and paper keys are made no more ([270](decisions/270-the-older-ways-in-go.md)). An account from before Google still opens its old lock on a device that is in, and a group lets people in by the same six digits and a key on paper of its own. On the phone the device's own keys lie in its hardware. In a browser they lie in the browser's storage beside the records, so whoever can use the browser can read the records, and nothing asks before something sealed is shown.

**What the owner of the server can see** is listed, line by line, in [server.md](server.md). In short: how many boxes, from which device, how large and in which order; which devices, passkeys and paper keys there are, and which of the devices are browsers; when each last signed in; internet addresses, as any host. After a yes, the masked sentences while the model reads them, without knowing whose they are. The two workers belong to one owner, so somebody who watched both at the same moment could guess by the time which vault a sentence came from.

**What that owner could do, and what is noticed**

| The server | What happens |
| --- | --- |
| hides, swaps, repeats or changes a box, or puts itself back to an earlier day | The device stops copying and says so. The app stays open, new words are kept on the device, and "Try again" is offered. Each start of the app looks once more. The stop stands until everything fits: no answer is no all-clear |
| lets in a device of its own, or shows an old ring | Refused. A change to the ring is signed by someone inside it, and a device never goes back to an older ring |
| makes up a group for somebody who is coming in | Refused. The six digits differ, or the group's key does not open it. The link itself says which group it leads to ([284](decisions/284-one-tap-lets-in.md)) |
| shows one device nothing new, and says there is nothing | **Not noticed until the devices' boxes meet.** Each one says when it last copied, and not that the others have been heard |
| hands over one box that does not open | Copying stops and the app says so. The person may go on without that box. It stays on the server for the other devices, and what was in it comes back from any device that has it ([084](decisions/084-going-on-without-a-box.md)) |
| refuses everything | Noticed. The app works alone, and says after three days since when there is no copy |
| **sends a browser a changed app** | **Not noticed.** A web page comes from its server each time, and a changed one could read whatever it opens. The phone app carries its own files. This is the best reason to use the phone app for what is most private |

**What this does not do yet.** A server that was put back is noticed and not healed: each device goes on alone. If every way in that opens sealed facts is lost, they are lost. Vidura says so, and starts a new lock for new ones when the person agrees. There is room for one sealed fact of each kind. A second one asks before it takes the place, but two devices that seal the same kind while apart end with one of the two, and nobody is told.

## What is online, and what is not built

Which version is online, and what the next one has to hold to, is in [going-online.md](going-online.md).

Not built: helpers, and a home-screen widget. No day of somebody's words goes to a model unasked. Code picks the daily and nightly lines, not a model. **Taken out by the owner on 25 December 2026:** "Give me everything", all records as a file. The code is kept in `kept/money-mail-health-emergency-help`, a row in the index of the branch `kept/for-later`.

## Rules that protect a person

- A medicine rings on **one device only**: the phone if there is one. Another device may show it, and never rings. *As built since 28 December ([187](decisions/187-a-browser-that-is-closed-rings.md)): every browser that may ring also does, for the medicines that no phone rings for.*
- Clearing a day never clears a medicine.
- **No plan touches a medicine.** A film goes over a dose and the dose still rings: it is never moved, left out or in the way (`isDose` in `packages/core`). The record says what is a medicine, by its line of doses, and no list of names does. To skip, move or double one is never weighed. An order ("move my tablet to nine") is carried out, and a record ("I skipped it") is followed.
- **Only the AI reads what a person says** ([226](decisions/226-one-road.md)): one request, the job `act` (`road.ts` in `packages/assistant` makes it), and what comes back are finished acts in a fixed form (`acting.ts`). Code checks the form, does the sums and carries the acts out (`one-road.ts`). No pattern reads the sentence again or overrules it. An act of a wrong form is named in the answer and never bent into shape. Whoever says no to the AI, or has no connection, has the words kept, and can fill in everything by hand.
- **What is on the screen goes along with a sentence** ([288](decisions/288-what-is-on-the-screen-goes-along.md)): the page, its open questions and its lines, out of the very answer that the page is drawn from (`on-screen.ts` in `packages/engine`), so a new page has it by itself. Looking at a page sends nothing.
- **A medicine is a repeating task** ([255](decisions/255-a-medicine-is-a-repeating-task.md)). It is set, changed, left out and stopped at once, with Undo, by the same code as anything that repeats (`every-turn.ts` in `packages/engine`), and the answer is read back from the records, so it names only what rings (`medicines.ts`). An hour that was not said is asked and never chosen. So is "every day" for one that has days of its own. One night never gets a dose more than it had unless both hours were said. The medicines of two people are two medicines. No medicine is ever lost: one that ends, and what one was before a change, stays with its dates (`medicine-past.ts`). "Delete" asks whether it was a mistake, and only then its history goes.
- **What is unsure marks nothing.** A dose is ticked only when they say that it was taken. Half a dose, "I think I took it", or a medicine that nobody can tell from another: the words are kept, and Vidura asks or says so. A dose that was told as taken goes to its nearest turn, and the line names the hour, with Undo.
- **Whether to take, stop or change a medicine is never weighed.** The line says that a doctor or a chemist can tell.
- **An open hour is never silent** (`open-hour.ts` in `packages/engine`). "At 6", said at ten in the morning, rings at 18:00 and at 06:00, once each, until somebody answers: "You asked me to remind you at 6. Morning or evening?", with both hours as buttons, also on a locked phone, "No reminder" on an open one, and never the name. With only a part of the day it rings once at the first usual hour, and with no hour at all once at 10:00 or 18:00, as anything else that waits. The question stands on top of today until it is answered, in the app, on the reminder or in words. Nothing counts as taken or missed before that. Two medicines in one sentence are asked one after the other, and both ring.
- **An answer on a locked phone rings while the app stays closed.** The core writes the rings of every possible answer beforehand, each `after` its button, and the phone keeps them silent until that button is pressed. The core still decides; the phone still knows nothing about medicines.
- **Where nothing can ring, that is said at once** (`ringing.ts` in `packages/engine`), under the question, and in the very sentence that answers: "This page cannot ring, so I cannot call you then." What rings is decided in one place, `ringsAt` in `agenda.ts`: the offer, the answer and the phone all ask it. An appointment rings only when somebody asked for it, "remind me an hour before" ([143](decisions/143-remind-me-an-hour-before.md)). It holds for whatever a phone would ring for, not only for a medicine, for the first sentence and the tenth. "I will ask about the tablet" is said only where the phone has told us that it may ring. Not asked yet, not known, or another device's to do: the answer says where the thing stands and promises nothing. The page asks the phone and tells the engine (`ringing`); it is no record and is not kept. Notifications that are off come with the way to the settings. Where the phone was never asked for leave, the say bar asks, with the hour in the question.
- **A place only brings an hour forward** (`near.ts` in `packages/engine`, [171](decisions/171-a-place-only-brings-the-hour-forward.md)). "When I get home" is a reminder with an hour, set at once on every phone. The phone it was said on may show that same ring early. A medicine never waits for a place, and nobody else's place is asked for. **At the moment of arriving nothing is written and nothing is sent:** every change carries its minute to all devices, and that would be a trail. *The phone's half is built and switched off (`PLACES` in `apps/web/src/phone.ts`).*
- A bare "undo" takes back what was said last and never reaches over other sentences to a medicine: that one has its own Undo.
- **The page with people to call is opened by the AI that reads the sentence,** and by nothing else (`care` in its instructions): for somebody who may want to end their life or hurt themselves. Vidura listens for no medical emergency ([286](decisions/286-no-emergency-service.md)).
- **A sentence takes two AI calls at most** (`forWords` in `shared.ts` counts): `act` reads it, and at most one of `weigh`, `careful` and `recall` follows.
- A choice that names nothing ("is it ok to take 3 at once") is never weighed. The phone asks "Of what?", because the thing may be a medicine, or "Do what?".
- Code decides the form of an answer to a choice: one sentence or two, both options, or a way out. The model writes the words. Vidura speaks and files English only: a sentence in another language is kept, and it says so ([voice](design/voice.md)). The page with people to call opens in any language.
- **Secrets are searched for on the device before anything leaves** (`before.ts`, `secrets.ts`): by its shape or by its name, and the sentence stops. People and places on record, addresses, links and long numbers go out as signs (`road.ts`, `mask.ts`) ([042](decisions/042-a-number-has-to-say-what-it-is.md)). Digits of an account or a card never go.
- A day when "the money is there" is named only from a fresh balance reading. Show the reading's date and say "before everyday spending". Otherwise say what is not known.
- The app calls no other company's address but Google's: for the key in the person's Drive, and for their mail and calendar when they ask for that ([170](decisions/170-bank-mail-is-read-on-the-device.md), [200](decisions/200-a-calendar-at-google-in-a-browser.md), [211](decisions/211-google-is-the-way-in.md)).

## Rules for code

- TypeScript with `.ts` imports, no build step for packages. Tests run with `node --test`. Every `fc.assert` is awaited, and a property counts once you have seen it fail on purpose.
- No `console`, except in tests. No colour that is not in `docs/design/tokens.json`. No fixed heights around text.
- A sentence Vidura says lives in a file of lines (`lines.ts` and `*-lines.ts` in the packages, `copy.ts` and `*-copy.ts` in `apps/web`), never in a screen, so that the voice can be read.
- Example data comes from one seeded life, `@vidura/core/demo`. No screen carries its own example numbers.
- Prefer deleting to adding. A new dependency needs a line on the board: what it does, its size, and why we do not write it.
- Pin exact versions. Install scripts are off.

## Addresses and settings

| Setting | Now | Later |
| --- | --- | --- |
| `APP_HOST` | `vidura.day`, and the Pages address answers as before ([moving.md](moving.md)) | the same |
| `FILES` | `r2`, the bucket `vidura-files` ([server.md](server.md#files-in-a-bucket)) | the same |
| Passkeys | bound to the full host, stored beside each passkey | move rehearsed in a test |
| Previews | never in the production Pages project | the same |
