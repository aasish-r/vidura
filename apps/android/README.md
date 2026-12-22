# The phone app

The web app's screens in a Capacitor shell, and the Kotlin for what a page cannot do. Kotlin moves facts and rings bells. It holds no rule about a person's life: the core decides what a fact means and what rings.

| File | What it does |
| --- | --- |
| `MainActivity` | The one screen. Back, and starting again when the web view was stopped |
| `Opening` | Why the app was opened: the tile, a reminder, a share, a link |
| `Locks`, `Secrets`, `Keys` | Keys in the phone's hardware, and the three secrets they lock ([decision 031](../../docs/decisions/031-keys-on-the-phone.md)) |
| `Envelope`, `Inbox` | Facts on their way in, each locked by itself, also on a locked phone |
| `Rings`, `Bell`, `Reminders` | The agenda: what rings, what was answered, the next alarm |
| `Sources`, `Follow` | Calendar, Health Connect and screen time; reading them with no screen |
| `Speech` | Speech into words on the phone, or not at all |
| `Passkeys` | Android's Credential Manager, with the values that open the vault |
| `Shell` | The first call, the tile, the settings pages, forgetting |

The page's half is [`packages/phone`](../../packages/phone/src/index.ts). To add something: the interface first, then `web.ts` (often an honest `cannot`), then `android.ts` and one small plugin here.

## Build

```sh
npm ci && npm run build -w @vidura/web && node apps/android/build.ts
cd apps/android && ./gradlew assembleDebug        # needs JDK 21 and the Android SDK
```

`build.ts` copies the web app in, writes the page's rules into it and bundles the readers. Capacitor's own command-line tool is not used.

CI (`.github/workflows/android.yml`) builds both APKs, runs the Kotlin tests, breaks one rule at a time to see them fail (`breaks.mjs`), and tries the app on an emulator with `emulator.sh`. `oldest.sh` tries Android 12 with the web view it came with. [ON-DEVICE.md](ON-DEVICE.md) is for a real phone.

## Signing

With the secrets `ANDROID_KEYSTORE` (the file, in base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` the workflow signs with the real key. Without them it makes a test key once and keeps it in the workflow's cache, so that an update installs over the last build. GitHub throws a cache away after a week without use; the run then warns that a new key was made. The test key is not a secret. Its certificate must never be listed for the address that people use.
