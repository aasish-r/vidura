# 259: What Vidura knows is a note with the tag Memory

**1 January 2027. The owner decided it:** "What do you think of making memory a type/tag of notes user can see", and about what that costs: "utility first. If we have to re-write to get it so be it".

Held by: `packages/engine/test/memories.test.ts` "said today, it is a note", "written by an older version", "an older one that is corrected", "shared, in the form of a version before", "under the lock", "the tag taken off", "two devices, one of them on the version before", "the app was closed"

## The choice

- **The role `known` is gone for what Vidura knows of a person.** Such a line is a note, with the word Memory in `tagWords` and with `about`, the person or the thing it is about. So it is read, searched, changed, tagged and deleted by the same code as a note. `isMemory` in `packages/core/src/schema.ts` is the one place that says what one is, and `memories` in `tags.ts` the one list of them.
- **Two kinds of note have the tag.** One that Vidura wrote down has `about` (`keptForThem`), and stays out of the ordinary list of notes. A note of the person's own has none: it stays among their notes, and the tag only says that an answer may use it.
- **Whoever takes the tag off** has a private note, which no answer takes along. If an allergy stands in it, it still warns: what somebody must not have is looked for in every note.
- **`known` stays for two things that are no memory:** a fact under the lock, of which the record says only that it is there, and a line that was told to a group, whose form other people's devices read.

## Lines that an older version wrote

They are not converted. The store shows them as notes with the tag (`standsAs`, as it shows what two devices wrote about one appointment), and writes them back in the form they have. So nothing that stands on a device can get lost on the way, and the stamp of `role` keeps its meaning: together with the one of `about` it says whether somebody has put right since whom an allergy is about.

An older version that gets a new memory sees a note. It shows it among the notes, finds it, and warns of an allergy in it. So the form needs no higher `format`.

The ids are worked out from the sentence as they always were. Two devices that file one sentence, one of them on the version before, write one record.

## Four questions

What new can be read, and by whom: nothing, and nothing more leaves the device by this step. Who could misuse it: nobody new. What stops the worst, an allergy that falls silent: every line that warned still does, in the old form and the new one, and eight planted faults are about that. What happens when that fails: the same question is asked of the sentence itself, which is kept.

## Weighed

- **Write every old line anew at the next start.** One form for good. But each device would do it, stamps would move, and a mistake in it could cost an allergy.
- **Keep the role, and draw it as a note.** Less to change, and two of everything for good: two pages, two ways to delete, two ways to search.
- **A field of its own in place of a word.** It could not be misspelt. But the owner wants a tag that they can see and take off, and then two things would say the same.

## What would change our mind

People who write "Memory" on their own notes and mean something else by it.
