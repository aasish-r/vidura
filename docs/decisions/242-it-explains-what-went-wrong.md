# 242. Vidura explains what went wrong, on the device

31 December 2026 · Why team

The owner in December, and again on 31 December: "For faults let's just do part 1 now". Part 1: the person says what went wrong, Vidura explains what happened and offers a fix if there is one, and nothing leaves the device.

## The choice

**A small diary on each device of what the app itself did** (`packages/engine/src/diary.ts`), and an explanation made by code from that diary and the records (`answers/wrong.ts`), shown where "Tell us what went wrong" stood already: under You and under an answer.

- **The diary holds a kind, minutes and ids of records**, and nothing else has a place in its form: when the rings of a thing were handed to the phone or left at our server for a browser, when it was shown or could not be, "Later", when the phone was switched on, whether it may ring, how copying stood and how many changes waited, and how far a reading of mail came and what ended it. One series of rings is one line, so a tablet of every day is not twenty.
- **It lies beside the records, under their lock, and is no record.** So it is not copied, no list of what the AI may read has it, and "Forget everything" takes it along. What rings while the app is closed is noted by the phone's own part (`Notes.kt`) and by the browser's thread (`noted.ts`), each after the ring was shown, and is only read when somebody asks.
- **Fourteen days after the hour it is about, a line goes**, and there are 600 at most, 300 on the phone's side and 200 on the browser's.
- **It is only a diary.** It is read when the first line is written, which is after the first day has been drawn, and it is written some seconds later. Noting what was handed to the phone takes a twentieth of a millisecond, and whatever fails in it is left out in silence. A ring waits for none of it.
- **Where neither the diary nor the records say why, the answer is "I do not know"**, with what was ruled out. No model is asked. Two things are said as what they look like and not as what they are: a reading of mail that was never heard of again, and a browser that got its ring late.
- **A dose is not judged.** The answer says what rang and when, and nothing about taking it.

## What it can explain

| Asked | Known |
| --- | --- |
| A reminder did not come, or late | It rang, and when; "Later"; notifications off or never allowed; phone switched on later; done, left out, moved or written down after its hour; heard of too late from another device; an appointment, a calendar entry or an hour that Vidura chose; a browser that is not signed in, or whose hour could not be left at the server; the phone's app rings and not this browser |
| Missing on another device | Not signed in; copying stopped, and why; changes that have not gone, and what keeps them; in step, and when each other device was last heard of |
| Mail stopped | Google's limit, the line, the time, the leave, a no, mails that did not come; how many of how many; a reading that never ended |
| Not where it was expected | What the sentence became and where that is; moved, done, taken off the list, taken back; not read yet, and why; a question that still waits; only words |

It cannot know: whether a ring was heard, what a phone's battery saver did to the app, whether a browser was running, and what another device did. It says so, and for the last it says to ask there.

## Weighed

- **Work it out from the records alone.** They know when something was moved or done. They do not know that notifications were off, or that the phone was. The first question the owner had would have stayed open.
- **Let the AI read a log and explain it.** It would answer always, also where nobody knows, and the log would leave the device.
- **A page of its own.** Named in an earlier proposal. Not needed: the place is there, and one card in it asks and answers.

## The sentence in the bar

"Tell us what went wrong", word for word, opens it with no AI, as the other names of our buttons do. For any other sentence the AI has to give `help` the word `fault`. The app understands that word. **The AI is not told of it yet:** one more word in its instructions makes every saved answer stale, those about danger too, and only a paid run shows them anew. So the word goes in with the next run that is made anyway. Until then the button stands under each answer, one tap away.

## The four questions of security

- **What new thing can be read, and by whom?** On the device, by whoever can open the records there: minutes at which something rang or could not, and ids. On the phone's side it lies where the reminders lie, under the same key, which opens on a locked phone too, because rings do. In the browser it lies in the drawer of the page, under its key. Our server and the AI get nothing.
- **Who could misuse it?** Somebody who holds the unlocked device sees when a tablet rang and that "Later" was tapped. The day shows more than that already. A page or an app that hands over made-up lines gets nothing in: only the fixed form counts, and only with the id of a record that is there.
- **What stops them?** The lock of the records, the form (`isMark`, `fits`), and that nothing sends it: there is no field for it in any request.
- **What happens when that fails?** Whoever reads the diary learns hours and no words. If it cannot be written, there is none, and the answer says that there are no notes.

Reports to us, with made-up or real data, are not built, and nothing is prepared for them.

## What would change our mind

Many answers "I do not know" of one kind: then the diary lacks a line. Or somebody for whom the hours alone are too much: then it can be shorter than fourteen days.

Held by: `packages/engine/test/wrong.test.ts` "nothing of a person’s words"
Held by: `packages/engine/test/wrong.test.ts` "damaged, missing or full"
Held by: `packages/engine/test/wrong.test.ts` "nothing about it is in any request"
Held by: `apps/web/e2e/wrong.spec.ts` "notes the minute and the name of the ring"
