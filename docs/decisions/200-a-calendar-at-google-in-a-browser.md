# 200. A calendar at Google, read in a browser

**Choice.** A browser may read a person's Google calendar, by a tap and never by itself (#140). The switch is `apps/front/google.json`. Since 27 December 2026 it holds the owner's client id with `"for": "try"`: offered only in a browser that was opened for a try. With an empty id nothing offers it, and there is no address for it.
- **For everybody since the afternoon of 27 December 2026** (`"for": "all"`, the lead): the page said that only the phone can read a calendar, and the owner believed it. Vidura is for a few people we know, and the hundred of an unchecked project are enough for them. Before the tap the page says that Google will warn, and what leads on.
- **Three steps and not two:** off; `"for": "try"`, where the id is there and only a browser that was once opened at `/calendar#try` is offered it; `"for": "all"`. The step between lets the owner try a real account before anybody else sees a button. It is no protection, and whoever finds the address can try it too.
- **The narrowest leave that shows a name:** to see events on calendars the person owns. What comes back must be exactly that one; more, less or another reads nothing.
- **The whole page goes to Google and comes back to `/calendar`.** Signing in with Google is to come back to `/g` (decision 140), under other rules, so this is an address of its own. Only there may a page ask Google, at one address for events and one to give the leave back. Afterwards the app is loaded afresh without that right.
- **The leave is in no storage, no record and no log.** It ends with the reading, or after fifteen minutes.
- **An answer is believed only by the window that asked,** once, within ten minutes. Otherwise somebody else's link could put somebody else's calendar on a person's day.
- **The worker that keeps the files does nothing at `/calendar`.** It could see what stands behind the `#`.
- **Only what the person accepted is taken.** `maxAttendees=1` lets Google send their own entry alone, so no guest is read. Events that Google makes out of mails stay out, because anybody can send a mail.
- **A reading that failed, or was cut at 2,000 events, takes nothing away.** The newest whole reading wins for the days it covers.
- **Where a phone brings the calendar, the browser offers nothing,** and what a browser had read goes. Otherwise a meeting stands there twice.
- **Stopping** removes every event here and asks Google to take the leave back. If that cannot be seen, the page says so and leads to Google's own page.

**The four questions.** *What new can be read, by whom?* Names and hours of a person's own events, by their device. Our server gets them only locked, in the person's copy. Google learns that somebody uses Vidura, and when they tap. *Who could misuse it?* Whoever sends an invitation or a forged answer, and an extension in the browser. *What stops them?* The rules above; nothing of ours stops an extension. *What when that fails?* Nothing is filed, and that is said.

**Weighed.**
- *Google's own script on our page.* It is what Google advises. It would be the only foreign program in an app that holds somebody's life.
- *A code and a secret on our server.* Then our server would hold a key to people's calendars.
- *The implicit way,* taken. Google [calls it insecure](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) for pages of this kind, because a leave in an address can be caught. It is taken out of the address before anything else runs, and it cannot write.
- *Reading by itself, once an hour.* It would need a leave that lasts.

**What Google's pages say** (25 December 2026): [`maxAttendees`](https://developers.google.com/workspace/calendar/api/v3/reference/events/list): "If there are more than the specified number of attendees, only the participant is returned." [The leave](https://developers.google.com/identity/protocols/oauth2/resources/granular-permissions): "Your app should always check which scopes were granted by the user." [Taking it back](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow): the address does not support CORS, so the page cannot read its answer and asks for an event afterwards instead.

**Not known.** Whether this leave reads the calendar called "primary", and how an event without guests looks. Both show with the first real account.

**Before it is switched on:** the reviewer attacks `/calendar`, and the owner has made the client. The page about privacy and "What leaves this device" name Google by the same switch: the first when a client id stands there, the second once somebody has read a calendar.

**What would change our mind.** Google ends the implicit way, or offers one for pages without a secret.

Held by: `packages/phone/test/google.test.ts` "only what was accepted is taken"; `packages/engine/test/calendar.test.ts` "where a phone brings the calendar a browser adds nothing"; `apps/front/test/front.test.ts` "one empty setting is the switch"
