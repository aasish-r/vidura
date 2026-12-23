# 140 · A second way in: with a Google account, in two halves, and never a lock

23 December 2026 · team I1 · adds to [085](085-one-gate-for-who-can-open.md) · proposed. **K1 and K2 have not yet looked at the ring's part.** A reviewer has attacked it, and then the mends: nothing critical or high is left. Off until there is a client id.

**What it costs, first.** A new kind of holder in the ring. One more thing our server keeps for whoever chooses it. One page of ours, `/g`, may speak to one address of Google's. And **whoever can sign in to somebody's Google account can then read their records and change them**, though not what is sealed. What they change is marked, and goes back in one go. That is why it is chosen, is never the first thing offered, and says so before the yes.

| Option | For | Against |
| --- | --- | --- |
| **Only the fingerprint, made smoother** | Nobody new learns anything. A synced passkey is one tap and one touch now. Chrome keeps it in Google's keeper on Android, Windows, Mac and Linux ([F](https://developers.google.com/identity/passkeys/supported-environments)) | Android and iPhone do not share a keeper by themselves. An office laptop may allow none. Some keepers give no secret or have no second copy |
| **Restore Credentials** on Android | Comes along to a new phone by cable or encrypted backup, unseen. Google names it in place of Block Store ([F](https://developer.android.com/identity/block-store)), and it may carry a small secret ([F](https://developer.android.com/identity/sign-in/restore-credentials-implementation)) | From Android to Android only. Restores without asking for the screen lock. Not tried by us |
| **A key we keep behind a PIN** | Works everywhere | Six digits are safe only in hardware that counts tries, as [Apple](https://support.apple.com/guide/security/escrow-security-for-icloud-keychain-sec3e341e75d/web) does it. We have none, so we could try them all |
| **Sign in with Apple** | Familiar on an iPhone | Found no place of the person's own that a page could put half a key in. Then we would hold all of it |
| **A link by email** | Familiar | We would need the address, and whoever reads the mail is in |
| **Google, in two halves** *(chosen, as the second way)* | Works on nearly every device, nothing typed. **Not bound to our address** | Below |

**Choice.** The mended fingerprint stays the first way ([easy-in](../easy-in.md)). Beside it "Use my Google account". The key is made of two random halves. One lies in the app's hidden folder in the person's own Drive, the other with us, given out against a sign-in with Google of the last ten minutes. We ask for `openid` and `drive.appdata` and keep a keyed hash of Google's number. [Restore Credentials](142-a-new-android-phone-by-itself.md) has a page of its own.

**"Neither Google alone nor we alone": half of that is true.**
- *We alone cannot.* We never have the Drive half, nor the token for it. A changed page of ours could take both, as it could take anything else ([architecture](../architecture.md)).
- *Somebody who copies Google's disks cannot.* **Google itself, or whoever it obeys, could:** it can sign in to us as the person. It would be seen, because the account itself reads nothing: our server gives it only the list of who is in, and room to let one device in. That device stands in the bell and in the list on all the others. So we never write that Google cannot.

**What somebody can do who has taken over the account.** Read and change what is not sealed, from the first minute. Not: forget anything for good, open what is sealed, let anybody else in, take anybody out, make a key on paper at once, or throw the locked copy away. A device that comes in this way is a **guest** until a lock of this vault stands behind something it changes. With no lock, and once no other device has signed in or sent anything for thirty days (one that only reads does not count, because we keep no day for that), it waits seven days in the open for a key on paper. The app gives a guest no file with everything in it; a changed app could still read it all, page by page. A device with a lock shuts it out, and with it the way by the account and everybody else who came only by that. Google would tell us of a hijacked account only if we asked for profile or email ([F](https://developers.google.com/identity/protocols/risc)), so we will not hear of it.

**Beside an account alone no second device is let in.** There has to be a fingerprint or a key on paper first, or two browsers and an account could never put anybody out.

**Whose records?** On the first entry by an account the page says since when this account opens them, which our server holds against its own clock, and how many phones and browsers do, and asks "Are these yours?" before this device is let in. And an account that was closed as a way in stays closed for a year, for everybody's records and also for the person's own: our server keeps its keyed hash and the month, and nothing else. The price: whoever has the account for a moment can close it for its owner too.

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

**What a guest changed goes back in one go.** The bell and the page of that device say what was changed through the account, also after it is shut out, and one button puts all of it back, with one Undo.
- *A guest never touches the person's own records.* What it writes lies on them as a second layer, the newest word for each field, and what is shown is worked out from both. Taking back ends that layer. So it needs no memory of what stood there: that never left. It has no last day, and a device that came later can do it as well.
- *What the person writes over it* is an answer to it and theirs. What a guest made and the person has worked on since stays, and is named.
- *A guest's parcel is read against a strict shape and up to a size,* because whoever is behind it may have an app of their own making. Nothing counts but the fields it writes. What does not fit counts as empty, the same on every device, and nobody's copying stops for it. It moves nobody's clock.
- *A guest forgets nothing for good.* What it is told to forget is taken out everywhere and can be had again.
- *Whoever turns out to be the person* says so once a lock has stood behind the device: what it wrote as a guest is written again as theirs.
- *Two laws, tried at random in the tests:* every device ends with the same, and the person's own layer is what it would be if there had never been a guest.
- *Each guest's device has a place of its own* in every field, so none keeps another from writing. Each may write some thousands of records, by a weight that counts their number and not only their letters, and at most eight devices come in by one adding of the account. The worst that all eight can do makes an opening about a second longer on this machine; no phone was tried. Beyond that a parcel counts as empty, on every device at the same one, and the device that wrote it says that its words are not on the others and that a lock used there sends all of them.
- *When somebody who changed something is out,* a row in the list of devices still leads to it, for as long as anything stands.
- *What it cannot do:* **what was read stays read.** And if the person's own new device is still a guest, taking back takes its words back too. A lock used on it first keeps them.

**Google advises against this road for new apps. What does it advise, and what would that cost?**

| | The road we use | What Google advises |
| --- | --- | --- |
| How | The answer comes back behind the `#` ([F](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow)) | Its own script opens a window, and gives a code or, in its other form, the token itself ([F](https://developers.google.com/identity/oauth2/web/guides/choose-authorization-model)) |
| A script of Google's in our page | None | `accounts.google.com/gsi/client`, always. Whatever runs in a page can read that page |
| The token for Drive | Only in the browser | With the code: it comes to our server, which then could read both halves. With the token: only in the browser |

So the code is out: it breaks the one promise that carries all of this. **The other form of the script is the way to go if this road ends:** only on `/g`, which holds no records, no key and no half before Google has answered. It would still see the half that is fetched there. So the cost is that Google's own code stands where the half passes, and Google can get at that half anyway.

**And on the day the old road ends?** We found no date (looked for on 22 December 2026). Google promises ["reasonable advance notice, except in urgent situations"](https://developers.google.com/identity/protocols/oauth2/policies). On that day the button stops, and nothing else does: no record is lost, every device that is in stays in, and the fingerprint and the paper open what they opened. The halves stay where they are, and the script's road reads the same folder. **Whoever has nothing but the account and loses the last device before we have changed roads waits until we have.** That is one more reason why the account never ends the offer of a lock.

**Before it is switched on:** K1's one rule for every guest takes the place of the one here. And every app that is out must know the new kind of holder. One that does not takes the change for a broken ring and stops. So the reading comes with one version and the button with a later one.

**F** is a fact on the maker's page. **Guesses, to be tried with a real client:** that `openid` alone is enough (one page of Google's asks for profile or email beside it), and that a page below `pages.dev` may stand in the console. The second may mean: not before `vidura.day`.

**What would change our mind.** Google ends this road for new clients or insists on the email. Or fewer than one in ten choose it once the fingerprint works: then it is taken out again.
