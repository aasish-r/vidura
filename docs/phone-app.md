# The phone app, from `main` to a friend's phone

Why it is so: decisions [239](decisions/239-one-place-to-get-the-phone-app.md) and [281](decisions/281-one-release-of-the-phone-app.md). The key belongs to the owner alone. Nobody else sees it, makes one or asks for it.

## Once

| | Who | What |
| --- | --- | --- |
| 1 | Owner | GitHub, *Settings, Environments, signing*: **Deployment branches** only `main`, **Required reviewers** the owner. The same for *production*. Without a reviewer the run stops by itself |
| 2 | Owner | In that environment: `ANDROID_KEYSTORE` (the key file, in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`vidura`) |
| 3 | Owner | A second copy of the key and its password, offline, in another place. Lost, it cannot be replaced |
| 4 | Done | The certificate stands in `apps/front/android.json` since 31 December 2026. It is the line SHA256 of `keytool -list -v -keystore <the key file> -alias vidura`; compare the two once |
| 5 | Lead | The way in through the browser is in `main` ([google.md](google.md)). Before that nobody could sign in with this app |

## Each version: one run, two clicks

The website first, if it has a new version too: **Deploy**, `go` ([going-online.md](going-online.md)). Then the app.

| | Who | Does | Sees |
| --- | --- | --- | --- |
| 1 | Lead | `gh workflow run android.yml --ref main -f release=true`, or Actions, **Android**, *Run workflow*, tick `release` | A run with the name "The phone app 0.1.N". About six minutes: build, tests, lint, a green check of this commit |
| 2 | **Owner, first click** | In that run: *Review deployments*, `signing`, *Approve* | "Sign the app". It is signed and held against the certificate and against what is registered at Google. **Nobody is offered it** |
| 3 | Owner | At the bottom of the run, download `release`, install it on the Pixel, sign in, look at your records. Where a test app stands, first the way below | The very file that friends would get |
| 4 | **Owner, second click** | The same button, `production`, *Approve*. Only when step 3 was good | "Offer it to people". Within two minutes the line stands at vidura.day, and apps with a lower number say within a day that there is a newer one |
| 5 | Nobody | "Written down": the file goes to GitHub's releases, and a small commit names it in `apps/front/android.json` on `main` | The run is green. Look at `https://vidura.day/phone-app.json`: it says N |

The website stays at its version: the run builds the one that is online once more, puts the app into it, and stops when anything else would change. **Stopping after step 2 or 3 is fine.** Without the second click nobody gets the app. The click waits for 30 days. After that, or to offer it later, the file can be taken up to 90 days after signing: the same command with `-f app=<the long number in the address of that run>`. Only the second click is asked for then.

**The simulated phones do not play in it** (the owner, 1 January 2027: "Yes, the phone app may be signed without the heavy phone tests. We run those by hand before a major release"). Before a major release start **Android** once more on the same commit, without `release` and with `way`: all phones, the way with a key that it throws away, and a look whether both environments ask somebody.

### When it is red

| It says | Do |
| --- | --- |
| Nobody has said yes | The environment has no *Required reviewers*. The owner sets them, then *Re-run failed jobs* |
| The website is at … now | A Deploy came in between. Open the job "What people will get" and start it again (the round arrow beside its name). The owner is asked once more |
| Its number is … and there was one before | A newer app was offered. Sign a new one |
| "Offer it to people" is red | *Re-run failed jobs*, and the owner is asked once more. If the page is online and wrong: "Back" |
| "Written down" is red | *Re-run failed jobs*. Nobody is asked. **Until it is green every Deploy stops,** because it would take the app away. Started again later, when something newer is online, it stops and writes nothing |
| Another run is putting something online | Wait for that one, then *Re-run failed jobs*. A Deploy says the same while an app is being offered. A run that only waits for a click is in nobody's way |
| Deploy: the phone app … is offered, and this version would offer … | "Written down" is not green yet, or the Deploy was started before it. Make it green, then Deploy the newest `main` |
| Deploy: main names the phone app … by now | An app was offered or taken away while the Deploy waited for its click. Start it again |
| More than the app would change | The website was taken back to an older version, or a Deploy stopped half-way. **Deploy** the newest `main` first. It carries the app that `main` names |

## Back

`gh workflow run android.yml --ref main -f release=true -f app=none`, and the owner's click on `production`. About three minutes.

1. At once and without a click `main` names no app any more, and the file at GitHub is marked as taken back. From then on no Deploy brings it back.
2. After the click the line and the file are gone from vidura.day. The website stays.

When the website itself has to go too, or this run stops: a **Deploy** of `main` after step 1 takes the app away as well (only not when "Written down" was never green for that app; then finish this run). An app that was taken back is never offered again; the next one gets a new number.

**When a bad app is out:** take it away first. Whoever has it keeps it, and Android takes no older one over it. So revert the change on `main` and make a new release: the old code with a higher number, and the phones that have the bad one hear of it within a day. What it may have shown or lost: [when-it-goes-wrong.md](when-it-goes-wrong.md).

## Google

**The app itself cannot be put into the developer account.** The [console](https://developer.android.com/developer-verification/guides/android-developer-console) and its [API](https://developer.android.com/developer-verification/reference/developer-console-api) hold names and keys; the one file they take is a proof that a key is yours. Google's pages ask for nothing to be done there for a new version with the same key. Each release compares its name and certificate with `apps/android/registered.json`, which says what the owner has registered. It does not ask Google: the API wants a sign-in of the owner that would have to lie here as a secret, and whether it serves an account for limited distribution is not said.

**A friend's phone has to be let in, once** ([Google's page](https://support.google.com/android-developer-console/answer/17131204)). At most 50 at a time:

1. The owner opens the console, *Devices*, writes a name for the phone, and sends the friend the link. It holds for seven days.
2. The friend opens it **on that phone**, confirms that they know and trust the owner, and sends back the code that it shows.
3. The owner enters the code, *Add device*.

Google's page says that a phone without this can neither install nor update. [The check is switched on country by country from January 2027](https://developer.android.com/blog/posts/android-developer-verification-2027), at last for every source, a website too. So do it before a friend needs the next version. The download page does not speak of it yet.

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
