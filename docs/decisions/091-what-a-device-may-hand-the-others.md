# 091 · What a device may hand the others

Holds in part: it speaks of one person's own devices; what others of a group write is held closer, see [212](212-sharing-between-people.md) and [238](238-each-person-has-a-key-in-a-group.md).

Decided by V3 with the lead, 22 December 2026.

**The question.** Every device that is in holds the key, so what it writes opens on all others. It may have a broken app, or a changed one. What may it make the others do?

**The rule.** It is believed about the life, and never about the bytes. It can write and take out records, as any device of the person can. It can not stop another one.

**Options.**
1. *Stop, and ask the person,* as with a box that does not open. One bad change then stops every device, and every new one at the same place.
2. *Leave the device out as soon as it sends one such thing.* Then one mistake of ours shuts somebody out of their own records.
3. **Chosen:** *what does not fit a shape counts as empty, on every device alike.* Copying goes on, and the bell says once whose device it was.

**The shape** is in `packages/core/src/shape.ts` for changes and pieces of a snapshot, and in `packages/sync/src/format.ts` for what is around them.

- **The bytes and whose box it is decide,** never a clock, a setting or what is here already. Otherwise two devices would hold different records for good. For the same reason **the shape is never made stricter or looser after the first release.** Whoever has to change it raises `FORMAT`.
- **It looks at the outline and not at the sense.** `effects: 5` is taken in and kept, because a later version may know better. `sound` (064) leaves such a record out of every page. The index and the search do not fall over it.
- **Names of fields** are letters, figures, `_` and `-`, begin with a letter, and are none of those that a record or any object has already. A good name that this version does not know is kept and handed on.
- **What a box unpacks to** is counted while it unpacks: 4 MB for a box, 32 MB for a part of a snapshot.
- **Pieces are counted as well as bytes,** before they are made (26 December 2026):

| | At most | What a life makes |
| --- | --- | --- |
| changes in a box | 5,000 | about 1,400 in the first link after three years, 1,200 after three years without a connection. The smallest changes there are would come to 2,500, because our own boxes end at 256 KB. And no version of ours has ever put more than 5,000 into one |
| writes for one record in one change | 500 | 11, in all our tests together, also in a bank statement with 4,000 records. A record has some forty fields |
| values in a box or a part, whatever their name | 300,000 | the changes and the four lists of a box at their longest are 205,000 |

What is over counts as empty. So nothing larger may be written here either: a sentence or a paper that would make it is refused before it is kept, like one of more than 1 MB (`tooLarge`).

**Why 5,000 changes and not ten times 1,400.** The room of ten times is for what we do not know. Here we know it: our own code stops at that number, so no honest box can be over it. For the writes there is no such end in the code, and there it is more than ten times.

- **Its own stamps.** A change counts only under the number of the device whose box it came in. Under another's it could make that one's next words look as if everybody had read them.
- **No change is larger than 1 MB,** as ours never are.

**Nobody moves another's clock to its end.** Each device counts on from the latest time that it has heard. Another's time counts up to ten years past now; its own always counts, or an app that is opened again would give one stamp to two changes. Weighed and left: a fixed end, because somebody could name the last time before it, and whoever wrote over that would be past the end with everything they write from then on; and "as long as it is near my own clock", because a few times in one box, each a little further, lead the devices that are here away, and one that comes in later from a snapshot is near nobody. An end that moves with the time can be neither named nor walked past: a clock that stands ahead goes on by a millionth of a second for each change, and the end by a million of them each second. This is about each device's own clock, so two devices need not agree on it, and the shape above stays without a clock.

**"Kept" is said only of what the records took.** A change of one's own that they would not take is not made at all, and whoever asked for it hears so, whatever the cause.

**What a device has read** is kept as stretches of box numbers. Said of too little, two devices wait for each other for good. Said of too much, the others may delete what nobody has. After a snapshot two devices lack only what both of them lacked.

**What comes together is laid down together.** All the changes of a round go into the records at once: each record is copied, put into the index and looked at once, however many writes it got, and the history is gone through once, however much was forgotten. The result is the same as one change after the other, and a test with random lives holds that.

**Boxes are opened a few at a time,** until what they hold weighs about 8 MB. That is taken in and written down before the next are opened, so a device that is closed in between goes on where it was.

**Nothing grows until it stops the fold.** A record larger than a part of a snapshot goes in pieces, some of its fields in each. One field always fits: beside the text that is shown stand older versions while all of them have 1 MB together, 200 at most, and at most 1,000 stamps of what was replaced before it came. The names of what was forgotten are spread over the parts as well.

**A newer Vidura.** It still stops the copying, because leaving out is not ours to decide. Now the person may go on without it, as without a box that does not open (084). One tap holds for all that this device has written up to then, and so it does for boxes that do not open.

**What one device says about itself or the others.**

| It says | What follows |
| --- | --- |
| "I lack this", "I lack part of a snapshot" | Everything is written down again at once, and then at most every four hours for each device. A second wish waits and is not dropped |
| "I have this" | Answered at most every ten minutes |
| "I have folded" | The server is asked whether there is such a snapshot. Once for all the boxes of a round. Without that, a device that never folded could keep the others from it, and what was forgotten would lie on the server for good |
| "My records looked like this" | One that says the same is enough. A single false word makes nobody doubt |

**What stays open.**

- A device that is in can take out every record, or fold and write down something else. It is the person's own device. Shutting it out and "Undo" are the answers.
- After a real fold with a false checksum the others take themselves for different and stop folding, until one of them agrees with a snapshot again. Copying goes on.
- A change may name a time far ahead. The bytes can not say what is far ahead, so it is taken in like any other. Where the time lies more than ten years ahead, only the device that wrote it can write over that one field, until it lies nearer. The same is so for a device whose own clock was once that far ahead. Words can always be replaced, and every record can be forgotten.
- Past the limits of what is kept (200 versions of one text, 1,000 stamps) the result depends on the order in which changes come. All devices get them in the same order from the server.

**What would change our mind.** Records that are shared with other people: then "believed about the life" is no longer right.
