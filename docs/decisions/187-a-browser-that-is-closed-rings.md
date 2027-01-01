# 187 · A browser that is closed rings

Decided by the lead on V3's paper in #67, 23 December 2026. Held by: `packages/engine/test/browser-rings.test.ts` "while the browser is closed"; `packages/engine/test/browser-rings.test.ts` "the place where the browser is"; `packages/sync/test/push-lock.test.ts` "locked as the standard says"; `packages/phone/test/phone.test.ts` "a browser may ring where it can"; `workers/vault/test/rules.workerd.test.ts` "so new that its maker does not know it yet". The minute and the switch: `packages/engine/test/browser-rings.test.ts` "turned off, our server is told of no hour more finely"; `packages/phone/test/open-rings.test.ts` "the open page rings by itself"; `apps/web/test/privacy.test.ts` "the hour to its minute"; `workers/vault/test/rules.workerd.test.ts` "holds up no other". Medicines: `packages/engine/test/browser-rings.test.ts` "taken, left out, moved or stopped on another device"; `packages/engine/test/browser-rings.test.ts` "beside the app on a phone"; `packages/engine/test/browser-rings.test.ts` "nobody would wake it for"; `packages/engine/test/one-dose.test.ts` "only the second heard that it was taken".

**The question.** A page that is closed cannot ring. Whoever has no phone app was told "It waits in your day", and the hour passed in silence.

**Options**
1. *A wake-up without words,* and the page finds out what to say. It tells our server and the browser's maker as much as a locked text does. And if our code does not start in that moment, nothing is shown, and some browsers then take the leave back.
2. *A file for the calendar of the phone.* No server, but the words lie open there, and nothing that moves is followed.
3. **Chosen: the text waits at our server, locked for that one browser** (RFC 8291). The server sends it at its hour and deletes it.

**How it holds**
- **Every device of the person leaves the hours, for every browser that may ring.** Each browser puts the open half of its push key among the locked records; the server is never told of it. So what was moved or done on one device does not ring in a browser that is closed. A device writes only when it has read all that the others wrote, or it would put back what they have moved.
- **An hour has a number that is made from all it says.** The same number is the same ring, whichever device left it. The server is asked which numbers wait, and only the difference is sent.
- **The browser's zone and language count,** wherever the device is that writes.
- **It says what it is about** (the owner, 1 January 2027; until then only "A reminder, 18:00"). Below, "It names what it is about".
- Every text is equally long, the time is the minute that was said, and nothing is ever later.
- **Asked under an answer that has an hour, and never before.** Under every such answer until there is a yes or a no: as one of the offers that come once a day it was mostly not asked at all, and nobody was told that nothing would ring. What our server then knows stands in the question. After the yes it rings once, so that whoever does not see it knows it that day.
- **A place that is new may be unknown to its own maker.** Google's service called several places "unsubscribed or expired" that Chrome had been given a second before. The server took that for a leave taken back, and nothing rang there until the page was opened again. So it asks up to four more times within half a minute before it believes it, and only for what still waits.
- A leave that was taken back is said in the bell, and what waited is dropped.

**Medicines** (28 December 2026)
- **They ring in a browser as on a phone:** at their hour and once more half an hour later, "Medicine, 08:00", and under it which one. Marked, moved, left out or stopped on any device that is in touch, the hour is taken off the server at once.
- **Beside the app on a phone the browser stays quiet.** "Taken" on a closed phone reaches nobody before its app is opened, and the browser would ring half an hour after the tablet was taken. So the phone's app writes down for which medicines it rings, and the browsers ring for all others: one that was told in the browser while the phone was closed rings there until the phone has heard of it. A phone that may not ring says so. One from which nothing has come for 21 days rings no more by itself, and does not count. An app from before this says nothing, and counts as one that rings.
- **The phone names a medicine and its hour, and nothing else.** So its word shows that it heard of a new one, and not that it heard of other days, a later end or another hour for one day. After such a change the answer says that the phone rings for it once it was opened there (1 January 2027). Who rings has not changed. Held by: `packages/engine/test/browser-rings.test.ts` "a change to a medicine that the phone rings for".
- **Our server holds three weeks and nothing beyond them.** A phone also holds the next ring of what has none in that time, up to a year ahead (1 January 2027); that stays on the phone. A browser gets such an hour once it lies within three weeks and a device of theirs is opened, and until then no answer there speaks of a ring. Held by: `packages/engine/test/browser-rings.test.ts` "nothing that lies more than three weeks ahead"; `packages/engine/test/phone.test.ts` "more than three weeks away rings as well".
- **Promised only where it can ring:** the browser has said yes, and our server knows where it is reached.
- **What was handed to the browser's maker cannot be taken back.** A computer that was off gets it when it wakes, within an hour, and a mark made without a connection reaches our server late. So a tablet's ring that comes more than ten minutes after its hour says: "This comes late. Look here first whether you have taken it." And a page that opens takes the notices of what is marked off the screen.
- **A medicine told on two devices apart,** on one before its hour and on the other after it, with "took it" on the second only: the turn of the first does not ring ([181](181-said-on-two-devices-is-one.md)).
- **An older version looks for these browsers under another name** and finds none. It rings for no medicine, and would have taken their hours off the server. So whoever changes something on an old version does not move what rings in a browser; the next device with this one does.

**Seen in a real Chrome** (159, on Linux) with Google's own service, on 28 December 2026: `apps/web/e2e/chrome/rings.mjs`, asked for with `gh workflow run web.yml -f only=chrome`.
- *The way in:* the question under the answer, Chrome's own question with its Allow pressed, a place at Google that our server took, and the ring to try it.
- *A task and an appointment:* on the desktop within a second of their hour, with the page open and with it closed. A tap opened Vidura on that day. With Chrome itself closed at the hour it came three seconds after Chrome was opened again.
- *Medicines, with a second Chrome as the other device* and no page of ours open in the first: they rang on their hour, and the one that nobody marked once more half an hour later. One that was taken on the other device before its hour, one that was moved there and one that was stopped there stayed silent, the moved one rang at its new hour, and one marked there after its first ring had no second.
- *Asked by name in a group,* with Vidura behind another tab ([218](218-a-closed-phone-looks-at-its-groups.md)).
- *Played all the same:* our server ran on the test machine and not at Cloudflare, the AI was the stand-in, and the desktop was a program that writes down what Chrome hands it. On a real one the settings of Windows or macOS can still keep a notification away.

**The first try on the live page showed nothing: why, and what was mended** (28 and 31 December 2026)
- **What was asked for was never sent.** "In three minutes" has its hour in five minutes that have begun already. A device rounds down to them, saw an hour that was over, and left nothing at our server. Nobody was told. This is read from the code and played in `browser-rings.test.ts`; nobody has looked into the live server.
- **A browser that was allowed a moment ago could lose its place for good.** Google's service may call a new place gone for longer than the half minute in which our server asked again. Then the server forgot the place, and nothing rang there until the page was opened again. Now it asks once a minute for ten minutes, and one place that does not answer holds up no other hour.
- **"I have just rung once" was said before anybody knew it.** The page says now that it is ringing, then that it has rung, or after more than a minute that nothing came.
- **An open page rings by itself** when nothing has come twenty seconds after the hour, once, on the minute that was said. It knows its hours anyway, so nothing is sent for it. About a medicine it speaks only while it is in touch, because the tablet may be marked elsewhere. Where no other device holds the records there is no elsewhere, and it rings all the same (1 January 2027). Held by: `packages/phone/test/open-rings.test.ts` "where no other device holds the records".
- **A closed browser rings at its own minute** (`TO_THE_MINUTE`), once the owner has said yes to it. Our server is left the minute of each hour and not the five minutes in which it lies. That is more than it learned before, and the page about privacy and the question say so. The words were locked before and stay so, and Google learns the minute at which it is woken, as now. Before, a closed browser rang up to five minutes early, and not at all for what was nearer than that.

**It names what it is about** (the owner, 1 January 2027, asked whether Chrome may say it although anyone who sees the screen can read it: yes)
- "Call the bank" with its hour under it, and "Medicine, 08:00" with the medicine's name under it, as on an open phone. In a closed browser, in an open one, and when it comes late: then the name stands before "This comes late". A question about an hour that was not understood still names nothing.
- **Nothing new leaves the device that anybody there can read.** The words go into the text that was locked for that one browser before, 1,024 bytes for every ring. The number of an hour is made from its words and from a salt that lies among the locked records, so whoever guesses the words cannot test the guess. An open page shows its own words, and nothing is sent for that.
- **A name that does not fit is cut, and the cut shows.** Before, a text that was too long was left out, which was silence, and with names in it that could happen to anybody.
- **What is new to read:** whoever sees the screen reads what the reminder is about, and a medicine's name. A locked computer shows it where its settings let notices stand there, and keeps it in its own list. The question before the leave and the page about privacy say so. Whoever had allowed it before that day was not asked again.
- **A device with an older version** still writes "A reminder, 18:00", and the next one with this version puts the words back. A medicine that was marked is silent either way, so these browsers keep their name among the records.

Held by: `packages/engine/test/browser-rings.test.ts` "learn no word of a ring", "a name that is too long is cut", "says which tablet"; `packages/phone/test/open-rings.test.ts` "says what for"; `apps/web/test/privacy.test.ts` "the hour to its minute"; `apps/web/e2e/rings.spec.ts` "still which one"

**What is new to read, for whom.** Our server, and whoever breaks into it, sees 08:03 where it saw 08:00. An hour that is not a round one may hint at a habit a little more.

**Not yet**
- **iPhone and iPad.** Only an icon on the Home Screen can ring there, and nobody has held one.
- **Edge, Firefox and Safari on a Mac** go by the same standard, and nobody has tried them.

**What it does not do.** It cannot promise that a ring comes: a computer that is off, or a browser that is closed altogether, gets it late, within an hour, or never.

**What would change our mind.** Rings that people miss although their browser runs. Then the calendar file is worth its open words.
