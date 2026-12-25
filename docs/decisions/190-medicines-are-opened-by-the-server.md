# 190: Medicines are opened for a person by the server, and by nobody else

**C4, 25 December 2026.** For issue 138, point 2: an early version goes to a few invited people, and it is not ready for medicines. Asked for by the lead, who settled that the server's word decides and not a setting of the device, and that whoever is in doubt is a guest.

**The choice.** One switch, `packages/engine/src/opens.ts`. A medicine is taken in only where the server has said `medicines` for this vault. The owner of the service gives that word with a code (`workers/invite.ts`, last argument). A new vault gets it with its invite; a vault that exists gets it by opening such a link once on one of its devices.

| What the device knows | A new medicine | One on record already |
| --- | --- | --- |
| The server said yes | is taken in | rings |
| The server said no | one calm line, the words in Notes | stands there to read. Nothing rings, nothing is marked, nothing is deleted. The first page and the bell say so for as long as it stands there |
| Nobody has answered yet: no connection, or a server from before this | as above: a guest | **goes on ringing** |
| There is no server at all: tests, the example life | is taken in | rings |

The last word is kept beside the records on the device.

**Danger comes first, always.** The line stands behind every look for danger in `turn()`, and a sentence of which any part may be about danger opens the care page and not this line. Something to buy, what a medicine cost and what somebody must not have go their usual way.

## Where it holds

1. A sentence, typed or spoken: before a model is asked, so nothing about it is sent (`not-ready.ts`, `turn.ts`).
2. Whatever a model or an older question makes of a sentence: `commit()` files no deed with a dose, and no question about one is left standing.
3. The last door: the engine writes no new medicine, whoever asks (`newMedicine`).
4. What rings, the day and the week: `listed()` leaves out doses to come, so a page written tomorrow does not have them either.
5. A tap on a dose that stands there: refused with the line. Ending and forgetting it stay possible.

## What was weighed

- **A setting on the device, or a list of people in the app.** Simple, and no new field on the server. But a setting can be found and switched on by a guest, and a list would name people.
- **Leaving the code out of the guests' app.** The surest. But then the owner runs another app than the guests, and what is tested is not what is given out.
- **Silence for everybody until the server has answered.** One rule fewer. But then a line that is down, at the first opening after the update, silences a tablet that somebody relies on. That is the one mistake that cannot be taken back.

## What the server learns

One more fact for each vault: which words are open for it, today only `medicines`. It learns that this vault may keep medicines, and not whether it does. The word lies with the code at the door until the code is spent or over, and then in the vault, and goes with it when everything is forgotten. A vault that uses a code of its own stands beside that code for a day, as a new one does, so that a lost answer costs nothing.

A code is a door for whoever holds it, once. It opens nobody's records: it opens a part of the app for its own vault.

## Going online

The server and the page go out together, and until a link of the owner's has been opened **the server's answer is no for everybody, the owner too**. So the code is made right after the new version is online, and its link is opened first of all. Until then the first page says that nothing rings.

**What would change our mind:** medicines are ready for everybody. Then `medicinesAre` answers `open` and the rest can go.
