# 142 · A new Android phone that knows its person by itself: worth it, and not little

23 December 2026 · team I1 · beside [140](140-a-second-way-in-with-google.md) · **proposed, nothing is built. U3 has the app and decides with the lead.**

**What it is.** Android can keep one small key for an app and carry it to the person's next phone, with everything else that comes over when a phone is set up. Nobody taps anything. Google calls it [Restore Credentials](https://developer.android.com/identity/sign-in/restore-credentials) and names it in place of the older Block Store.

**Whom it would help.** Not those who took the lock: their new phone opens with one tap and one touch already. It helps **whoever said "Not now" to the lock and then loses the phone.** Today that is the one line in [easy-in](../easy-in.md) where everything is gone.

**What it needs** (F: on Google's pages, [1](https://developer.android.com/identity/sign-in/restore-credentials) and [2](https://developer.android.com/identity/sign-in/restore-credentials-implementation))

| | |
| --- | --- |
| The phone | Android 9 or later, Play services 24.22 or later. For a secret that travels along, 26.43 or later. A screen lock |
| How it travels | By cable or straight from phone to phone; or through Google's backup, if that is on and encrypted |
| Our app | The library is in it already. No new permission. It works although our app allows no backup, by asking at the first start |
| Our server | One more question and answer: it checks the signature of our app, and gives a half out against it |
| It ends | When the app is taken off the phone or its storage is cleared. Google's copy goes after 57 days without a backup |

**What Google sees of it.** That this account has a phone with Vidura on it, which it knows from the Play store anyway. The key itself it "encrypts locally before upload", and says that its servers hold only that (F: that they say so; we cannot check it). We would get no name, no address and no number from it.

**The catch: a key is not a secret.** What travels proves who somebody is. To open records we need a secret, and we found no word that this key can make one, as a fingerprint's can. There is room beside it for 16 KB, and Google names "cryptographic seeds" as a use for that. So it would be built like the Google account: **one half in that room, one half with us, given out against the key.**

| Option | For | Against |
| --- | --- | --- |
| **Leave it** | Nothing to build | Whoever said no and loses the phone has lost everything |
| **The whole secret in that room** | No server | Then it lies in one place, and we could never close it |
| **In two halves, and whoever comes is a guest** *(proposed)* | Most of it stands with 140: the half with us, the guest, the bell, taking back | A new kind of question to the server, and a part of the app that can be tried only on two real phones |

**Why a guest, and not more?** Nobody touched anything. Whoever sets up a phone with somebody's backup, which takes the account and the old phone's screen lock, is in without a further question.

**Security.** *New to read:* our server learns that this phone carries such a key. *Who could misuse it:* whoever has the account and the old screen lock. *What stops them:* the guest's limits, and being seen. *When that fails:* what is not sealed can be read.

**So: not little, and only after 140,** because it stands on the same guest. In this order: K1's rule for guests, then 140's part of the server, then this. Before a line is written U3 tries one thing on two phones: does the half arrive, by cable and by backup?

**What we do not know.** Whether such a key comes along when somebody has two phones at once. How many people have encrypted backup on. Whether a phone of another maker's own transfer app carries it.

**What would change our mind.** If hardly anybody says no to the lock, this is work for few.
