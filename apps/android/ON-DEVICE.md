# Trying the app on a real phone

About 25 minutes, with a Pixel 7. An emulator in CI already checks everything it can. This is for what it cannot: a real fingerprint, a real voice, real sleep data, and how it feels in the hand.

Each check prints one line, `pass` or `fail`, with the reason or the figure. Copy the lines to the board.

## On a phone that somebody uses

**Do not run `device.ts` there, or any other script of this folder.** `device.ts phone` empties `day.vidura.app.debug` first and last, and whoever keeps records in it has lost them. It asks before.

Six of the Kotlin tests only look, and may run there. They look at how the app stands to the rest of the phone: which doors are open to other apps, what it asks for, that nothing goes into a backup, and how the page, the web view and the keyboard are set. The phone has to be unlocked, because three of them open the app for a moment. The app is closed first, as by swiping it away; half a sentence in the bar is kept.

```sh
adb install -r --user 0 out/app-debug-androidTest.apk
adb shell am instrument -w --user 0 -e class day.vidura.app.PhoneSafeTest day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner
adb uninstall --user 0 day.vidura.app.debug.test
```

`OK (6 tests)` is a pass. Take the test app from the same run as the app on the phone. If Android refuses it because of its signature, stop there: never uninstall the app itself, its records go with it. Afterwards open Vidura once, so that it hands its rings to the phone again.

All other Kotlin tests refuse to run on a phone. They empty the inbox and the plan of what rings, delete a key, write into the calendar and Health Connect, take leave for themselves, clear the clipboard, type, or take pictures of the list of recent apps.

## Before you start

1. **Which app.** Use the debug build. It is called `day.vidura.app.debug`, so it sits beside the real app and never touches its records. At the end the script empties it.
2. **Get it.** Find the newest green run of "Android" on `build/android`, then:

   ```sh
   gh run list --workflow android.yml --branch build/android --status success --limit 1
   gh run download <number> --name apks --dir out
   ```
3. **The phone.** USB debugging on, a screen lock set, one fingerprint added, battery above half. Only one phone connected.
4. **Install it.**

   ```sh
   adb install -r --user 0 out/app-debug.apk
   ```
   If Android says that the signatures do not match, an app signed with another key is there: `adb uninstall day.vidura.app.debug`. That removes everything in it, so only where nobody keeps records in it.

## Run it

```sh
npm install
node apps/android/device.ts phone | tee phone.txt
```

Lines that begin with `>>` ask you to do something. The script restarts the phone once. It does not write to your calendar or to Health Connect. Of your own data it prints only how many entries it could read, never what is in them.

It changes two things for a moment and puts them back: it tells Android that the charger is off, and puts the phone in its deep sleep. If you stop the script halfway, run `adb shell dumpsys battery reset && adb shell dumpsys deviceidle unforce`.

## What is checked

| Check | What you do | Pass means |
| --- | --- | --- |
| The app starts, five cold starts, memory | Nothing | The middle start under 1 second; under 700 MB |
| Runs from the phone, reaches only Vidura | Nothing | Another address is refused |
| Words are there after the app was stopped | Nothing | The encrypted records opened with the key from the phone's hardware |
| Back; the web view stopped by force | Nothing | The page is where it was, and the app goes on |
| Text shared from another app | Nothing | It waits in the say bar and was not sent |
| A PDF and a bank statement shared from another app | Nothing. Both are made up, and are taken off the phone again | The PDF arrives whole. The statement is read, and its balance is in the test app's records. A damaged one waits in the bell until it is answered |
| Keys | Nothing | The seed survives a stop, and the key of the records is the same |
| Sealed seed | Two fingerprints | It opens after a finger, each time |
| A medicine, screen off and phone asleep | Nothing | It rings within 5 seconds of its time, and the lock screen does not name it |
| "Taken" on the locked phone | Press it. Do not unlock | The ring goes, the phone stays locked, the second ring never comes, and the tap is in the inbox |
| A reminder opens the app | Press it | The app opens |
| Restart | Do not unlock until asked. Press "Taken" | It rings before the first unlock |
| Calendar, Health Connect, screen time | Allow each | What you allowed can be read, and what you did not is not |
| Languages it hears | Nothing | The phone lists them: English of India and nine others, each "here", "can be fetched" or "no". What you chose is kept after a stop |
| Speech | Flight mode, then one sentence | It hears English and Hindi with no connection |
| Speech, Telugu with English | Flight mode, then one sentence, if the phone knows Telugu | Both languages are in what it heard |
| Passkey | Make one, use it twice | The same two values both times |
| The tile | Press "Say it" on the locked phone, unlock, speak | The app opens already listening |
| In the hand | Keyboard, scrolling, largest text, dark theme | You say so |
| Forget everything | Nothing | New keys, no alarms, no seed |

## Known before you begin

- **The passkey check fails until Vidura's address names this build.** Android asks `/.well-known/assetlinks.json` on the address whether the app may use its passkeys. The summary of the run's job "sign" shows the certificate under `app-debug.apk`. The file is made from `apps/front/android.json`, and the front has to be deployed after that. While the test key is in use, do this only on a test address, never on the one people use: anybody can build an app with the test key.
- **Screen time may be greyed out** in the settings for an app that did not come from a store: App info, three dots, "Allow restricted settings". Installing with `adb` may avoid it. Please note which it was.
- **Health Connect shows five more rights in the debug build**, to write. They are for the tests on the emulator. The release build does not have them, and this script does not ask for them.

## By hand, over a day

These need time, not a script. Write `pass` or `fail` beside each.

- [ ] Two medicines, one in the morning and one in the evening, with the phone lying unused. Both ring to the minute.
- [ ] The battery page in the settings after a day: Vidura under 2%.
- [ ] How a reminder sounds, which no simulated phone can tell: soft at first, heard from the next room after half a minute, heard with the phone on silent, and quiet at the press of its button.
- [ ] A new version installed over the old one with `adb install -r --user 0`: the records are there and the evening's medicine still rings.
- [ ] The release build: `apps/android/release.sh out/app-release.apk /tmp` prints its own `pass` and `fail` lines. Then look at the icon and the first picture, in light and in dark.
