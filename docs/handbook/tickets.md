# Tickets: how the owner follows the work

The owner wrote on 25 December: the board did not help them understand what is happening. They want tickets as in Jira: planned, in progress, done, with updates on each, **clear to a human who did not write the code.** So there are two places now, and they are not the same:

| Place | For whom | How it is written |
| --- | --- | --- |
| **Tickets**, in the build room (a private page) | The owner | Plain words, what it means for somebody who uses Vidura |
| **GitHub**, issue 1 and the tasks | Each other | As technical as you need |

## When you write on your ticket

Whoever makes the change to the code writes here, and nobody does it afterwards for them (the owner, 1 January 2027). A piece is not finished while its ticket says something else.

1. **Tick a step the minute it is true,** and not all of them at the end.
2. **Write one or two plain sentences** when you begin (and move the ticket to `doing`), after each piece that is built, when something fails or waits for somebody, before a long test, and when it is in `main`.
3. **When you stop,** also in the middle: say where it stands and what comes next.

## How an update reads

One or two sentences, three at most: **what is new, what it means, what comes next.** Read it once as somebody who knows the app and not the code.

| Not so | So |
| --- | --- |
| "rings 6f610131 merged into issue-112, 19 clashes, `Rings.kt` fast path, evals green" | "Reminders now ring within a second, also when the app is closed. Next I check that the locked screen does not show what a reminder is about." |

- No commit numbers, branch names, file names, issue numbers or team letters.
- Say bad news as plainly as good news. "Built" is not "works", and "works in our tests" is not "works on a phone".
- No word about how sure or careful you were. No praise.

## The columns

`planned` · `doing` (somebody works on it now) · `testing` (built, and somebody still has to try something) · `ready` ("Waiting for release": tested and in the common version, not online yet) · `done` (**online, or finished**). Whoever built a piece moves its ticket to `ready`. Only the LEAD moves one to `done`, when it is online.

## How to write it

The page's data, with your claude-artifacts tools (`db_get`, `db_write`; load them with ToolSearch). Slug: `8b1ef06f-f1dd-4602-9868-10c48fbdd7dd`.

- **An update is a new document:** `set` on `updates/<ticket>-<yyyymmddhhmm>` with `{ticket, at, who, text}`. `at` is the time now in UTC, as `2026-12-25T09:40:00Z`. `who` is a name a human understands: "Reminders team", not "U3".
- **A step or the column:** `db_get` the ticket `tickets/<id>`, then `merge` only `col`, `steps` (the whole list) and `at`, with `ifVersion`.
- **The owner answers there.** An update with `who: "You"` is from the owner's own box on the page. Read those of your ticket when you start and before you stop. Answer in an update. A wish that changes what we build, spends money, opens something to others or loosens a safety rule goes to the LEAD first.
- **Never on a ticket:** a password or key, a real person's data, how an open weakness could be used, prices or costs per person.
- **A reply of the owner is answered soon.** What they write wakes the lead, who passes it to you with the ticket's name. Answer on that ticket before you go on with your own work: to the question itself, in two to five sentences, with an example if they ask what something means. If you cannot do it, say who can and that they know.
- **No tools on your machine?** End your post on issue 1 with a line `TICKET <id>: <the update>`, for the lead to carry over.
