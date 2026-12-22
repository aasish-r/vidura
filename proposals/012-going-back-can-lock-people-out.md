# 012 Going back to the version before can lock people out

**When: the page now, the check before the second release. Size: an hour. For S1.**

**What is wrong.** `docs/when-it-goes-wrong.md` says of a bad version that can lose records: "Then go back first and ask afterwards." That is right until a release changes how records are stored. From then on it is the worst thing to do. Whoever has opened the newer version once can open nothing in the older one.

**Proof.** On `trial/next` d3f6d25, in Chromium and WebKit, with the "later version" that the tests build already (`e2e/later.ts`, one table more). A person says one sentence in it, and then the site goes back to today's version:

> A newer Vidura wrote these records. Load the page again to get it here too. [Load the page again]

The button brings the same page, as often as it is pressed. There is no newer version to get. When the later version was published again, everything was there: nothing is lost, but nobody gets in meanwhile.

The app is right to refuse. The page for bad days is what sends us there. It has the same warning for the server's tables (step 3) and not for the device's. It is so for the phone app as well (step 4): "Revert the change, and the next build is the old code with a higher number" is old code that refuses the records. That one I read and did not try.

**What it costs to leave.** It is used on the worst evening, in a hurry, by one person, and it turns a fault for some into a locked door for all.

**The smallest change.**
1. One line in step 1: *Has this version raised one of these numbers? Then do not go back. Take out the bad part, leave the number and its step, and publish that.* The numbers:
   - `STEPS` in `packages/engine/src/saved.ts` (tried)
   - `FORMAT` in `packages/sync/src/format.ts`, `FORMAT` in `packages/core/src/schema.ts`, and `v` of a ring change in `packages/crypto/src/rules.ts` (read, not tried)
2. `npm run check` or the Deploy workflow compares the four with the version that is online, and says in the run: "From this one there is no way back." It stops nothing.
3. A habit that costs little: a step for the tables goes out alone, one release before the code that needs it. Then going back by one is always possible.

**Good on that page:** it exists before it is needed, it says what has not been tried, and "a mended version is better than going back" is the right rule for everything else.

**Touches.** One page, one small tool.
