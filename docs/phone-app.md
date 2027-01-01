# The phone app, from `main` to a friend's phone

Why it is so: [decision 239](decisions/239-one-place-to-get-the-phone-app.md). The key belongs to the owner alone. Nobody else sees it, makes one or asks for it.

## Once

| | Who | What |
| --- | --- | --- |
| 1 | Owner | GitHub, *Settings, Environments, signing*: **Deployment branches** only `main`, **Required reviewers** the owner. Without a reviewer the publishing stops by itself |
| 2 | Owner | In that environment: `ANDROID_KEYSTORE` (the key file, in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`vidura`) |
| 3 | Owner | A second copy of the key and its password, offline, in another place. Lost, it cannot be replaced |
| 4 | Done | The certificate stands in `apps/front/android.json` since 31 December 2026. It is the line SHA256 of `keytool -list -v -keystore <the key file> -alias vidura`; compare the two once |
| 5 | Lead | The way in through the browser is in `main` ([google.md](google.md)). Before that nobody could sign in with this app |

## Each version

1. **`main` is green.** Actions, **Android**, on `main`, with `release`. It builds the app and plays the Kotlin tests and lint, about six minutes, and then waits for the owner. **The simulated phones do not play in it** (the owner, 1 January 2027: "Yes, the phone app may be signed without the heavy phone tests. We run those by hand before a major release"). Before a major release start **Android** once more on the same commit, without `release` and with `way`: all phones, and the whole way with a key that it throws away.
2. **The owner approves `signing`.** The app is signed, and held against the certificate. The run keeps it as `release`, with its number in the summary.
3. **Try that very file on the Pixel:** download `release` from the run, install it, sign in, look at your records. Where a test app stands, first the way below.
4. **Actions, Publish the app,** with the number of that run (the long one in its address). **The owner approves once more.** It looks at everything again, refuses a number that is not higher than all before, and keeps the file at GitHub. Its summary has a line for the next step. Still nobody is offered anything.
5. **Put that line into `apps/front/android.json`**, in the place of `"app"`, and join.
6. **Deploy** ([going-online.md](going-online.md)). The build fetches the file, compares it to the byte and looks at its signature. From then on `https://vidura.day/vidura.apk` is this app, the line stands on Android phones, and apps with a lower number say within a day that there is a newer one.

**Back:** `"app": null` and a Deploy take the line and the file away. Whoever has the app keeps it. A bad app is followed by a newer one, never by an older one.

## The test builds

They are signed with a key that is no secret, and are offered to nobody. Never put one at the address above.

### A phone that has a test app

**Look first which one it is** (`adb shell pm list packages day.vidura`). Android shows both as Vidura, with the same picture, so over a cable the old one is taken off by its whole name: `adb uninstall day.vidura.app.debug`. By hand, *App info* shows at the bottom the number of each.

| | `day.vidura.app.debug`, the test edition (`app-debug.apk`) | `day.vidura.app` with the test key (`app-release.apk` from `apks`) |
| --- | --- | --- |
| The app for people | stands beside it | is refused while it is there: `INSTALL_FAILED_UPDATE_INCOMPATIBLE` |
| When the old one goes | last, when the new one has everything | before, so everything has to lie in the account first |

1. **Bring the old one up to date,** with the same kind of file from a run of today. Nothing is taken off, and no data are cleared.
2. **Signed in?** Whoever sees *Continue with Google* and "There are records on this device that are not in your account yet" taps it. The site names no test app, so it first asks for one setting: open links of `vidura.day` in the app.
3. **In the old app, You, Your devices** says "Last locked copy" with the hour of now, and no "Waiting to be copied". **The contents of files go up after that** and are not counted there: a file is up when "Kept encrypted, on all your devices" stands under it.
4. **The same account at `https://vidura.day` in a browser:** everything is there, and photos and papers open.
5. **Side by side:** the app for people is installed, *Continue with Google*, and everything is compared. Until the old one goes both ring, so its notifications are switched off first, in Android's settings, **and only once the new one is signed in and may ring.** Then it is taken off.
   **With the same name:** the old one is taken off now, and the app for people is installed. *Continue with Google*, and the records come.
6. What the phone allowed the old app, the new one asks for once more: notifications, the calendar, health, the time in apps.

Held by: `apps/android/device.ts` "From the old test build to the app with the final key", on an emulator, for both kinds: from the build of 28 December, with records that were never in an account and with words that were said without a connection. Google's answer comes to the app for people also where the old one was let open the links, and a reminder rings once. By hand: Android with `way`, `app` (the run whose app is new) and `from` (the run that built the old one).
