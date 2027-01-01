# 274. The bell can be emptied

1 January 2027. The owner: "Ability to remove notifications I asked for but does not seem to exist."

**The choice.** Everything that stands in the bell has the same button, "Dismiss", and "Clear all" from two things on. One press has one Undo. It takes the line off the list and changes nothing behind it.

1. **The bell is a list, and clearing a list silences nothing.** What rings goes by the records (`openQuestions`, `openLooks`), and not by the list. Until now a question that was put away lost its reminder too.
2. **An open question that was put away can still be answered.** It waits in a closed line at the foot of the bell, because the page of mail, the search and the reminders on a phone lead there.
3. **What is about the records is off on every device. What is about this device is off on this device alone:** who came in, a key, the notice about the locked copy, mail on this phone, medicines that end here. That mark lies beside the records, never goes out, and no mark that arrives from elsewhere counts for it. So a device that should not be there cannot clear away that it came in.
4. **Only what the page had drawn is named in the press.** A device that came in a moment ago stays. Each coming and going has a mark of its own, so a later one of the same day has its line.
5. **Who came and who went stands under Your devices as well,** for the same two weeks, whether or not it was cleared.

6. **With a finger a line can also be swiped to either side.** It presses the line's own button, so it has the same effect and the same Undo. It is fetched with the page, stays out of the way of scrolling and of Android's way back at the edge, and is never the only way.

**Weighed.** *One mark for everything, in the records:* simple, and any device that is in could hide itself on the others. *No button for devices and keys:* safe, and the owner sees again a line that cannot be removed. *A button that answers the question with "no":* then clearing a list decides things.

**Security.** Nothing new can be read by anybody, and nothing more leaves the device. Who could misuse it: a device that is in and should not be. What stops it: 3 and 4. When the mark is lost, the line comes back.

**On Android** every notice but a running focus can be swiped away. A swipe is quiet and is no answer.

**What would change our mind.** People who clear the line about a new device without reading it: then it asks for a look first.

Held by: `packages/engine/test/keys.test.ts` "can be cleared from the bell", `packages/engine/test/keys.test.ts` "no other device can clear here", `packages/engine/test/bell-off.test.ts` "everything goes in one press", `apps/web/e2e/clear-bell.spec.ts` "from an empty app to an empty bell".
