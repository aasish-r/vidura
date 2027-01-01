# 208: "Continue with Google" in the Android app

Holds in part: the app signs in through Google's page in the phone's browser, not Google's sheet, see [247](247-the-app-signs-in-through-the-browser-and-reads-mail.md).

**Google's sheet and the choice of the account in it are replaced by [247](247-the-app-signs-in-through-the-browser-and-reads-mail.md), 31 December 2026:** the app signs in through Google's page in the browser. What stands here of the folder, of the leave outside the page and of the four things the page can ask for stays true.

Issue 171. The owner, 27 December 2026: "I only want sign in with google." This record is about the phone's half. What stands in the file and which one counts belongs to the web part.

**Chosen.** The app asks with Google's own sheet for one leave, `drive.appdata`: the hidden folder that Drive keeps for Vidura, and no other file. The leave stays in the Kotlin side, in memory. The page can do four things with that folder: list our files, read one, add one, take one away.

**Weighed**
1. *Google's page inside the app.* Google refuses it in a web view.
2. *The phone's browser, and back by a link.* It works, but the answer comes in an address that other apps can try to catch, and the person sees a browser open and close.
3. *Google's sheet, and the leave handed to the page.* Less Kotlin. But then the page needs the right to speak to Google, and a page that was tampered with would hold a leave that works anywhere.
4. **Google's sheet, and the leave stays outside the page.** The page's list of addresses does not grow.

**The four questions**
- *What new can be read, by whom:* the key in the hidden folder, by this app, by Vidura in a browser with the same account, and by whoever gets into that Google account. The owner ordered that last one.
- *Who could misuse it:* a page that was tampered with can ask for the four things and nothing else.
- *What stops it:* one address is written into the app, no detour is followed, an id cannot lead to another place, and a fault is told as one word of ours.
- *When it fails:* a folder that could not be read is never called empty, so no second vault is begun because the line was down.

**No new package, no new permission.** `play-services-auth` was in the app already, brought by the passkeys. It is now named, at the same version, because our own code calls it.

**Which account is asked every time** (27 December, after the owner stood before an empty folder with four accounts on the phone). Google's library takes the account of the first time without a word. Weighed: a newer version of it, which can ask for the list (`setPrompt`, from 21.5), and Google's account picker, which is in the version we have. *Chosen:* the picker, always shown, and then the leave for exactly that account. The app learns the name of the account that way, hands it back to Google's library, and keeps it nowhere. A leave that Google no longer takes is thrown away, or the library would hand it out again.

**An invite can be given to the app by hand,** because its link opens the browser on a phone.

**On an emulator** there is no Google account, so the trials there look at the first page and at what is said without one, and then begin with the ways from before (`ways-before` in `google-on.ts`). It shows pages and opens nothing.

**What it needs outside the code:** a client of the kind "Android" in the owner's project at Google, one for each name of the app and each signature.
**What it needs outside the code:** a client of the kind "Android" in the owner's project at Google, one for each name of the app and each signature. A build whose signature is not the one that Google knows is red (`apps/android/signed-by.sh`).

The web and the app together, with one invented Google and our real server: `apps/web/e2e/world/google-app.spec.ts`.

**What would change our mind:** Google gives the browser and the app two different folders. Its pages do not say in so many words that they share one, so the first try on a real phone has to show it.

The Kotlin half is held by `DrawerTest.kt`, against an invented Google, with eight planted faults in `apps/android/breaks.mjs`.

Held by: `packages/phone/test/phone.test.ts` "Google's hidden folder"
