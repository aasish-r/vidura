# 247: The app signs in through the browser, and reads bank mail itself

31 December 2026 · the App mail team · the owner: "Both app and website should be able to read right?", and to the swap below: "Yes swap and switch on."

**The choice.** One app (its name and its signature) may stand in one project at Google. Taking back one leave takes back every leave of that project ([Android](https://developer.android.com/identity/authorization)). So the two change places:

- **The way in** goes through Google's own page in the phone's browser, with the web client of the project *Vidura sign-in*. This replaces the sheet of [208](208-google-on-the-phone.md). What 208 says of the hidden folder and of the leave outside the page stays.
- **Mail** is asked for by Google's sheet, natively, in the project *Vidura mail*. This replaces "off in the phone app" in [170](170-bank-mail-is-read-on-the-device.md).

| Weighed | Why not |
| --- | --- |
| Mail through the browser, the way in by the sheet | The leave for mail lasts an hour in a browser. Nothing could be read in the background |
| A second app for mail | Two apps, for one line in a table of Google's |
| `vidura://`, or an address on the phone itself, as the way back | Any app may take the first. Google takes neither for Android any more |
| `/g` as the way back, as in a browser | Android would give the answer of a **browser** on the same phone to the app, and nobody could sign in there any more |
| A code in place of the leave, with a secret | A web client wants its secret for that, and a secret in an app is none |

**The way back.** An address of its own, `https://vidura.day/ga`. Android gives it to the app only where the site names the app and its signature, or where the person said so in the phone's settings; since Android 12 any other link opens in the browser. The app looks that up **before** it sends anybody to Google. If it is not so, nobody is sent, and the page says which setting to change and opens it.

**The door is open before the browser is.** Android 17 writes the whole address of a screen that a link has opened into the phone's log, the part behind the `#` too. We saw it on the emulator. A screen that is there already only gets the link handed over, and then it is not written. So the app opens a small screen without a picture (`BackActivity`), that one opens the browser, and the answer comes back to it. One case is left: somebody goes back to Vidura without an answer, and finishes at Google afterwards in a browser that stayed open. Nobody waits then and nobody gets in, but that phone writes the address down. Only the phone's own parts and a computer over USB can read that log, and the leave ends within the hour.

**The site names no test build.** Their key is no secret, and the rule stands that its certificate is never listed at the address people use. The app that is signed with the final key is listed, and then nobody has to do anything. In a test build the person switches the link on once in the phone's settings.

**Mail, only with a leave for mail.** Before a leave is used or given back, Google is asked which project it belongs to (`MailLeave`). Until the owner has moved the app it is the wrong one or none. Then nothing is read, nothing is taken back, and the row says that Google does not know the app for mail yet.

**Read to the end, by itself.** Fifty mails at a time go to the locked inbox. When Android ends the work or the line goes, what was read stays, and the phone goes on as soon as there is a line, without the app being opened.

**One switch for all devices.** "Mail" under "What Vidura reads" is one record. Stopping on one device stops the others, and that is said. Two devices that read the same mailbox write one entry for each mail, because the entry carries the mail's own number.

## The four questions

- **What new can be read, by whom?** By the app: the person's Gmail, after a yes, as in a browser. By the browser on the phone: that somebody signs in, and Google's answer on its way through. By our server: nothing. What stands behind the `#` is not sent. It may be asked for the bare page `/ga`, without the answer.
- **Who could misuse it?** Another app that sends an answer of its own, or wants to catch ours; a page that leads somebody here with a false answer; somebody with an old answer.
- **What stops them?** The question is 256 bits of chance, lies in memory alone, and is good once and for ten minutes. An answer that does not fit lets nobody in. It does end the question, because Android closes the browser for it; any app can do that much by opening Vidura. The answer comes through a door of its own that hands it over inside the app; the web view, its page and its bridge never see it. The account is chosen every time.
- **When that fails?** Without the link nobody is sent to Google. If the answer reaches a browser all the same, the page there drops it before anything else runs, asks nobody for anything, and says what to do. If the app was closed meanwhile, no answer fits, and the person taps once more. If Google does not say whose a leave is, it is not used.

**No new package, no new permission.** One new address on the site (`/ga`, under the ordinary rules of every page), and one more question to Google (`tokeninfo`).

**What would change our mind.** Google ends the answer behind the `#` for web clients, which it advises against for new pages. Or people do not come back from the browser: then the sheet returns, and mail needs another way.

Held by: `apps/android/test/mail.test.ts` "the leave goes to Google"
Held by: `apps/web/e2e/google-app.spec.ts` "comes to a browser: it is kept nowhere", "the phone would give the answer to a browser"
Held by: `apps/web/e2e/mail.spec.ts` "before Google knows it for mail", "the past year is read too"
Held by: `packages/engine/test/mail-two-devices.test.ts` "write each payment once", "stopping on one device stops the others"
Held by: `apps/front/test/front.test.ts` "the way in with a Google account"

The Kotlin half is held by `WayTest.kt`, `MailLeaveTest.kt` and, on an emulator, `MailGoesOnTest.kt` and "The way in" in `device.ts`, with planted faults in `apps/android/breaks.mjs`.

## Not known

- No real Google account has been through this, and no real mailbox was read by the app.
- Whether Google lets a name and signature be used in a second project at once after they were deleted in the first. With the final key nobody needs that.
- What the maker of another phone or browser writes into its log. We looked at Android 17 with Chrome.
- Whether Android gives a new leave in the background on every phone. Google says "without any user interaction".
