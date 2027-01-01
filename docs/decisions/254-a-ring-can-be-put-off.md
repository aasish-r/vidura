# 254: A reminder and a task can be snoozed, and of a tablet only the ring goes

**1 January 2027. The owner asked for it:** "Also allow snoozing notifications/tasks", and for the same notices: "Also reminders should say what they are reminding about".

## The choice

**On the notice.** Beside "Done" stand "In 1 hour" and "Tomorrow", also on a locked phone. Chrome shows two buttons, so there it is "Done" and "In 1 hour". An hour is the commonest wish, and it does not hang on what time it is.

| What rang | What goes | What stays |
| --- | --- | --- |
| A task or a reminder | its hour, as if it had been moved by hand | its last day, its name, its length |
| Something that repeats | the hour of this one turn, never past the next one | the rule and every other turn |
| "Remind me two hours before" | the reminder, at the latest to the beginning ("When it starts") | the hour of the appointment. When it is moved, the reminder is again two hours before |
| A tablet | the ring on this phone, and nothing else | the hour of the dose, so "Taken" marks that very one |

- **The phone does it alone.** A button carries when it rings again (`again`: in so many minutes, at a moment, or tomorrow at this clock time) and how late it may be at the most (`last`). The phone writes the new ring in the same moment in which the old one falls silent, so it also works with the app closed and without a line. When the app is opened, the press is filed with the minute that the phone has reckoned, and the core's own ring has the same name or the same minute: it rings once.
- **Where it would be too late, nothing happens.** The notice stays, without that button, and the other rings come as before.
- **A tablet.** "In 1 hour" stands in the place of "Later" and of the second ring, and the notice offers it again. It is offered only where it ends at least half an hour before the same medicine is due again. Where it does not fit there is "Later", and the second ring comes. Nothing about it is written down, and nothing is said about taking it late.
- **Before four in the morning** "Tomorrow" is the day that has begun on the calendar.
- **In Chrome a closed page has no records and sets no ring.** The press is kept in the browser's own locked drawer, a page opens on the thing and files it. A tablet has no buttons there, as before. The button for a payment says "Done" and not "I have paid it".
- **In the app** a small clock stands beside the bin on what has come or comes within the hour, and "Snooze" on the page of a task: in 1 hour, this evening, tomorrow, another day. Only what is later than it stands. One line says until when, with Undo. Nothing counts how often.

**What a notice says.** An open phone says what it is about, and of a tablet which one. Android draws only one line of the version for a lock screen, and no button of it. A notice that is not marked as public is only the name of the app there, and until now none was: whoever hides what is private had no "Taken" on a locked phone. So on such a lock screen the short notice itself comes, marked as public, with its buttons, and its own words take its place, without a sound, once the phone is open. Where somebody lets their lock screen show everything, the words stand there at once, a medicine's name too: that is their switch, and it replaces the rule of [180](180-one-tablet-one-notice.md) that a locked phone never names one. A tablet for one day is called "once" and not "repeats".

## Weighed

- **A reminder of its own for each snooze.** Then the task is there twice, and "Done" on one leaves the other.
- **Writing down that a tablet was put off.** Another device would have to agree about it, and a dose would have two hours. A ring is a matter of the one device that rings.
- **Handing Android the full words with a locked version beside them.** Tried on a simulated phone: "Taken" was gone from the lock screen.
- **The new hour as one more text at our server for a closed Chrome.** It would have to lie there for every reminder, whether or not anybody presses.

## Four questions

What new can be read, and by whom: on a phone whose owner lets the lock screen show everything, the name of a medicine and of a reminder. Our server sees nothing new: a text for a browser is as long as before, and the new field `later` lies in the locked records. Who could misuse it: somebody who holds the locked phone can put a reminder off, by an hour or a day. They cannot tick it. What stops them from silencing a tablet: each press puts another ring in its place, and the next dose rings in any case. An address with a press in it does nothing: a press is taken from the browser's drawer alone.

**An older version** ignores `later` and reminds at the first hour.

**What would change our mind.** People who snooze the same thing for days: then the question is whether it belongs on another day, and Vidura could offer one. People who miss half an hour for a tablet.

Held by: `packages/engine/test/snooze.test.ts` "from an empty app: a reminder rings", "the app was opened between the press and the ring", "two devices", "snoozed twice", "across midnight", "another zone", "something that repeats", "an appointment", "what ends today", "is left alone when an old press is filed", "a tablet: only the ring goes", "never goes past the next dose", "rings no more, also where its ring was put off", "dice", "with Undo", "never a tablet, a payment made", "says which one"; `packages/engine/test/once.test.ts` "a tablet for today only is once"; `apps/web/e2e/snooze.spec.ts` "on its own page", "on the list", "on the day"; `apps/web/e2e/rings.spec.ts` "also with no page open"

The phone's half is held by `RingsTest.kt` ("put off"), and by the checks on a simulated phone in `apps/android/device.ts` ("Snoozed on the locked phone").
