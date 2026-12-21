# R3 spike: two phone shells, one benchmark

Throwaway code. It settles which shell and which database the phone uses. All records are invented. Results: [`docs/research/r3-phone.md`](../../docs/research/r3-phone.md).

| Path | What it is |
| --- | --- |
| `shared/bench.js` | 50,000 records and the questions asked of every engine |
| `capacitor/` | Capacitor 9. SQLCipher in Kotlin, and encrypted SQLite in WebAssembly |
| `expo/` | Expo SDK 58 with its own SQLCipher |
| `measure.sh` | Installs an app over `adb`, fills it, then times seven cold starts. For Capacitor also: large text, the keyboard, undo, a crash in mid-change, and work with no screen |

It runs in GitHub Actions on each push to `spikes/r3` (`.github/workflows/spike-r3.yml`), on an Android 16 emulator. Lines beginning `R3|` in the log are the results. The apps are kept for 30 days as `apk-capacitor` and `apk-expo`.

**On a phone,** with USB debugging on and one device connected:

    gh run download <run id> --repo aasish-r/vidura
    ./measure.sh apk-capacitor/capacitor-arm64-v8a.apk day.vidura.spike.cap .MainActivity capacitor
    ./measure.sh apk-expo/expo-arm64-v8a.apk day.vidura.spike.expo .MainActivity expo

**To build,** run `capacitor/prepare.sh` or `expo/prepare.sh`, then `ABIS=arm64-v8a ./gradlew assembleRelease` in the Android folder it makes. This needs JDK 21 and several gigabytes of memory.

**Not safe to copy into the product:** the WebAssembly database has a fixed key, page messages go to the system log, builds use the debug signing key, and one receiver is open to other apps so that the test can call it.
