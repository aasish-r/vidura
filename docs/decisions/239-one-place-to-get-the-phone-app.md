# 239: One place to get the phone app, and one key that signs it

Holds in part: how a version gets out changed on 2 January 2027, one run with two clicks ([281](281-one-release-of-the-phone-app.md)).

31 December 2026 · the App download team · the owner said yes to a final signing key and to one clear place to get the app, before the link is shared with friends.

**The choice.** The app lies on our own site, at `https://vidura.day/vidura.apk`, and that address stays from version to version. One quiet line offers it on an Android phone: on the first page, and as a row under You. At a computer the line stands on "What Vidura reads", where the phone app is spoken of already. On an iPhone nothing is offered. Behind the line stands what Android asks when an app does not come from the Play Store. How an app gets there: [phone-app.md](../phone-app.md).

**One file decides whether there is a line:** `apps/front/android.json` names the certificate of the final key, and the published app by its number and its SHA-256. No app named, no line. The certificate of the test key is refused there, by a rule and by a test.

**In the app itself** the page asks `https://vidura.day/phone-app.json` once a day for one number. A higher one is said once on the day, and stands under You until it is installed. The tap opens the browser, and Android installs with the person's own tap. **No new permission:** an app that installs by itself would need one.

| Weighed | Why not |
| --- | --- |
| A link to the newest release on GitHub | GitHub counts each download and shows the number to everybody, and another service would learn who gets Vidura. "The newest" there could also be a test build. GitHub only keeps the file, and our own build is what fetches it |
| Published in the same run that signs | Nobody could try the very file on a phone before friends get it |
| Google Play | It wants an account, a check and rules of its own. It stays possible with the same key |
| The number of the newest app in every answer of our server | Nothing to ask for, but the vault would have to know about apps. One small file does it |
| The app looks for a newer one while it is closed | It would send something while nobody uses it, for news that can wait |
| A box in front of the page | Nothing is urgent about it |

## The four questions

- **What new can be read, by whom?** Our site can see that some address fetched the app, or asked for the number, as with every other file. The question holds no number of the app, no token, no cookie. We count and keep nothing of it. The certificate is public.
- **Who could misuse it?** Somebody who wants people to install an app that is not ours, by a changed file, a changed setting, or a run of a branch.
- **What stops them?** The key lies in the environment `signing`, which is for `main` alone. After signing, `final.sh` holds the certificate, the name, the number and the closed debugging door against the settings; the publishing does it again, and so does the build of the site, which also compares the file to the byte. Signing and offering each stop when nobody has approved. An update needs the same key, and Android itself refuses any other. The number that the app reads only shows a line; the address behind it is fixed in the app.
- **When that fails?** Without the file, with another one or with another certificate no site is built, and what is online stays. Without the number nothing is said. A stolen or lost key: [when-it-goes-wrong.md](../when-it-goes-wrong.md).

**A lower number never goes out.** The number is that of the run of Android. Publishing refuses one that is not higher than all before it, and Android refuses it on the phone. So the way back from a bad app is a newer one with the older code.

**The order with signing in.** Google lets an app's name and certificate stand in one project only. The final certificate goes into *Vidura mail* and never into *Vidura sign-in* ([google.md](../google.md)). So the app for friends comes only with the way in through the browser, and a test keeps the line away until that is in.

**What would change our mind:** people who get stuck between the browser and Android's settings, or Android refusing apps whose maker has not registered.

Held by: `apps/front/test/front.test.ts` "the site refuses the certificate of the test key", "the final certificate is the one that the owner sent", "offered only when it is named whole", "the app that lies there is the one that was named", "friends get the app only when it signs in through the browser"
Held by: `apps/android/test/shell.test.ts` "the app for people: signed with the one certificate", "looked at after it is signed and before it is kept", "the app installs nothing by itself"
Held by: `apps/web/e2e/phone-app.spec.ts` "the first page has one quiet line", "a row under You", "nothing is offered on the first page", "nothing is offered under You", "it is said where the phone app is spoken of already", "a newer one is said once on the day"
Held by: `tools/safe/test/workflows.test.ts` "it is found"

On an emulator the job `way` of `android.yml` walks all of it but the publishing, with a key that is made in the run and thrown away (`apps/android/way.sh`).
