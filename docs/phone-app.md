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

1. **`main` is green.** Actions, **Android**, on `main`, with `release`. It plays all the tests, and walks the whole way once with a key that it throws away.
2. **The owner approves `signing`.** The app is signed, and held against the certificate. The run keeps it as `release`, with its number in the summary.
3. **Try that very file on the Pixel:** download `release` from the run, install it, sign in, look at your records. An app with the test key has to be taken off first, because Android lets no other key over it; its records come back with Google.
4. **Actions, Publish the app,** with the number of that run (the long one in its address). **The owner approves once more.** It looks at everything again, refuses a number that is not higher than all before, and keeps the file at GitHub. Its summary has a line for the next step. Still nobody is offered anything.
5. **Put that line into `apps/front/android.json`**, in the place of `"app"`, and join.
6. **Deploy** ([going-online.md](going-online.md)). The build fetches the file, compares it to the byte and looks at its signature. From then on `https://vidura.day/vidura.apk` is this app, the line stands on Android phones, and apps with a lower number say within a day that there is a newer one.

**Back:** `"app": null` and a Deploy take the line and the file away. Whoever has the app keeps it. A bad app is followed by a newer one, never by an older one.

## The test builds

They are signed with a key that is no secret, and are offered to nobody. Never put one at the address above.
