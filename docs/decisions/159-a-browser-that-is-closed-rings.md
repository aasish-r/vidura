# 159 · A browser that is closed rings

Decided by the lead on V3's paper in #67, 23 December 2026. Held by: `packages/engine/test/browser-rings.test.ts` "while the browser is closed"; `packages/engine/test/browser-rings.test.ts` "does not ring in a browser yet"; `packages/engine/test/browser-rings.test.ts` "the place where the browser is"; `packages/sync/test/push-lock.test.ts` "locked as the standard says"; `packages/phone/test/phone.test.ts` "ringing in a browser is switched off".

**The question.** A page that is closed cannot ring. Whoever has no phone app was told "It waits in your day", and the hour passed in silence.

**Options**
1. *A wake-up without words,* and the page finds out what to say. It tells our server and the browser's maker as much as a locked text does. And if our code does not start in that moment, nothing is shown, and some browsers then take the leave back.
2. *A file for the calendar of the phone.* No server, but the words lie open there, and nothing that moves is followed.
3. **Chosen: the text waits at our server, locked for that one browser** (RFC 8291). The server sends it at its hour and deletes it.

**How it holds**
- **Every device of the person leaves the hours, for every browser that may ring.** Each browser puts the open half of its push key among the locked records; the server is never told of it. So what was moved or done on one device does not ring in a browser that is closed. A device writes only when it has read all that the others wrote, or it would put back what they have moved.
- **An hour has a number that is made from all it says.** The same number is the same ring, whichever device left it. The server is asked which numbers wait, and only the difference is sent.
- **The browser's zone and language count,** wherever the device is that writes.
- **It shows what a phone shows on a locked screen:** "A reminder, 18:00". A page cannot know who is looking. A tap opens the rest.
- Every text is equally long, the time is rounded down to five minutes, and nothing is ever later than what was said.
- **Asked under an answer that has an hour, and never before.** What our server then knows stands in the question. After the yes it rings once, so that whoever does not see it knows it that day.
- A leave that was taken back is said in the bell, and what waited is dropped.

**Not yet**
- **It is switched off** (`RINGS` in `packages/phone/src/web.ts`). Every test runs with it on, but no person has seen a ring come through a real browser's maker. Whoever tries it writes `localStorage.rings = 'try'` in that one browser. Off, nobody is asked and no hour leaves the device.
- **Medicines.** They ring from a browser only once this has been seen to follow from other devices with real browsers. Until then the answer says that the page cannot ring for them.
- **iPhone and iPad.** Only an icon on the Home Screen can ring there, and nobody has held one.

**What it does not do.** It cannot promise that a ring comes: a computer that is off, or a browser that is closed altogether, gets it late, within an hour, or never.

**What would change our mind.** Rings that people miss although their browser runs. Then the calendar file is worth its open words.
