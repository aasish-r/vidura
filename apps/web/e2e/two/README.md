# Records of the version that is online, opened by the next one

Half done: a tool that was used by hand twice, on 27 December 2026. It runs in no workflow, and its last run was with dbc3ae43f and 6e023bd92.

It builds a small world with both versions. Each of three addresses serves the old page or the new one, and the server is the old or the new one, on the same store. Google is invented.

1. Check out the version that is online in a second folder, `npm ci --ignore-scripts` and `npx vite build` in its `apps/web`. The name of `dist/assets/index-*.js` has to be the one that the live site serves. Build this folder too.
2. In `apps/web`: `OLD=<that folder> WORLD=5070 npx playwright test -c e2e/two/two.config.ts --project chromium --trace off`

| Walk | What |
| --- | --- |
| A | Thirteen pages before and after, a second device that is still old, a third by Google alone |
| B | What was said without a connection |
| C | Shutting a device out, and "Forget everything" |
| D | A typed "Yes" that froze 3a583678. A guard against its return |
| E | Undo across the versions |
| F | One tablet marked on two devices while apart |

Lines with GONE and CAME are what differs between the two. **Read them: no test turns red for them.** A clock and what was added meanwhile are no loss.

`world.mjs` is a changed copy of `../world/world.mjs`. When that one gets something new (a store, a setting), it has to be brought over. The invites here open medicines.
