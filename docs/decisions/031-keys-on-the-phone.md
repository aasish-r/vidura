# 031: Which keys the phone keeps, and when they work

Holds in part: what was sealed comes back by the key in the Google account, not by a passkey or a key on paper, see [211](211-google-is-the-way-in.md).

**Proposed by B7. For the lead to accept.** Code: `Locks.kt`, `Secrets.kt` and `Inbox.kt` in `apps/android`.

**Choice.** Four keys live in the phone's hardware and never leave it.

| Key | Works when | Opens |
| --- | --- | --- |
| open | the phone is unlocked (from Android 15) | the key of the records, and the seed of the vault |
| seal | a fingerprint was just given, every time | the seed of the sealed values |
| inbox | locks at any time, opens like the open key | what came while the app was closed |
| agenda | always, also before the first unlock | the words of the reminders and nothing else |

**On Android 12 to 14 the open key does not ask for an unlocked phone.** Google's page for [`setUnlockedDeviceRequired`](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder) says that there such a key is deleted when the person removes the screen lock. Someone without a passkey would lose their records. Until the first unlock after a restart, Android's own file encryption still guards them.

**A new fingerprint on the phone ends the seal key.** That is Android's default, and it is right: a stranger who adds a finger must not open what is sealed. The seed comes back through the passkey or the paper key, and is saved again. Until then, and on a phone that knows no fingerprint, new ways in can still be made: they open the records and not what is sealed, and the page says which do.

**A lock that no longer opens is said.** The phone never makes a new key over an old store. "Nothing here" and "I cannot open it" are two different answers.

**"Forget everything" ends with Android emptying the app.** One call removes files, keys, alarms and notifications, and closes the app. Removing them one by one could miss one.

**What would change our mind.** A person who removes the screen lock on Android 15 or later and loses the open key. Google says it is mended there; we have not tried it.
