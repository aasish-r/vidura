# 083 "The website is now Friday", and six hours of it stay on Tuesday

**When: step 1 now, before the next version goes online; step 2 right after. Size: step 1 two hours, step 2 half a day.** For V4. It is the LEAD's rule of 26 December, "Vidura says that something was changed only after reading back", on a road that nobody has on the list.

**What is wrong.** Work that was kept from a look stands in pieces: Monday 8 hours, Tuesday 6. A sentence or a tap about the whole of it changes only the next piece, and the answer speaks of all.

**Proof:** [`083/moved.mts`](083/moved.mts), on `main` b7f1d885, readings given by hand.

| Said or tapped | Vidura says | What stands |
| --- | --- | --- |
| "Move the Meridian website to Friday" | "Meridian website is now Fri 1 Jan." | Tue 6h, Fri 8h |
| "... to next Monday" | "... is now Mon 4 Jan." | Tue 6h, Mon 8h |
| "... is due on the 12th now" (read as a move with a last day) | "... has no day now." | Tue 6h; **the 8 hours of Monday are gone** |
| the tap "no day" | done | Tue 6h |

The first two are the same without a model. Undo brings all of it back. "Drop it" and "It is done" are right: they ask `piecesOf`.

**The cause.** `moved` in `commands.ts` takes `nextDay`, the one next plan. Ticking and dropping learned about pieces, moving did not.

**The change**

1. **No untrue answer.** A new last day alone changes the last day and takes nothing off the plan. "No day" takes all open pieces. A move that reaches one piece of several says so: "8 hours of the Meridian website are now on Fri 1 Jan. 6 hours stay on Tue 29."
2. **The whole work moves.** The reckoning can do it already: [`083/again.mts`](083/again.mts) asks `lookAhead` for the same work again, with the days before Friday kept free and nothing else moved. It comes to Fri 8h and Mon 4 Jan 6h, in time for the 8th. No new record or page. A piece that is moved by its own row stays a move of that piece.

**One trap in step 2,** seen in the same script: `lookAhead` numbers the new pieces from 1. Where the first piece is done, the new one gets its name and would write over the hours that were worked. The next free number is needed; `spareId` in that file does it for work in two parts.

**The tests:** each row, said and tapped, and what stands read back from the records; a done piece that survives a move; as a planted fault, `moved` that looks at one piece only.

**What it costs to leave it.** Whoever moves the website to Friday looks away, and on Tuesday six hours of it stand in their day.

**Not tried:** a page, and step 1 as code.

**The four questions:** nothing new is read, kept or sent.
