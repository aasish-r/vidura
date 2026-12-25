# 190: What is open for a person is said by the vault, once for everything

**C4, 25 December 2026.** For issue 138, point 2: an early version goes to a few invited people, and it is not ready for medicines. Help with choices ([161](161-careful-choices.md)) is switched off for everybody but the owner too. The lead settled: one switch and not two; the server's word decides and not a setting of the device; no answer, or an old one, means closed.

Held by: `packages/engine/test/opens.test.ts` "no answer, or an old one, means closed", "the last door", "danger comes before the line", "where it is only in doubt", "a medicine from before", "the server says for whom", "an older record that comes by sync"; `workers/vault/test/people.workerd.test.ts` "an invite opens only what there is to open"

**The choice.** One switch, `packages/engine/src/opens.ts`. The server keeps a short list of words for each vault, today `medicines` and `choices`, and a device asks for it with one signed call, `opens`. `isOpen(word)` is the only question anybody in the app asks. A word is a yes for 30 days after the server last said it; every contact renews it. The owner of the service gives the words with a code (`workers/invite.ts`, last argument). A new vault gets it with its invite; a vault that exists gets it by opening such a link once on one of its devices.

For help with choices that is all: a yes, or closed. A medicine needs more, because one that is on record may be relied on:

| What the device knows | A new medicine | One on record already |
| --- | --- | --- |
| The server said yes | is taken in | rings |
| The server said no | one calm line, the words in Notes | stands there to read. Nothing rings, nothing is marked, nothing is deleted. The first page and the bell say so for as long as it stands there |
| No answer yet, or a yes older than 30 days: no connection, or a server from before this | as above: a guest | **goes on ringing** |
| There is no server at all: tests, the example life | is taken in | rings |

The last word is kept beside the records on the device.

**Danger comes first, always.** The line is the very last word on a sentence: it has gone its whole usual way before that, past every look for danger and past the model. The care page wins over the line, and the quiet way to a person stays beside it. (A first try answered early, without asking the model. It took both away from sentences such as "I am scared, he hides my tablets".) Something to buy, what a medicine cost and what somebody must not have go their usual way.

## Where it holds

1. A sentence, typed or spoken: `noDose()` in `turn.ts`, by the words in `not-ready.ts`. What is told to a model is unchanged.
2. Whatever a model or an older question makes of a sentence: `commit()` files no deed with a dose, and no question about one is left standing.
3. The last door: the engine writes no new medicine, whoever asks (`newMedicine`).
4. What rings, the day and the week: `listed()` leaves out doses to come, so a page written tomorrow does not have them either.
5. A tap on a dose that stands there: refused with the line. Ending and forgetting it stay possible.

## What was weighed

- **A setting on the device, or a list of people in the app.** Simple, and no new field on the server. But a setting can be found and switched on by a guest, and a list would name people.
- **Leaving the code out of the guests' app.** The surest. But then the owner runs another app than the guests, and what is tested is not what is given out.
- **Silence for everybody until the server has answered.** One rule fewer. But then a line that is down, at the first opening after the update, silences a tablet that somebody relies on. That is the one mistake that cannot be taken back.

## What the server learns

One more fact for each vault: which words are open for it, today `medicines` and `choices`. It learns that this vault may use them, and not whether it does. The word lies with the code at the door until the code is spent or over, and then in the vault, and goes with it when everything is forgotten. A vault that uses a code of its own stands beside that code for a day, as a new one does, so that a lost answer costs nothing.

A code is a door for whoever holds it, once. It opens nobody's records: it opens a part of the app for its own vault.

## Going online

The server and the page go out together, and until a link of the owner's has been opened **the server's answer is no for everybody, the owner too**. So the code is made right after the new version is online, and its link is opened first of all. Until then the first page says that nothing rings.

**What would change our mind:** medicines are ready for everybody. Then `medicinesAre` answers `open` and its half can go. The list of words stays for the next thing that is not for everybody yet.
