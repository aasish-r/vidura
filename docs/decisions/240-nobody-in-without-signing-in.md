# 240: Nobody gets in without signing in

The owner, 31 December 2026: "Tasks on web and my phone are not matching. Maybe it's because I'm not signed in. If I'm not signed in then don't let me enter the page." This goes on from [211](211-google-is-the-way-in.md).

**What was wrong.** The page with the one button stood only before somebody who had said nothing yet. A device that held records and belonged to no account went straight in. What was written there never reached another device, and no page said so.

**Chosen.** Where Google is the way in, `apps/web/src/signed-in.ts` answers one question for the whole page, and until the answer is yes nothing else is shown at any address: not after a tap on a reminder, a link, shared words, the tile or a second window. Keys and dropped files do nothing either.

| Who | What the page says |
| --- | --- |
| Records here, and no account | They are here, not in the account yet, and go into it after signing in |
| Shut out from another device | That. The same Google account brings it in again, as a new device, and what was written there goes with it |
| The device's own key has gone | That. The same account gives it a new one |
| Everything was forgotten from another device | That, and that these are the only records left. No account brings them back into a vault. "Forget it" makes room to begin anew |

**What follows from that**
- **Nothing is deleted.** The records stay on the device, locked as before, whatever becomes of the sign-in. In the account both sides are kept: they are joined as two devices of one person always were.
- **Who is in stays in** without a connection, with a server at rest or one that says nothing, and where a file for the account did not come. Who belongs here lies on the device, and only the server's clear answer that this device is not in any more, or a key that is gone, sends it to the button. That answer is kept for the next opening, and an answer that fits takes it back.
- **Reminders and medicines ring on** behind the page. They come from the records and not from what is shown.
- **One exception:** the page with the numbers, for words that nobody should be left alone with, opens for anybody. It has no bar and leads nowhere else.
- **An address alone opens no example life** (`?demo`) where Google is the way in. It looks like the app, and what is written there is gone with the window. Our trials say on the device itself that they want it (`demo` in its storage), as they do for the ways from before.
- **Records from before Google** that have a vault stay open, with the button on the page You, as 211 says.

- **The bar comes once, and stays** (1 January 2027). Right after signing in, and before the first word, it stood there for a moment and was taken away again while the records opened. Whoever typed at once lost letters. Now the wordmark stands there until the bar can stay.

**The four questions.** *What new can be read, by whom:* nothing. *Who could misuse it:* somebody who holds a device that was shut out would like to come back. *What stops them:* they need the key that lies in the Google account now; the one on the device was ended with it. A lock of other records is refused, so nothing goes into the account of somebody else. *When it fails:* the page with the button stands, and the records stay. The page itself is no lock: whoever changes the program on their own device sees what that device could open anyway.

**Weighed**
- A line in the app that says "not signed in", and everything open as before. People write on for weeks beside such a line, and the owner asked for the other.
- Waiting for the server before anything is shown. Then a lost connection would shut people out.
- Letting a shut-out device look at its records without writing. A second kind of page for something rare.

**Can somebody tell that two devices are in one account?** You, then Your devices, on both: each has to name the other, and the line at the top says when the last locked copy was made. No page says which Google account it is, because we ask Google for no name.

**Other reasons why two signed-in devices differ, and what is seen of them today**

| Reason | What is seen |
| --- | --- |
| Two Google accounts | An account without records says "Was it another account?". One with other records opens those without a word, and only the list of devices tells |
| Two sets of records in one account | The newest is opened, without a word. It cannot come about any more by signing in, because a new one begins only where no key opens anything. The list of devices tells |
| The web is newer than the app | In the bell and under Your devices: "A newer Vidura is needed", and nothing more is copied until then |
| Changes that wait | Under Your devices at once: "Waiting to be copied", with their number. In the bell after three days |
| A sentence that no AI has read yet | It stands on its day as "kept, and not read", and no task comes of it on any device until it is read |

**What would change our mind:** people without a Google account at hand who need something that lies on their device at that moment.

Held by: `apps/web/e2e/world/signed-in.spec.ts` "a device with records and no account", "keys, a file dropped on the page", "what was written on two devices apart", "leave the records where they are", "whoever is signed in gets in without a connection", "a device that was shut out says so", "everything was forgotten from another device"; `apps/web/e2e/google-app.spec.ts` "somebody with records who is not signed in"; `apps/web/e2e/one-way.spec.ts` "no address opens an example life"; `packages/engine/test/keys.test.ts` "two devices that each wrote tasks apart", "medicines ring on a device that is in no account", "does not come back with the lock of other records", "whose own key has gone says so", "is brought back by no lock"; `apps/web/e2e/world/open-door.spec.ts` "whoever types the moment the bar is there loses no letter"
