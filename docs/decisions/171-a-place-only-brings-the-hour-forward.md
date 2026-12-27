# 171: A place only brings the hour forward

**PL1, 23 December 2026.** For issue 82. Read by the architect, the security reviewer and the lead the same day; what they changed is in here. Facts and links: [places.md](../research/places.md).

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
| A second phone, or a new one | the hour, and no circle | the hour, unless it has heard that the thing is done |
| Restart, no leave any more, location off, no Google | the hour | the hour. After a restart the circles are set again |
| An older Vidura, or a page | an ordinary reminder | the hour, where it can ring |

## What was settled

1. **Coming counts after being away.** Away means outside for 5 minutes: a position that jumps is no leaving. The first look after a circle is set only says where one is.
2. **"After dinner" has a beginning.** Coming back before 19:00 does not count (breakfast 07:00, lunch 12:00). So a walk to the shop at five is no dinner.
3. **An hour that nobody said** is 22:30 after dinner, 15:30 after lunch, 11:00 after breakfast, 19:00 on leaving. Otherwise 21:00, then 22:30, then 09:00: the first that is half an hour ahead. Where the records have a usual end of the day, the chosen hour lies half an hour before it. The answer says "I chose the hour", and another one is one tap. An hour the thing had already stays.
4. **Fields of their own,** harmless when ignored: `byPlace` on the planned happening, and `spot` on the place, which holds the position and the name of the Wi-Fi as one fact. **From when on a place counts is written as a clock time and a number of days before the hour, and always written.** So it moves with the hour, whoever moves it, an older Vidura too. Otherwise "tomorrow" would ring tonight. `needs.place` stays what it was, where a thing can be done. A `byPlace` that cannot be read costs the place and never the record.
5. **A place is learnt with "I am there now" and is then a record of its own.** An Undo of the first sentence does not take it along. Its id is worked out from the one it leaves, so two devices that learn it apart have one. Everybody's names (home, room, office) are not hidden from a reader; a name of one's own is.
6. **Two places of one name:** the one that is known counts. Saying "I am there now" again moves it, and that is also how somebody moves house. Whoever needs two gives them two names.
7. **The home Wi-Fi** is a second sign beside the circle. Joining it counts at once, if one look at the position says it is not a namesake elsewhere. **Different from the lead's note:** while the app is closed Android does not tell of losing a network. So "gone for a good while" is two looks, 30 minutes apart, from the hour the sentence gives on, and only for a sentence that has one. A name with several senders is not offered.
8. **Not understood is asked, never dropped:** "unless it rains", "every day". A medicine is asked for an hour. "When Asha gets home" is declined.

9. **The hour rings on every phone of the person. Only the place belongs to the one it was said on.** Once too often is a small thing, never is not. A phone cannot tell whether another still exists: with a new phone the first version of this page would have rung nowhere. The price: called by the place on one, somebody may hear the hour on the other, unless *Done* has reached it.
10. **At the moment of arriving nothing is written and nothing is sent.** Every change carries its minute to all devices, so any record made then would be the trail that must not exist. The core never hears that the place rang, and the day goes on showing the hour. *Done* writes its own minute, as under every reminder.

## The four questions

1. **New to read:** where the named places are, and perhaps the name of a Wi-Fi: on the person's devices, sealed like every record in the copy. On the phone also the circles of open reminders, in the file that holds the rings, under a key that opens before the first unlock. **Google's service on the phone is handed the circle.** What it does with it is not written anywhere we could find.
2. **Who could misuse it:** whoever holds the open phone; somebody one lives with who sets "home" and reads when a notice came; our server; a mail that says "when you get home".
3. **What stops them:** no record says when somebody came, left or stayed, nor that the place and not the hour rang. The core is not told. A notice says "For when you are back", a locked one only "A reminder, 22:30". No coordinate goes to a model, a log, a notice or an error: the assistant is given names only. A mail makes no reminder.
4. **When that fails:** the place falls away, the hour rings.

## What part E has to keep

The lead and the security reviewer agree to both open points, on these conditions. Each gets a test that attacks it.

1. **The circles lie in a file of their own that opens only after the first unlock.** It holds those of open reminders and no others, and goes with them. The hours stay where they are and ring before it.
2. **Google's service gets the least:** a position, a radius, and a request id made by chance on the phone. No name, no words, no id of ours.
3. **What comes back carries that id alone,** to a receiver no other app can call, and stands in no log.
4. **It is said before Android's question:** "To notice this while Vidura is closed, your phone has to allow your location all the time. Google's location service on it is given a circle around the place. I keep where the place is, never where you have been." No claim about what Google does with it.
5. **"One id is shown once" rests on the phone's own list.** The id holds the hour, so a new hour is a new ring, also after the place has rung. A ring that came early is remembered by its hour and not by the minute it rang: the list forgets after three days, and Friday's may ring on Monday.
6. `play-services-location` is a new package. Its size in the finished app is measured and written here before it joins. **Measured on 27 December: 43 KB** (5,130 KB before, 5,173 KB now). It brings no permission of its own. Three of Google's libraries that were in the app already come in newer versions with it (`shipped.txt`).

## The phone's half, 27 December 2026

- `Near.kt` decides which ring is called early, and knows nothing of Android. The made-up phone of the engine's tests and the Kotlin play the same 240 days (`near.json`) and have to ring the same.
- `Places.kt` holds the circles, `Bell.kt` shows a ring early under the id and the hour it had. The hour is set first, and nothing about a place can stop it.
- **A place is looked up only after the full leave.** With a no, or only "while using the app", no position is asked for at all.
- **One position, for "I am there now", comes from the phone itself** and not from Google's package. If it is off by more than 100 metres, or takes longer than 20 seconds, it is not taken, and the page says so.
- **A circle ends by itself** when the last ring that needs it could no longer be shown, also if Vidura is never opened again.
- **Google's service may refuse a circle:** in the first minutes after a restart, and for as long as its location accuracy is switched off. It is tried again every five minutes, and who was out is still out.
- **The phone looks once itself when a circle is new.** Google's service first says where somebody is when it hears a position, and for a sentence said while out that can be at home already. Then they counted as there all along, and coming home rang nothing. So one position is asked of the phone at once. Only a clear "elsewhere" is kept, as the one fact "is out", also when Google's service has said "inside" meanwhile: for a new circle it may answer from a position minutes old. The position is not kept. Held by: `apps/android/test/shell.test.ts` "a place is asked for only when"
- **Measured on an emulator, Android 17:** whoever was there already was told 36 seconds after the circle stood. A phone that lies still is looked at every five minutes, so coming home takes two minutes on purpose and up to five more.
- **A ring by the place has no "Still when I am back".** They are back.
- **Switched off:** `PLACES` in `apps/web/src/phone.ts`. The owner's word of 27 December 2026 switched on what is finished, and this is not any more: since that day only the AI reads what people say ([226](226-one-road.md)), and it gives no place with a reminder. So "when I get home" makes none in the app. The form of its answer needs a field for it first. While it is off the page tells the core nothing of places, and nobody is asked.
- **With the switch these go into `privacy.html`,** under "Reminders by place": "In the Android app a reminder can come when you get home, or to another place you named. Vidura says why before the phone asks. The phone then has to allow your location all the time, and without that the reminder comes at its hour." and "Kept is where that place is, among your locked records and so in the locked copy too. When you came or left, and where you have been, is written down nowhere. No position goes to a model. Google’s location service on your phone is given a circle around the place, without its name and without your words. We found nothing from Google that says what it does with such a circle."
- **Not built yet:** the home Wi-Fi (point 7 above). Until then a dinner in the same house rings by the hour. The core understands the sign already, and the phone does not send it.

## Weighed

- **A ring of its own for the place, and the hour cancelled when it rang.** Two things that must agree. When cancelling fails it rings twice, and when it goes wrong the other way, never.
- **Our own location service:** nothing goes to Google's service, a notice stands all day, it costs battery, and Google Play ends it in January 2027.
- **Only a button "I am back":** no permission and works everywhere. But whoever thinks of the button has remembered. Kept for the case that Google Play says no.
- **Only one phone rings, also by the hour.** Our first version. It never rang twice, and with a new phone it never rang.
- **The platform's own circle,** which hands nothing to Google's service directly: it may look only every half hour to two hours. The hour is as good.

## What it does not do

It tells a building and not a room. A dinner in the same house rings by the hour, unless the Wi-Fi notices. "Force stop" takes the hour along with everything else until Vidura is opened.

## What would change our mind

Google Play turning the permission down; a circle that is late by more than a quarter of an hour on the owner's phone; or a page of Google's that says circles are kept on their side.

Held by: `packages/engine/test/near-cases.test.ts` "the days that the Kotlin plays"; `packages/engine/test/near.test.ts` "the hour is on the phone the moment it is said"; `packages/engine/test/near.test.ts` "a thousand made-up days"; `packages/engine/test/near.test.ts` "the place belongs to one phone, and the hour rings on every one"; `packages/engine/test/near.test.ts` "from when on it counts moves with the hour"; `packages/engine/test/near.test.ts` "at the moment of arriving nothing is written"; `packages/engine/test/near.test.ts` "no coordinate and no name of a network"; `packages/engine/test/near.test.ts` "a medicine never waits for a place"; `packages/assistant/test/by-place.test.ts` "look-alikes are no reminder by a place"
