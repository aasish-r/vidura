# How somebody gets in, and in again

By I1, 23 December 2026. Three parts: what the ways cost before and now, the decision on Google in five lines, and what the owner does at Google. [Decision 140](decisions/140-a-second-way-in-with-google.md) has the reasons.

## The ways, before and now

Walked by [a script](../apps/web/e2e/world/ways.mjs) in Chromium, against our own server code, with made-up fingerprint readers. **Measured:** taps, touches, letters typed, new words on the way, and the seconds our side takes. A [test](../apps/web/e2e/world/ways.spec.ts) holds each way to its number.

| | Way | Before | Now | Seconds of ours |
| --- | --- | --- | --- | --- |
| a | First device, until a lost one would lose nothing | Never offered. 6 taps, 1 touch for whoever went looking | Offered under the first answer. 3 taps, 1 touch, with the first minute in it | 2.7 → 2.6 |
| a | The same, where the fingerprint never leaves the device | "It opens on your other devices too", which was untrue | Said as it is, and the key on paper is offered under it | |
| b | Second device, the fingerprint is there too | 3 taps, 1 touch | **1 tap, 1 touch** | 2.4 → 2.8 |
| b | Office laptop, by the code | 7 taps, 1 touch | 6 taps, 1 touch | 9.8 → 7.3 |
| c | Android and iPhone, by the code, either way round | 7 taps, 1 touch | 6 taps, 1 touch | 9.7 → 7.1 |
| d | New phone, the old one in hand and never locked | Refused | Leads to the lock and goes on: 6 taps, **1 touch** | 7.2 |
| e | Lost, no paper, fingerprint kept by Google or Apple | 3 taps, 1 touch | 1 tap, 1 touch | 2.4 → 2.2 |
| e | Lost, no paper, fingerprint only on that device | **Everything gone**, though all that was asked had been done | With the paper that is asked for now: 3 taps, 32 letters | 2.7 |
| e | Lost, never locked | Everything gone | Everything gone. But it is offered at once, again each week, and said under You | |
| f | The app after the page, or the page after the app | As b | As b. The page's side is walked, the app's is not | |
| g | Two people, one tablet | The only way out ended the records everywhere | "Close Vidura here", 2 taps, on that device alone | 0.4 |
| h | A browser that was cleared | 3 taps, 1 touch | 1 tap, 1 touch | 2.4 → 2.2 |

Nothing is typed in any of them but a key on paper, and on the first device the first sentence.

**Words.** From the first page to the records, on both devices together, and Hello with its 69 words included: at most **150**, held by the same test. By the code it was 221, and 264 with the lock on the way. Each page has one sentence and one thing to do, and the rest stands behind "Why?".

**The same for the eight, in seconds.** This is *reckoned* and not measured: from the counts above, and how fast each reads, types and finds a button by their own page. No person was involved.

| | Grace | Ingrid | Dani | Rosa | Nadia | Kabir | Shanta | Thiago |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| First device, locked | 68 → 45 | 119 → 75 | 40 → 28 | 129 → 82 | 72 → 47 | 48 → 33 | 287 → 185 | 97 → 63 |
| Second device | 26 → 9 | 45 → 11 | 16 → 7 | 49 → 12 | 28 → 9 | 19 → 7 | 100 → 21 | 37 → 10 |
| By the code | 52 → 28 | 86 → 39 | 34 → 20 | 93 → 43 | 55 → 28 | 39 → 22 | 187 → 82 | 71 → 34 |

For somebody who comes back, only the words up to "I have used Vidura before" are reckoned on the first page. It is the first thing there.

**Where they would still stop**
- **The aim of two taps, nothing typed, is met. Fifteen seconds is met for seven of the eight.** Shanta needs 21, by this reckoning.
- **By the code it is slower for all, and hard for Shanta.** It is the road between Android and iPhone.
- **Whoever says "Not now" to the lock and loses the phone** still loses everything. It is offered at once and again each week. [Restore Credentials](decisions/142-a-new-android-phone-by-itself.md) would mend that on Android.
- **Rosa and Thiago read all of this in English.**
- **Two people on one tablet** still take turns. There is no second person on one device.

## The decision in five lines

1. The mended fingerprint is the first way, with the key on paper behind it. It needs nobody else.
2. "Use my Google account" is built as a second way, for whoever chooses it. It is off, and in the web page only.
3. The key is in two halves, one in the person's own Drive and one with us. We alone can open nothing. **Google can, because it can sign in as the person,** and so can whoever takes the account over. That is said before the yes.
4. Whoever comes in that way is a guest: reads and writes, never sees what is sealed, lets nobody in or out, and is seen on every other device. Before a new device is let in, the page asks "Are these yours?".
5. What a guest changed lies on the records as a layer of its own, is marked, and goes back in one go. A guest forgets nothing for good.

**Before it is switched on:** K1's one rule for every guest; the reviewer's look at what is new; and every app that is out has to know the new kind of holder.

**Google advises against this road for new apps.** What it advises instead needs a script of Google's in our page. If the road ends, this button stops and nothing else does. Decision 140 says what that would mean.

## What the owner does at Google

About ten minutes, and it costs nothing. I have not opened the console myself, so a button may have another name. No secret comes out of it: the client id is public.

1. Open [console.cloud.google.com](https://console.cloud.google.com), sign in, and make a new project called Vidura. Say no to billing if it asks.
2. **APIs & Services → Library:** search "Google Drive API" and press *Enable*.
3. **Google Auth Platform → Branding:** the name Vidura, an address for help, the home page `https://vidura-app.pages.dev`, and the page about privacy `https://vidura-app.pages.dev/privacy.html`. *If it refuses the domain, leave the rest and wait for `vidura.day`.*
4. **Audience:** *External*, and leave it on *Testing*. Add your own address as a test user. Up to 100 people fit, and their leave lasts seven days at a time.
5. **Data access:** add two scopes, `openid` and `https://www.googleapis.com/auth/drive.appdata`. Both should stand under "non-sensitive". Add nothing else.
6. **Clients → Create client → Web application.** *Authorised redirect URIs:* `https://vidura-app.pages.dev/g`. Nothing else is needed. It also shows a client secret: leave it there, we do not use it.
7. Send the lead the **client id** (it ends in `.apps.googleusercontent.com`). It goes into `GOOGLE_CLIENT` in `workers/vault/wrangler.jsonc`, and that one line switches everything on.

At a new address, step 6 gets one line more. For more than 100 people, step 4 is changed to *Production*. That needs a domain of our own.

## Not checked

- **Google itself.** Its two addresses are played by the test. Three things may stand in the way: whether `openid` alone is enough, whether a page below `pages.dev` may be named, and Google may one day close this road.
- **Real devices:** no real fingerprint, no iPhone, no Windows Hello, no real keeper of passkeys. That some of them give no secret, or a different one through a QR code, is reported by others.
- **The Android app.** Its code reads where a passkey lies, but it was not built or run here.
- **Cloudflare:** that `/g` gets its own policy there. If it does not, the stricter one stands and Google simply does not work.
- **WebKit** walks only what it can: it has no fingerprint reader on this machine.
- **By the reviewer:** all that came after the second round: the four last mends, one touch in place of two, and taking back what a guest changed.
- **The words** have been read by no person, and in no language but English.
