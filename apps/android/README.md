# The phone app

The web app's screens in a Capacitor shell, and the Kotlin for what a page cannot do. Kotlin moves facts and rings bells. It holds no rule about a person's life: the core decides what a fact means and what rings.

| File | What it does |
| --- | --- |
| `MainActivity` | The one screen. Back, and starting again when the web view was stopped |
| `Opening` | Why the app was opened: the tile, a reminder, a share, a link |
| `Locks`, `Secrets`, `Keys` | Keys in the phone's hardware, and the three secrets they lock ([decision 031](../../docs/decisions/031-keys-on-the-phone.md)) |
| `Envelope`, `Inbox` | Facts on their way in, each locked by itself, also on a locked phone |
| `Rings`, `Bell`, `Reminders` | The agenda: what rings, what was answered, the next alarm |
| `Notes` | What the bell did, in minutes and ids, for whoever asks why a reminder did not come ([decision 242](../../docs/decisions/242-it-explains-what-went-wrong.md)) |
| `Elsewhere`, `Look`, `Sealed` | What another device changed while the app is closed: asked for at each ring and about every quarter of an hour ([decision 262](../../docs/decisions/262-a-ring-looks-before-it-goes-on.md)) |
| `Woken` | Google's wake-up. Switched off: in `src/debug` it is Google's library for messages, and in the app that people install (`src/release`) nothing |
| `Near`, `Places` | A place that brings a ring forward ([decision 171](../../docs/decisions/171-a-place-only-brings-the-hour-forward.md)): which ring and when, and the circles that Android watches |
| `Pull`, `Focus`, `Card` | A focus the person started (issue 191): when to ask what pulled them away, the watcher that runs only then, and the question over the other app |
| `Sources`, `Follow` | Calendar, Health Connect and screen time; reading them with no screen |
| `Mail` | Bank mail: asks Google for the leave and fetches what the rules in `packages/money` name. It decides nothing, and the leave leaves this file only for Google |
| `MailLeave` | Whose leave is it? One of another project than the one for mail is neither used nor given back, or stopping mail would end the way in |
| `Way`, `Google`, `Drawer` | "Continue with Google" ([decision 247](../../docs/decisions/247-the-app-signs-in-through-the-browser-and-reads-mail.md)): the question to Google's page in the browser, the door for its one answer, and the hidden folder |
| `Speech` | Speech into words on the phone, or not at all |
| `Passkeys` | Android's Credential Manager, for a passkey from before Google. None is made any more |
| `Shell` | The first call, the tile, the settings pages, forgetting |

The page's half is [`packages/phone`](../../packages/phone/src/index.ts). To add something: the interface first, then `web.ts` (often an honest `cannot`), then `android.ts` and one small plugin here.

## Build

```sh
npm ci && npm run build -w @vidura/web && node apps/android/build.ts
cd apps/android && ./gradlew assembleDebug        # needs JDK 21 and the Android SDK
```

`build.ts` copies the web app in, writes the page's rules into it and bundles the readers. Capacitor's own command-line tool is not used.

CI (`.github/workflows/android.yml`) builds both APKs, runs the Kotlin tests, breaks one rule at a time to see them fail (`breaks.mjs`), and tries the app on an emulator with `emulator.sh`. `phone.sh` starts the emulator, in a step of its own: when that step is red, nothing of ours has run, and the job is started again. `oldest.sh` tries Android 12 with the web view it came with. [ON-DEVICE.md](ON-DEVICE.md) is for a real phone.

## Signing

The build never meets our signing key. Gradle signs with a stand-in, and [`sign.sh`](sign.sh) puts the right signature in its place, in a job of its own that installs no package:

- **For testing**, on every branch: a test key, made once and kept in the workflow's cache, so that an update installs over the last build (`apks`). What to do when it is gone: "The test key", below. The test key is not a secret. Its certificate must never be listed for the address that people use.
- **For people**, on `main` only, started by hand with `release`: the real key (`release`), and then the offer at vidura.day ([`offer.sh`](offer.sh)). Every step up to a friend's phone: [phone-app.md](../../docs/phone-app.md). It lies in the GitHub environment `signing` as `ANDROID_KEYSTORE` (the file, in base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS`. Before the key is put there, that environment has to be limited to the branch `main`, or any branch could ask for it. Without a key the job is red. After signing, [`final.sh`](final.sh) holds the app against the certificate that the site names and the one that Google knows ([`registered.json`](registered.json)), and what does not fit is not kept. [`way.sh`](way.sh) walks the whole way with a key that is made in the run and thrown away: start the workflow with `way`.

### The test key

Google knows the app by its name and its signature. Since [decision 247](../../docs/decisions/247-the-app-signs-in-through-the-browser-and-reads-mail.md) that is needed for bank mail and no longer for signing in; an app from before it still needs it for that. So every build looks whether the test key is the one in [`signed-by.txt`](signed-by.txt), and is red when it is another one or none. GitHub throws a cache away after a week without use, or when there is too much in it.

When it is gone:
1. Start the workflow Android on `main` by hand, with `new_key`. Its summary shows the new SHA-1.
2. Put that into `signed-by.txt`, and its SHA-256 too, there and in `TEST_CERTIFICATE` in `apps/front/build.ts`, so that the site goes on refusing it.
3. The owner changes the fingerprint of both Android clients at Google (`day.vidura.app` and `day.vidura.app.debug`).
4. The app has to be taken off a phone before the new one installs. The records come back with Google.
