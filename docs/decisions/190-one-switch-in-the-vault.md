# 190: What is open for a person is said by the vault, once for everything

Holds in part: since 1 January 2027 ([255](255-a-medicine-is-a-repeating-task.md)). The switch and its table hold as they are; of what stands in front of a medicine the card is gone.

**C4, 25 December 2026.** For issue 138, point 2: an early version goes to a few invited people, and it is not ready for medicines. (It is open for them since 31 December, below.) Help with choices ([161](161-careful-choices.md)) is switched off for everybody but the owner too. The lead settled: one switch and not two; the server's word decides and not a setting of the device; no answer, or an old one, means closed.

Held by: `packages/engine/test/opens.test.ts` "no answer, or an old one, means closed", "the last door", "danger comes before the line", "where it is only in doubt", "a medicine from before, and a clear no", "the evening tablet still rings", "the server says for whom", "an older record that comes by sync"; `workers/vault/test/people.workerd.test.ts` "an invite opens only what there is to open"

**The choice.** One switch, `packages/engine/src/opens.ts`. The server keeps a short list of words for each vault, today `medicines` and `choices`, and a device asks for it with one signed call, `opens`. `isOpen(word)` is the only question anybody in the app asks. A word is a yes for 30 days after the server last said it; every contact renews it. The owner of the service gives the words with a code (`workers/invite.ts`, last argument). A new vault gets it with its invite; a vault that exists gets it by opening such a link once on one of its devices.

**Since 27 December 2026 help with choices is open for everybody who is in** (the lead, issue 193), by a setting of the server, `OPEN_FOR_ALL`, whatever an invite says. The server adds the word to its answer and writes it into no vault, so taking the setting back closes it again. It does not count as a decision about a vault: `decided` stays as it was, because a medicine from before hangs on that. Until 31 December 2026 `medicines` could not stand in that setting.

**Since 31 December 2026 medicines are open for everybody who is in, by the owner's word** ("Open to everyone. Keep improving stuff in the background", and once more on the ticket). They stand in `OPEN_FOR_ALL` like help with choices, for new people and for those who are in, and a vault that nobody had decided on gets them too. What stood in front of a medicine stays: the card, on which nothing rings before "Right", the questions in doubt, and danger before everything. **Taking the word out of the setting closes medicines again:** nothing new is taken in, and what rings goes on ringing until its person has tapped that they have read it, as the table says ([244](244-the-door-is-open.md)).

For help with choices that is all: a yes, or closed. A medicine needs more, because one that is on record may be relied on:

| What the device knows | A new medicine | One on record already |
| --- | --- | --- |
| The server said yes, in the last 30 days | is taken in | rings |
| No answer yet, or a yes older than 30 days | one calm line, the words in Notes | goes on ringing |
| **Not decided**: a vault that is older than the switch, and nobody has used a code | the same | goes on ringing, and nothing is said |
| A clear no: a new vault of a guest, from its first day | the same | **goes on ringing until the person taps "I have read it".** The day and the bell say from which day it will end and to set another reminder first |
| A clear no, and that tap | the same | rings to the end of that day. From the next it stands there to read: nothing rings, nothing is marked, nothing is deleted |
| There is no server at all: tests, the example life | is taken in | rings |

**No answer of the server silences a medicine that rings** (the lead, 25 December). Only the person ends it, by that tap. It counts for the medicines that were on record then: one that comes in later from another device rings, and they are asked again. When medicines are opened after all, the tap is over.

The last word is kept beside the records on the device.

**Danger comes first, always.** The line is the very last word on a sentence: it has gone its whole usual way before that, past every look for danger and past the model. The care page wins over the line, and the quiet way to a person stays beside it. (A first try answered early, without asking the model. It took both away from sentences such as "I am scared, he hides my tablets".) Something to buy, what a medicine cost and what somebody must not have go their usual way.

## Where it holds

1. A sentence, typed or spoken: `noDose()` in `turn.ts`, by the rules and words in `not-ready.ts`. That file is fetched only when a medicine may be in a sentence of somebody for whom they are not open, so no opening pays for it. When it does not come, nothing with a medicine in it is filed (`opens-without.test.ts`). What is told to a model is unchanged.
2. Whatever a model or an older question makes of a sentence: `commit()` files no deed with a dose, and no question about one is left standing.
3. The last door: the engine writes no new medicine, whoever asks (`newMedicine`).
4. After the tap, what rings, the day and the week: `listed()` leaves out doses to come, so a page written tomorrow does not have them either.
5. A tap on a dose that stands there: refused with the line. Ending and forgetting it stay possible.

## What was weighed

- **A setting on the device, or a list of people in the app.** Simple, and no new field on the server. But a setting can be found and switched on by a guest, and a list would name people.
- **Leaving the code out of the guests' app.** The surest. But then the owner runs another app than the guests, and what is tested is not what is given out.
- **A no silences at once,** as this was written first. One rule fewer. But every vault from before the switch would have had a no, the owner's too, and one link that was forgotten would have made tablets go quiet. That is the one mistake that cannot be taken back.

## What the server learns

Two facts more for each vault: whether anybody has decided about it, and which words are open for it, today `medicines` and `choices`. It learns that this vault may use them, and not whether it does. The word lies with the code at the door until the code is spent or over, and then in the vault, and goes with it when everything is forgotten. A vault that uses a code of its own stands beside that code for a day, as a new one does, so that a lost answer costs nothing.

A code is a door for whoever holds it, once. It opens nobody's records: it opens a part of the app for its own vault.

## Going online

The server and the page go out together. A vault that is there already is "not decided": what rings there goes on ringing, and nothing new comes in until a link of the owner's was opened on it. So that link is made right after the new version is online.

**What would change our mind:** medicines are ready for everybody. Then `medicinesAre` answers `open` and its half can go. The list of words stays for the next thing that is not for everybody yet.
