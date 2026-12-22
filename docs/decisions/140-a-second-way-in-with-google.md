# 140 · A second way in: with a Google account, in two halves, and never a lock

23 December 2026 · team I1 · adds to [085](085-one-gate-for-who-can-open.md) · proposed. **K1 and K2 have not yet looked at the ring's part.** A reviewer has attacked it, and then the mends: nothing critical or high is left. Off until there is a client id.

**What it costs, first.** A new kind of holder in the ring. One more thing our server keeps for whoever chooses it. One page of ours, `/g`, may speak to one address of Google's. And **whoever can sign in to somebody's Google account can then read, write and forget their records**, though not what is sealed. That is why it is chosen, is never the first thing offered, and says so before the yes.

| Option | For | Against |
| --- | --- | --- |
| **Only the fingerprint, made smoother** | Nobody new learns anything. A synced passkey is one tap and one touch now. Chrome keeps it in Google's keeper on Android, Windows, Mac and Linux ([F](https://developers.google.com/identity/passkeys/supported-environments)) | Android and iPhone do not share a keeper by themselves. An office laptop may allow none. Some keepers give no secret or have no second copy |
| **Restore Credentials** on Android | Comes along to a new phone by cable or encrypted backup, unseen. Google names it in place of Block Store ([F](https://developer.android.com/identity/block-store)), and it may carry a small secret ([F](https://developer.android.com/identity/sign-in/restore-credentials-implementation)) | From Android to Android only. Restores without asking for the screen lock. Not tried by us |
| **A key we keep behind a PIN** | Works everywhere | Six digits are safe only in hardware that counts tries, as [Apple](https://support.apple.com/guide/security/escrow-security-for-icloud-keychain-sec3e341e75d/web) does it. We have none, so we could try them all |
| **Sign in with Apple** | Familiar on an iPhone | Found no place of the person's own that a page could put half a key in. Then we would hold all of it |
| **A link by email** | Familiar | We would need the address, and whoever reads the mail is in |
| **Google, in two halves** *(chosen, as the second way)* | Works on nearly every device, nothing typed. **Not bound to our address** | Below |

**Choice.** The mended fingerprint stays the first way ([easy-in](../easy-in.md)). Beside it "Use my Google account". The key is made of two random halves. One lies in the app's hidden folder in the person's own Drive, the other with us, given out against a sign-in with Google of the last ten minutes. We ask for `openid` and `drive.appdata` and keep a keyed hash of Google's number. Restore Credentials is worth building next, for Android to Android.

**"Neither Google alone nor we alone": half of that is true.**
- *We alone cannot.* We never have the Drive half, nor the token for it. A changed page of ours could take both, as it could take anything else ([architecture](../architecture.md)).
- *Somebody who copies Google's disks cannot.* **Google itself, or whoever it obeys, could:** it can sign in to us as the person. It would be seen, because the account itself reads nothing: our server gives it only the list of who is in, and room to let one device in. That device stands in the bell and in the list on all the others. So we never write that Google cannot.

**What somebody can do who has taken over the account.** Read, write and forget what is not sealed, from the first minute. Not: open what is sealed, let anybody else in, take anybody out, make a key on paper at once, or throw the locked copy away. A device that comes in this way is a **guest** until a lock of this vault stands behind something it changes. With no lock, and once no other device has signed in or sent anything for thirty days (one that only reads does not count, because we keep no day for that), it waits seven days in the open for a key on paper. The app gives a guest no file with everything in it; a changed app could still read it all, page by page. A device with a lock shuts it out, and with it the way by the account and everybody else who came only by that. Google would tell us of a hijacked account only if we asked for profile or email ([F](https://developers.google.com/identity/protocols/risc)), so we will not hear of it.

**Beside an account alone no second device is let in.** There has to be a fingerprint or a key on paper first, or two browsers and an account could never put anybody out.

**Whose records?** On the first entry by an account the page says since when they are there and how many phones and browsers open them, and asks "Are these yours?" before this device is let in. And an account that was closed as a way in stays closed for a year, for everybody's records and also for the person's own: our server keeps its keyed hash and the month, and nothing else.

**The points that decide**
- **The token for Drive never reaches our server.** Google sends it back behind the `#`, which no browser sends on, and Drive answers a page directly (F, and tried by hand). None of Google's scripts is in our page. Google calls this road ["strongly discouraged"](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) and advises a code instead. We found no promise that a page can use a code without a secret, and a secret would be on our server, where the token then passes. Against the known faults of this road stand `state`, a `nonce` that only this window knows, and taking the answer out of the address at once.
- **The content policy of the app is unchanged.** Only `/g` may speak to `www.googleapis.com`, and the app is loaded afresh when that is done.
- **In the Android app** Google's own sheet always passes name, email and picture ([F](https://support.google.com/accounts/answer/12921417)). So the app would have to use the browser and come back by a verified link. Not built: the button is not in the app.
- **Google learns** that this person uses Vidura and when, and holds 32 random bytes.
- **The account is closed, or the folder deleted:** this way in is gone, and nothing else is. So it never takes the place of the key on paper, which goes on being offered.
- **The leave is ended:** the next sign-in asks again. Whether the folder goes as well we did not find.
- **A new address:** a passkey belongs to an address, this does not. One line more in Google's console.
- **Both:** either can be ended without the other. The fingerprint is the lock, Google is not.

**Security.** *New to read:* our server learns that somebody uses a Google account, and holds half a key and a keyed hash. *Who could misuse it:* whoever has the account; a page that wants to pass its own account off as this person's; our server; Google. *What stops them:* the guest's limits; `state` and `nonce`; the missing half; being seen. *When that fails:* what is not sealed can be read. Shutting the guest out changes the key for all that is written afterwards.

**Before it is switched on:** what a guest changed or forgot has to be marked, and taken back in one go from a full device (the lead's condition; not built yet). And every app that is out must know the new kind of holder. One that does not takes the change for a broken ring and stops. So the reading comes with one version and the button with a later one.

**F** is a fact on the maker's page. **Guesses, to be tried with a real client:** that `openid` alone is enough (one page of Google's asks for profile or email beside it), and that a page below `pages.dev` may stand in the console. The second may mean: not before `vidura.day`.

**What would change our mind.** Google ends this road for new clients or insists on the email. Or fewer than one in ten choose it once the fingerprint works: then it is taken out again.
