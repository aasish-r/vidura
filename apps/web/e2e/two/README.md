# Records of the version that is online, opened by the next one

Played by hand before a version goes online. It runs in no workflow. Two whole apps, the old one and ours, over one server that is moved from the old version to the new one on the same disk, as a deployment does it. Google and the AI are invented.

1. Check out the version that is online ("Online now" in [going-online.md](../../../../docs/going-online.md)) in a second folder, `npm ci --ignore-scripts` and `npm run build -w @vidura/web` there. The name of its `dist/assets/index-*.js` has to be the one that the live page names. Build this folder too.
2. In `apps/web`: `OLD=<that folder> WORLD=5070 npx playwright test -c e2e/two/two.config.ts --trace off`. With `-g` and another `WORLD` for each, the walks can run side by side.

| Walk | What |
| --- | --- |
| Everything after the change | Tasks, days, hours, notes, medicines, money, what is sealed and a group: on the first device, updated; on a second one that is still old; on a third that comes in by Google alone |
| Without a connection | What was said in the old version and never sent |
| A phone that is signed in, a browser with records and no account | Both end with the same list |
| An account from before Google | Its records, both its devices, its old lock, shutting out a lost device, a key on paper that is asked for, and a new device. The old version has to be one that still makes such accounts: the last one is the commit before decision 260 joined |
| The way back | What ours wrote, read by the old version, and then ours again |

Lines with GONE and CAME are what differs between two readings. **Read them: no test turns red for them.** What may not be lost is asked for by name, in `HOLDS`.

The phone app has its own: the workflow Android with `from` (the number of the run that built the app people have) and `only` "The app that people have" puts ours over it on the emulator.
