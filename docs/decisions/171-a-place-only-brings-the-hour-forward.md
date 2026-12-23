# 171: A place only brings the hour forward

**PL1, 23 December 2026. Proposed.** For issue 82. The security reviewer and the architect read this before anything is built under `apps/android`. Facts and links: [places.md](../research/places.md).

**The choice.** A reminder with a place is an ordinary reminder with an hour, and that exact alarm is set when the sentence is said. The place has no ring of its own. It may only call *that same ring* early, under the same id. One id is shown once, so it cannot ring twice, and whatever breaks about the place, the alarm knows nothing of it.

## What rings, in every state

| State | What the phone holds | What rings |
| --- | --- | --- |
| The place is not known, or may not be watched | the hour | the hour |
| Waiting to leave | hour and circle. Being there now counts for nothing | the hour, if nobody leaves |
| Waiting to come back | the same, and the one fact "is out" | on coming in, after 2 minutes inside. Else the hour |
| Already out when it is said | the same | the next coming in |
| Rung by the place | nothing. The circle and the fact are gone | nothing more |
| Rung by the hour | the circle for 3 hours more, while the notice is unanswered | nothing more |
| "Still when I am back" | a second ring that was written beforehand: 09:00, or 21:00 after a ring by day | once more, by the place or at that hour |
| Undone, done early, dropped | nothing | nothing |
| Moved to another hour | the new hour, the same circle | as before |
| The place is forgotten | the hour | the hour |
| A second phone | nothing. The phone it was said on rings | nothing, until the reminder is given an hour there: then it takes over |
| Restart, no leave any more, location off, no Google | the hour | the hour. After a restart the circles are set again |
| An older Vidura, or a page | an ordinary reminder | the hour, where it can ring |

## What was settled

1. **Coming counts after being away.** Away means outside for 5 minutes: a position that jumps is no leaving. The first look after a circle is set only says where one is.
2. **"After dinner" has a beginning.** Coming back before 19:00 does not count (breakfast 07:00, lunch 12:00). So a walk to the shop at five is no dinner.
3. **An hour that nobody said** is 22:30 after dinner, 15:30 after lunch, 11:00 after breakfast, 19:00 on leaving. Otherwise 21:00, then 22:30, then 09:00: the first that is half an hour ahead. Where the records have a usual end of the day, the chosen hour lies half an hour before it. The answer says "I chose the hour", and another one is one tap. An hour the thing had already stays.
4. **Fields of their own,** harmless when ignored: `byPlace` on the planned happening, `spot` and `net` on the place. `needs.place` stays what it was, where a thing can be done. A `byPlace` that cannot be read costs the place and never the record.
5. **A place is learnt with "I am there now" and is then a record of its own.** An Undo of the first sentence does not take it along. Everybody's names (home, room, office) are not hidden from a reader; a name of one's own is.
6. **Two places of one name:** the one that is known counts. Saying "I am there now" again moves it, and that is also how somebody moves house. Whoever needs two gives them two names.
7. **The home Wi-Fi** is a second sign beside the circle. Joining it counts at once, if one look at the position says it is not a namesake elsewhere. **Different from the lead's note:** while the app is closed Android does not tell of losing a network. So "gone for a good while" is two looks, 30 minutes apart, from the hour the sentence gives on, and only for a sentence that has one. A name with several senders is not offered.
8. **Not understood is asked, never dropped:** "unless it rains", "every day". A medicine is asked for an hour. "When Asha gets home" is declined.

## The four questions

1. **New to read:** where the named places are, and perhaps the name of a Wi-Fi: on the person's devices, sealed like every record in the copy. On the phone also the circles of open reminders, in the file that holds the rings, under a key that opens before the first unlock. **Google's service on the phone is handed the circle.** What it does with it is not written anywhere we could find.
2. **Who could misuse it:** whoever holds the open phone; somebody one lives with who sets "home" and reads when a notice came; our server; a mail that says "when you get home".
3. **What stops them:** no record says when somebody came, left or stayed, nor that the place and not the hour rang. The core is not told. A notice says "For when you are back", a locked one only "A reminder, 22:30". No coordinate goes to a model, a log, a notice or an error: the assistant is given names only. A mail makes no reminder.
4. **When that fails:** the place falls away, the hour rings.

**For the security reviewer above all.** The lead agrees with both proposals (issue 82) and leaves the last word to the reviewer. (a) may the circles lie in the file that opens before the first unlock? Otherwise a restarted phone in a pocket watches nothing until it is unlocked, and the hour rings. **Our proposal: after the first unlock only,** in a file apart, and the hours stay where they are. (b) Is Google's service acceptable, said in one sentence before Android's question? "To notice this while Vidura is closed, your phone's Google location service is given the place." Whoever does not want that has the hour.

## Weighed

- **A ring of its own for the place, and the hour cancelled when it rang.** Two things that must agree. When cancelling fails it rings twice, and when it goes wrong the other way, never.
- **Our own location service:** nothing goes to Google's service, a notice stands all day, it costs battery, and Google Play ends it in January 2027.
- **Only a button "I am back":** no permission and works everywhere. But whoever thinks of the button has remembered. Kept for the case that Google Play says no.
- **Both phones ring, to be safe:** they cannot hear each other while closed, so it would ring twice. A medicine has the same rule.

## What it does not do

It tells a building and not a room. A dinner in the same house rings by the hour, unless the Wi-Fi notices. **If the one phone is off or lost, no other rings** until the reminder is given an hour there. "This phone is lost" and "Close Vidura here" have to hand it over: that belongs to part E. Until then the answer on every other device says which phone rings it. Said on a page while somebody has two phones, both ring by the hour, as any reminder does today. "Force stop" takes the hour along with everything else until Vidura is opened.

## What would change our mind

Google Play turning the permission down; a circle that is late by more than a quarter of an hour on the owner's phone; or a page of Google's that says circles are kept on their side.
