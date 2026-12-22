# R3: the phone app

Team R3, 22 December 2026. Brief: issue #4. Code: [`spikes/r3`](https://github.com/aasish-r/vidura/blob/2f27c3a7a55ce6d1ca12c8a75bc9f10f318ffd79/spikes/r3/README.md).

**[D]** the official page linked says so. **[M]** I measured it, on an Android 16 emulator in GitHub Actions. **[P]** the lead measured it on a Pixel 7 (Android 17, WebView 159) with this spike's script, one run for each app, [posted on the board](https://github.com/aasish-r/vidura/issues/1). **[2]** second-hand. **[I]** my inference.

## 1. Recommendation

1. Build the Android app with **Capacitor 9**: the web app's own screens, packed inside the app, in a Kotlin shell.
2. The phone uses **the web's database engine**: encrypted SQLite in WebAssembly, in a worker. No second database layer.
3. Kotlin does only what a web page cannot: keys, health, calendar, screen time, speech, alarms, mail in the background. It holds no product rules.
4. Kotlin and the shared TypeScript core meet at two places: an **inbox** (Kotlin puts facts in) and an **agenda** (the core says what to show and when). Background reading runs the same TypeScript, with no screen.
5. On the Pixel 7 both Capacitor and Expo are fast enough, and **Expo starts faster**. Speed did not decide this. One set of screens and one core did. Typing in the say bar on the phone is still to be tried by hand.

## 2. Options weighed

| | **Capacitor 9.2** (chosen) | Expo SDK 58 / React Native 0.88 | Kotlin Compose |
| --- | --- | --- | --- |
| Built twice | Nothing on screen. Kotlin plugins only | Screens can be shared, but the web runs through React Native's own parts instead of HTML, and Expo's web database ships [without full-text search](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/) **[D]** | Every screen, and the core or a bridge to it |
| The drawn screens (HTML and CSS) | Used directly | Rewritten in React Native styles | Rewritten |
| App size, arm64 **[M]** | **3.9 MB** | 27.8 MB | not built |
| Cold start to a real day, 50,000 records, Pixel 7 **[P]** | 481 to 562 ms | **249 to 307 ms**, once 532 | not built. Expected fastest **[I]** |
| Late frames, scrolling 1,500 rows, Pixel 7 **[P]** | 5 of 448 | 1 of 449 | not built |
| Clean CI build, two processor types **[M]** | 1 min 40 s | 6 min 36 s to 8 min 35 s | not built |
| Keyboard, back gesture | The say bar followed the keyboard with no gap on the emulator **[M]**. Not yet tried by hand | Better: real Android input and lists **[I]** | Best **[I]** |
| Native parts | Kotlin plugin each | Kotlin module each, with more ready-made | Direct |
| iPhone later | Same screens, Swift plugins | Same screens, Swift modules | Start again |

**What decided it.** The product is text rows, thin lines and one input bar, already drawn in HTML. The web app must exist anyway. With Capacitor the phone gets the same screens, the same 200% text and screen-reader work, and the same tests. Every hard native part is Kotlin in all three options, so Expo's ready-made modules save us little: we want our own code around keys and health.

**What nearly beat it.** Expo, and it came closer than I expected. It starts about a quarter of a second sooner and dropped fewer frames on the real phone. It would win if the timetable needed heavy dragging, if the say bar feels wrong by hand, or if there were no web app. Its price is every screen redrawn in React Native, and a web version built from those parts and not from HTML. Compose would win if we shipped Android only.

**What can go wrong with the choice.** WebView is updated by Google and not by us, it can be stopped when memory is short, and it uses more memory. Section 4 says how we would notice.

**Where the starting assumption changed.** The assumption had native SQLite on Android. I built both. They are equally fast once given the same cache, so the web engine wins on structure: one database layer, and R6's core sits beside its data instead of calling across a bridge.

### Measurements

Same 50,000 invented records and questions for each engine. Middle values, in milliseconds.

| | Encrypted SQLite, WASM | SQLCipher in Kotlin, over the bridge | Expo's SQLCipher |
| --- | --- | --- | --- |
| One day (56 rows), Pixel 7 **[P]** | **1.4** | 3.3 | 5.5 |
| Part-word search, Pixel 7 **[P]** | **3.6** | 29.7 | 36.4 |
| Fill 50,000 with search index, Pixel 7 **[P]** | 2.5 to 2.9 s for both; the post does not say which is which | | not posted |
| One day, emulator, 3 runs and 2 for Expo **[M]** | 1.1, 3.0, 2.4 | 1.8, 3.1, 2.3 | 2.1, 1.8 |
| Search, emulator **[M]** | 8, 10, 12 | 29, 42, 26 | 21, 11 |

**Why search differs: the cache, not the engine.** The lead asked. Both use the same query plan and find the same 2,666 rows. The WASM build keeps 16 MB of pages in memory by default, SQLCipher 2 MB, so SQLCipher unlocks the same pages again and again. With equal caches **[M]**:

| Search, emulator | As shipped | 2 MB | 32 MB |
| --- | --- | --- | --- |
| SQLCipher over the bridge | 38.9 | 29.2 | **3.0** |
| WASM | 5.7 | 10.7 | 4.3 |

**Do not quote 3.6 against 29.7 as one engine beating the other.** I expect Expo's figure has the same cause; not tested.

- **The emulator misled me on starting.** It showed Capacitor ahead (about 1.4 to 1.8 s, against 2.4 s for Expo). The phone says the opposite. Use the emulator to catch things getting worse, never to choose.
- **The lead's cold starts used the native engine.** On the emulator the two engines start equally fast: middle values of 1.8 s native and 1.4 s WASM in one run of seven, 1.3 and 1.4 s in the next. The WASM start on the phone is still to be measured; the current app does both.
- One bridge call takes 0.6 to 0.8 ms here. A careful outside report on a real phone gives [2 to 3 ms, and 15 to 35 ms while a splash screen is showing](https://forum.obsidian.md/t/121997) **[2]**.
- **Crash test, passed twice [M].** A change to all 50,000 rows, too big for the cache, was rolled back: 0 rows left changed. The app was then killed in the middle of another: 0 rows changed, 50,000 present, integrity ok.
- **No screen [M].** With the app stopped, Kotlin woke, ran shared JavaScript in 107 and 196 ms, and wrote to an encrypted database in 58 and 23 ms. The app showed the entry at its next start. On the Pixel 7 the first version, without the JavaScript step, took 90 ms **[P]**.
- **Text at 200% [M].** WebView follows the phone's text size by itself: the same words went from 113 to 225 px wide, and the row grew from 44 to 48 px. But the page also became taller than the screen, which I read as something too wide for it. Nothing may overflow sideways.
- **Keyboard [M].** The say bar's lower edge moved from 839 to 527 px, exactly the new visible height, at both text sizes. This was WebView 133; newer ones handle the keyboard differently.
- Memory on the Pixel 7: 198 MB for the app and 317 MB for the web view **[P]**. That run had just built 50,000 records twice, so it is a high mark and not normal use.

## 3. Details for builders

### 3.1 Versions

| Part | Version | Note |
| --- | --- | --- |
| `@capacitor/core`, `android`, `cli` | 9.2.0 | [Needs](https://capacitorjs.com/docs/updating/9-0) Node 24, Android build plugin 9.4.1, Gradle 9.8.2 **[D]**. Built with JDK 21 **[M]** |
| Target and compile SDK | 37 | Play requires [36 or higher](https://developer.android.com/google/play/requirements/target-sdk) for new apps **[D]** |
| Minimum Android | **31** (Android 12) | Capacitor allows 26. 31 gives on-device speech and one path for keys **[I]** |
| Minimum WebView | **144** (`android.minWebViewVersion`) | Correct edges on all WebViews from [M144, keyboard from M139](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets) **[D]** |
| SQLite3MultipleCiphers | **2.8.0 or later** | See 3.3 |
| `androidx.javascriptengine` | 1.1.1 | |
| Health Connect client | 1.1.0 | 1.2.0 is still alpha |
| `androidx.credentials` | 1.6.0 (R2) | |
| `androidx.work` | 2.12.0 | |

Use our own small plugins, not community ones, for keys, health, speech and calendar. Each is a page or two of Kotlin, and these are the parts that touch private data.

### 3.2 Shape

```
WebView:  screens  <->  worker: core (R6) + encrypted SQLite        same code as the web app
             |
        Phone interface (TypeScript; the web has its own version)
             |
Kotlin:   keys  speech  health  calendar  screen time  mail  alarms
             |  puts facts in the inbox                ^ reads the agenda
Background: JavaScriptEngine runs the core's readers. No WebView, no database.
```

- **Inbox:** `{id, at, source, kind, body}`. Kotlin only adds. The core empties it inside one transaction, and ignores an `id` it has seen.
- **Agenda:** the next 48 hours, written by the core after each change: `{at, exact, title, body, publicTitle, buttons[]}` and the widget's rows. Kotlin sets alarms from it and decides nothing.
- `JavaScriptEngine` [works inside a WorkManager task](https://developer.android.com/develop/ui/views/layout/webapps/jsengine) **[D]** **[M]**. Check `JavaScriptSandbox.isSupported()`; if false, wait until the app opens.
- Screens are packed in the app. No code is downloaded, so a bad web deploy cannot reach the phone.

### 3.3 Database

Start-up order in the worker, as tested:

```js
pool = await sqlite3.installOpfsSAHPoolVfs({ name: 'vault', initialCapacity: 6, preserveOnInitFailure: true, forceReinitIfPreviouslyFailed: true });
sqlite3.capi.sqlite3mc_vfs_create('vault', 1);
db = new sqlite3.oo1.DB({ filename: '/vault.db', flags: 'c', vfs: 'multipleciphers-vault' });
db.exec("PRAGMA cipher='chacha20'"); db.exec(`PRAGMA key='raw:hex:${key}'`);
db.exec('PRAGMA journal_mode=TRUNCATE; PRAGMA synchronous=NORMAL');
```

This also answers R6: we ship our own SQLite with FTS5 on every platform, so Android's version does not matter.

- **Never use a version before 2.8.0, and keep the default page size (8192).** In [2.6.1](https://github.com/utelle/SQLite3MultipleCiphers/issues/302) a rolled-back or interrupted change stayed half applied, and the integrity check still said ok. A related fault is [here](https://github.com/utelle/SQLite3MultipleCiphers/issues/293). Both are closed. Put the crash test in CI and run it on every upgrade.
- This pool needs no special page headers, so it works in Capacitor as it is **[M]**.
- FTS5 with the trigram tokenizer is included and finds "kharch" in "kharcha" **[M]**.
- The file on disk does not begin with SQLite's plain header **[M]**.
- The database is a copy. The vault on the server can rebuild it. Changes not yet sent are the only thing at risk, so send early.
- **Fallback:** the native engine works and is in the spike. Keep the core's database interface to `all`, `run` and `transaction(list)`, so a swap touches one file. If we ever swap, set `PRAGMA cache_size=-16000`.

### 3.4 Keys, fingerprint, passkeys

R2 owns the design. What the phone adds:

| Key | Settings | Use |
| --- | --- | --- |
| Open | AES-256-GCM, `setUnlockedDeviceRequired(true)`, StrongBox if present | Unwraps the database key and vault seed at start |
| Seal | As above, plus `setUserAuthenticationRequired(true)`, strong biometric, every use | Sealed things |
| Inbox | A key pair whose private half needs an unlocked phone | Kotlin adds to the inbox while locked |

- **Inbox while locked.** Android says [public key operations are not restricted](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder) by the unlocked rule **[D]**. So encrypt each fact with a fresh AES key, and wrap that with the inbox public key. This is a simpler choice than R2's vault inbox key for facts that wait on the same phone, and needs no extra library. Use R2's for anything sent to the vault.
- **The agenda** must be readable while locked, or a reminder could not show. Lock it with a key that has no unlocked rule, and put only the words of the reminder in it. Say so plainly.
- The spike used a Keystore-wrapped random key with no unlocked rule. The three keys above are not built.
- The database key does enter the page's memory: the WASM engine needs its bytes. So do the records. A page that runs hostile code can read both. Defence: packed screens, no third-party scripts, a strict content policy.
- **Passkeys:** call Credential Manager from Kotlin with PRF in the request. WebView has none (R2). `assetlinks.json` must answer [200, as JSON, with no redirect](https://developer.android.com/identity/credential-manager/prerequisites) **[D]**.
- Fingerprint to open the app: offer it, off by default. Android's own lock already protects the phone **[I]**.
- `allowBackup="false"`.

### 3.5 Health Connect

Permissions, all under `android.permission.health.`: `READ_SLEEP`, `READ_STEPS`, `READ_WEIGHT`, `READ_MENSTRUATION`, `READ_EXERCISE`, `READ_HEALTH_DATA_HISTORY`, `READ_HEALTH_DATA_IN_BACKGROUND`. Ask for each kind when she first speaks of it, not in one list.

- **History:** without the history permission, only [30 days before the first grant](https://developer.android.com/health-and-fitness/health-connect/read-data) can be read. Deleting the app resets that date **[D]**. Ask for history together with the first kind.
- **Steps:** use `aggregate()`, or two apps' steps are counted twice **[D]**. The phone itself starts counting only when some app is granted `READ_STEPS`, so there may be no past **[D]**.
- **No value means unknown.** `aggregate` returns null. Pass null on. Never write 0.
- **Changes:** one token for each kind, since one lost permission breaks a shared token. [Tokens last 30 days](https://developer.android.com/reference/kotlin/androidx/health/connect/client/HealthConnectClient); after that read the last 30 days again **[D]**.
- Page with `pageToken` until it is null **or empty** **[D]**. Limits exist but [no numbers are published](https://developer.android.com/health-and-fitness/guides/health-connect/plan/rate-limiting), so back off on errors.
- The manifest needs a privacy page for `VIEW_PERMISSION_USAGE` with the `HEALTH_PERMISSIONS` category.

### 3.6 Calendar, screen time, sharing, files

| Need | API | Permission and limits |
| --- | --- | --- |
| Calendar | `CalendarContract.Instances`, 30 days back and 90 ahead (R5). Re-read on change with WorkManager's `addContentUriTrigger` | `READ_CALENDAR`. Event text is a stranger's text: data, never instructions |
| Screen time | `UsageStatsManager.queryEvents(UsageEventsQuery)` | `PACKAGE_USAGE_STATS`, granted on a Settings page. Android keeps events [for a few days](https://developer.android.com/reference/android/app/usage/UsageStatsManager) **[D]**, so read daily. Older days are "no data" |
| Share in | `ACTION_SEND` for text, PDF, images | None. Copy the file at once; the grant is short |
| Files, photos | `<input type="file">`; Capacitor opens the system picker | None |
| Mail | `AuthorizationClient` in Kotlin (R5) | A daily background run. Silent renewal is unmeasured |

### 3.7 Notifications, alarms, background

- `POST_NOTIFICATIONS`: ask when the first thing needs to buzz, not at first start.
- Buttons go to a Kotlin receiver that writes the answer to the inbox and closes the notification. A button may carry the two futures' names. Typed replies work too ([direct reply](https://developer.android.com/develop/ui/views/notifications/build-notification)).
- On a locked screen show `publicTitle` ("One thing needs an answer").
- **"Taken" from a locked screen (R7): probably.** The inbox can be written while locked (3.4), and the app files it at the next unlock with the time she tapped. But if we do not demand an unlock for a button, [Android still decides whether to ask for one](https://developer.android.com/reference/android/app/Notification.Action.Builder) **[D]**. Try it on the Pixel 7. Demand an unlock (`setAuthenticationRequired(true)`) for every button except "Taken". Not built.
- **Alarms.** An inexact alarm may be [10 minutes late or more](https://developer.android.com/develop/background-work/services/alarms) **[D]**. That suits most reminders; medicines need exact ones.
  - `SCHEDULE_EXACT_ALARM` is off on a new install and granted in Settings **[D]**.
  - `USE_EXACT_ALARM` needs no grant, but [Play allows it only for alarm and calendar apps](https://support.google.com/googleplay/android-developer/answer/9888170) **[D]**. Use it in the friends' build. For Play, ask Google, and be ready to use the first.
  - Alarms vanish on restart. Set them again on `BOOT_COMPLETED`.
- **Background time** depends on use. An app opened rarely gets [10 minutes a day and no network](https://developer.android.com/topic/performance/power/power-details) **[D]**. So a promise like "your bill is due" must rest on an alarm already set, not on a job that may not run.
- Push is R1's: an empty message meaning "look". Kotlin fetches, sets alarms, and shows nothing it cannot read.
- Do not ask to be excused from battery limits.

### 3.8 "Say it" from anywhere

- **Quick-settings tile**, offered once with `requestAddTileService()` (Android 13) after she has spoken to Vidura a few times.
- The tile opens the app with the microphone **already listening in Kotlin**, while the page loads behind it. Words are caught from the first second, and there is still one say bar.
- On a locked phone, ask for unlock first (`unlockAndRun`).
- **Widget:** the next three rows and a microphone button, from the agenda. Use plain RemoteViews. Glance 1.2.0 works, but brings the Compose runtime into a 4 MB app. Android 17 [throws an error if a widget's pictures are too large](https://developer.android.com/about/versions/17/behavior-changes-17) **[D]**. Second step, after the tile.
- Becoming the phone's default assistant would replace the one she has. Not in the first release.

### 3.9 Speech

| Option | English mixed with Hindi | Size | Audio leaves the phone |
| --- | --- | --- | --- |
| **Android's on-device recogniser** (first choice) | Can [switch languages](https://developer.android.com/reference/android/speech/RecognizerIntent) (Android 14) **[D]** | Language packs, held by the system | No |
| Android's usual recogniser | Same switches | 0 | It may |
| ML Kit speech, basic | One language at a time; Hindi in beta. [Same functions as Android's own](https://developers.google.com/ml-kit/genai/speech-recognition/android) **[D]** | Held by the system | No |
| ML Kit speech, advanced | Hindi in beta | Held by the system | No. **Not on a Pixel 7**: Pixel 10 and later **[D]** |
| A model we ship | [lipi-hn](https://huggingface.co/hitl-systems/lipi-hn), 14.4 MB, writes Latin letters. 29% of words wrong on its author's own test **[2]** | 14 MB up | No |

```kotlin
SpeechRecognizer.createOnDeviceSpeechRecognizer(ctx)   // needs isOnDeviceRecognitionAvailable(), or it throws
EXTRA_LANGUAGE = "hi-IN" or "en-IN"
EXTRA_ENABLE_LANGUAGE_SWITCH = LANGUAGE_SWITCH_HIGH_PRECISION
EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES = ["en-IN", "hi-IN"]
EXTRA_BIASING_STRINGS = her people, goals and projects
```

- One builder tested this with a real Hindi speaker: "dizzy" came back as "डीसी" in balanced mode and right in high precision, [at some cost in speed](https://hackernoon.com/testing-androids-on-device-speech-recognition-with-hindi-english-code-switching) **[2]**. That is one person.
- **Hindi words arrive in Devanagari.** Her typed words are in Latin letters, so search and masking would miss them. Android's `Transliterator` can convert, but spellings will differ from hers. R6's search folds the two together. R4's masking still has to.
- Names help accuracy, but only give `EXTRA_BIASING_STRINGS` to the on-device recogniser.
- The next Android marks `createOnDeviceSpeechRecognizer` deprecated in favour of `EXTRA_PREFER_OFFLINE` **[D]**. We need a guarantee, not a preference. Watch this.
- If there is no on-device pack: offer the download (`triggerModelDownload`). Do not fall back silently to the version that may send audio. The keyboard's own microphone always works.
- Show the words before acting, and keep them editable. A wrong word that looks right is the real danger.

### 3.10 Bank SMS and notifications: no

| | Allowed? | Problem |
| --- | --- | --- |
| Read SMS | Play lists ["SMS-based money management"](https://support.google.com/googleplay/android-developer/answer/10208820) as an exception, by declaration **[D]** | Private messages and codes sit beside bank messages. Android 17 holds back codes [for three hours](https://developer.android.com/about/versions/17/behavior-changes-17) **[D]** |
| Read notifications | I found no Play rule that names it, for or against | Sees every app's messages, including other people's. No history. Codes are [hidden since Android 15](https://developer.android.com/about/versions/15/behavior-changes-all) **[D]** |

A side-loaded app must also be allowed through ["restricted settings"](https://support.google.com/android/answer/12623953). Teaching friends to pass that warning is a bad first lesson. R5 shows that mail and statements cover the need.

### 3.11 PDF statements

- **Agree with R5: pdf.js in the shared web layer**, so there is one reader for both.
- Sealed facts reach the page on this path. A tighter version for later: Kotlin opens the file with [`PdfRendererPreV`](https://developer.android.com/reference/android/graphics/pdf/PdfRendererPreV), saves an unlocked copy with `write(file, removePasswordProtection = true)` **[D]**, hands that to pdf.js and deletes it. The password then never enters the page. Not built; the unlocked copy must stay in memory or be wiped.
- Android's own text reader is not enough for tables: by default [its text comes with no positions](https://developer.android.com/reference/android/graphics/pdf/content/PdfPageTextContent) **[D]**.

### 3.12 How it feels: rules for the screens

- **One first call.** At start, ask Kotlin once for everything (key, why it was opened, inbox count). Never call it in a chain.
- **Do not hold a splash screen** until the data is ready. Draw the page frame at once.
- Start WebView early with `WebViewCompat.startUpWebView`. Start the database worker from the first script in the page.
- Up to about 1,500 rows, use plain rows with `content-visibility: auto`. No list library.
- Move things only with `transform` and `opacity`. Nothing on the scroll event.
- **Say bar:** place it with `visualViewport`, since the keyboard shrinks that and not the page **[D]**. This is the likeliest place to feel wrong. Try it first.
- Back: Capacitor's `App` plugin. Its edge-gesture handler is new and untested by us.
- Pack Inter and Newsreader in the app.
- The Pixel 7 is a [90 Hz](https://www.gsmarena.com/google_pixel_7-11903.php) phone, not 120 **[2]**. WebView kept up: the middle frame took 11.1 ms, and 99 in 100 took 16.7 ms or less **[P]**. I found nothing official about 120 Hz screens.

### 3.13 Build, signing, tests, faults

**On the Pixel 7, second run (lead).** The app now also times the WASM start, the crash test, 200% text and the keyboard. Download `apk-capacitor` from [this run](https://github.com/aasish-r/vidura/actions/runs/50904875066), then:

```sh
spikes/r3/measure.sh apk-capacitor/capacitor-arm64-v8a.apk day.vidura.spike.cap .MainActivity capacitor
```

It removes and reinstalls the spike app only. It changes the phone's text size for a few seconds and puts it back.

| Check on the Pixel 7 | Keep the choice if | So far |
| --- | --- | --- |
| Cold start to a real day | Middle value under 1 s | Native engine 481 to 562 ms. WASM not yet |
| Scrolling | 99 in 100 frames under 17 ms | 16.7 ms |
| One day, search | Under 10 ms, under 50 ms | 1.4 ms, 3.6 ms |
| Crash test | 0 rows left changed | Emulator only |
| Say bar and keyboard, by hand | No jump, no gap | Not yet |

These limits are my proposal. If the keyboard or scrolling fails by hand and a week of work does not fix it, go to Expo. The core, the readers and the Kotlin code carry over; the screens do not.

- **CI:** `assembleRelease` on every push to the app; about two minutes. Emulator tests need the KVM step in the spike's workflow.
- **Signing:** one key for life, kept offline by the owner with a second copy, and given to Actions as a secret in a protected environment. Pull requests from strangers never see it. A lost key means [the package cannot be registered](https://developer.android.com/developer-verification/guides/faq) **[D]** and nobody can update. Play accepts [our own existing key](https://support.google.com/googleplay/android-developer/answer/9842756) later **[D]**.
- **Package name** is permanent. Choose it when the domain is registered. Friends' and store builds should share one name and key, so nobody reinstalls and loses health history.
- **Tests:** core and screens in Node and Playwright. Kotlin with Health Connect's `FakeHealthConnectClient`. Whole-app flows with Maestro 2.14, adding [`androidWebViewHierarchy: devtools`](https://docs.maestro.dev/troubleshooting/known-issues) if it cannot see page elements. That needs web debugging on, so in the test build only.
- **Faults:** no third-party crash service. Keep on the phone: app version, Android version, phone model, error type and code positions, plus `ApplicationExitInfo` for silent deaths. **Never the error's message**, which may hold her words. Send only when she taps "Send this", after seeing it.
- Capacitor prints page messages to the system log in debug builds. Keep `loggingBehavior` off in release. The spike turns it on.

### 3.14 Giving it to friends, and the Play Store

- **Now:** `adb` installs [need no registration](https://developer.android.com/developer-verification/guides/faq) **[D]**.
- **Friends:** enforcement began on 30 September 2026 in Brazil, Indonesia, Singapore and Thailand, for some stores. It goes [worldwide in 2027](https://developer.android.com/developer-verification) **[D]**. A free [limited account](https://developer.android.com/developer-verification/guides/limited-distribution) covers **50 devices** with no government ID **[D]**. It fits 5 to 10 friends.
- **Play:** Google says you [must choose an organisation account for health apps](https://support.google.com/googleplay/android-developer/answer/13634885), and that needs a D-U-N-S number, meaning a registered organisation **[D]**. The page names "medical apps" as examples; whether Vidura counts is for Google to say. We read sleep and cycle data and would tick "Period Tracking" on the health form, so I would plan on it. A number can take 28 days.
- A personal account would also need [12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) **[D]**.
- Forms: Health apps (each data type, with its reason), Financial features, Data safety, exact alarm if used, privacy policy.

## 4. Risks, and how we would notice

| Risk | Sign | Answer |
| --- | --- | --- |
| It feels like a web page | Testers say "slow" or "sticky"; the by-hand check | Fix with the rules in 3.12, then Expo |
| The start grows as the product grows | `measure.sh` in CI; the phone passes 1 s | Less script at start, one first call |
| The encrypted WASM database is young | The crash test in CI fails; a count differs from the vault | Rebuild from the vault. Switch to the native engine |
| WebView is updated by Google, not by us | A fault that begins with no release of ours; fault notes carry the WebView version | Run CI on the newest WebView each week |
| WebView is stopped when memory is short | `onRenderProcessGone`; blank page | Handle it: rebuild the page. Unhandled, the app dies |
| Background work does not run | "Last looked" time is old | Show it in her words. Alarms already set still fire |
| Speech hears a wrong but likely word | Edits soon after speaking | Editable words, her names as hints |
| Rules creep into Kotlin | A Kotlin file that knows what a goal is | Review rule: Kotlin moves facts, the core decides |

## 5. Not verified

- **On a real phone:** typing by hand, the WASM start, the crash test, heat, battery, memory in normal use. The Pixel 7 figures are one run each, on one phone.
- A cheaper phone than the Pixel 7. Many people will have one.
- The emulator ran WebView 133, older than the minimum I propose (144).
- The crash test stops the app. It does not cut the power.
- Kotlin Compose was not built. Its column is judgement.
- CI machines vary by up to two times between runs. Neither app was tuned.
- Whether a notification button works on a locked Pixel 7 without an unlock.
- On-device Hindi on a Pixel 7: whether the pack exists, how good it is, how long it takes.
- Whether `adb` installs avoid "restricted settings".
- The product's own screens at 200% text, and any screen reader.
- The three Keystore keys, passkeys, Health Connect, calendar, mail, tile and widget are designed from documents, not built.
- R4 asked for the masker, and R5 for pdf.js and 79 password tries, to be timed on the Pixel 7. Not done: I have no phone. They run in the page, so they can join the spike's page once their code is merged.

## 6. Needs from other teams

- **Lead:** the second run in 3.13, and five minutes of typing and scrolling by hand, before screens are built in bulk.
- **R1:** use SQLite3MultipleCiphers 2.8.0 or later in the browser too, so there is one engine. Serve `assetlinks.json` as in 3.4. The push message is empty.
- **R2:** agree the local inbox key in 3.4, and that the agenda is readable on a locked phone.
- **R4:** the masker must handle Devanagari. The reader must run in `JavaScriptEngine`, which has no page and no network.
- **R5:** mail readers as plain functions: text in, facts out.
- **R6:** the core runs in a worker, fills the agenda after each change, and takes the inbox in one transaction. Its folded search (`खर्चा` with `kharcha`) already answers the Devanagari problem in 3.9.
- **R7:** words for "last looked", for a missing speech pack, and for each permission at the moment it is asked.
- **Owner:** keep the signing key safe; open the free limited account; decide on an organisation before any Play release.
