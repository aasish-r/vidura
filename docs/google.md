# What the owner sets up at Google

By P1, 23 December 2026, from Google's pages of that day. One list for both: bank mail ([issue 78](https://github.com/aasish-r/vidura/issues/78)) and signing in with Google, whose steps are I1's (`docs/easy-in.md` on the branch `build/easy-in`, decision 140). **Do it once, when `vidura.day` is ours.** **I have not opened Google's console,** so a button may have another name. What I could not check stands at the end.

**Where it stands, 27 December 2026:** the project *Vidura mail* and its web client are made. **Mail is offered to everybody in a browser** (the owner, 27 December): `mail` in `apps/front/google.json`. An empty `mail` switches it off again. How to try it first: [mail-try.md](mail-try.md). **In the phone app it is built and switched on** (31 December, [247](decisions/247-the-app-signs-in-through-the-browser-and-reads-mail.md)). The app signs in through the browser, with the web client of *Vidura sign-in*, so its own client can move to *Vidura mail*. What the owner does for that: "The app moves to the project for mail", below. Google comes back to **one address only, `https://vidura.day/m`**, and refuses the old one. So mail is offered at `vidura.day` alone, and `vidura-app.pages.dev` has one line that leads there. Where the steps below name a second address for mail, it is not needed. 

## In short

| | Answer |
| --- | --- |
| How many projects? | **Two, kept apart:** *Vidura sign-in* and *Vidura mail*. No third one for now |
| How do friends get in? | *Vidura mail* is **External** and **In production**, without Google's check. At most 100 people in its whole life, until Google has checked it |
| What does the web page need? | One client of the kind **Web application** |
| What does the app need? | One client of the kind **Android**, tied to `day.vidura.app` and to **the real signing key** |
| What do you send us? | The ids of the two web clients. **Nothing secret** |
| When? | Once `vidura.day` is ours: everything but the last step. That one waits for the real signing key |
| When does the first real mailbox connect? | **Only after the security reviewer has read the reader.** Setting up the project connects nothing |

## Why two projects and not one

1. **Stopping mail would end the sign-in too.** Taking a leave back takes back everything that the person gave to that project ([Google](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow), and [the same on Android](https://developer.android.com/identity/authorization)). "Stop reading my mail" must do only that.
2. **Trouble stays where it is.** Mail is on Google's list of *restricted* leaves, with a warning page, a limit of 100 people and a yearly check. Sign-in asks for none of these.

## Why not a third one, for the public

The research (R5) planned a project for friends and another for the public. **I advise one for both,** for a reason we only know now:

- An app's name and signing key together may stand in **one project only, in all of Google** ([Google](https://support.google.com/firebase/answer/6401008)). A second project could not have the same app. We would have to take it out of the first, and everybody would have to connect again.
- The limit of 100 holds [until the project is checked](https://support.google.com/cloud/answer/7454865). So the same project is handed in for the check later, and nobody has to do anything.

**The price:** the 100 are never given back, so nobody connects just to try. Our tests play Gmail themselves and need no project.

**It follows for sign-in:** the Android client belongs to *Vidura mail*. *Vidura sign-in* has a web client only, and the app uses that one too, through the browser.

## The steps

Use an account of yours that will stay, with two-step sign-in on. If Google asks about billing, say no: nothing here needs it. `vidura.day` comes first everywhere, and the address of today stands beside it as the second.

### Before: show Google that the domain is yours

1. `vidura.day` is ours and lies at Cloudflare ([moving.md](moving.md), "Before").
2. [search.google.com/search-console](https://search.google.com/search-console), with the **same** Google account → *Add property* → **Domain** → `vidura.day`. Google shows a line that begins with `google-site-verification=`.
3. Cloudflare → `vidura.day` → *DNS* → *Add record*: type **TXT**, name `@`, and that line as its content. Back at Google: *Verify*. It can take some minutes. Leave the record there for good.

### Project 1: Vidura mail

4. **Make it.** [console.cloud.google.com](https://console.cloud.google.com) → the list of projects at the top → *New project* → name **Vidura mail**. Do not use one that is there already.
5. **Switch Gmail on.** *APIs & Services → Library* → **Gmail API** → *Enable*. Nothing else.
6. **Google Auth Platform → Get started / Branding.**

   | Field | What goes in |
   | --- | --- |
   | App name | `Vidura` |
   | Address for help, and the one for Google's own mails | People see the first one, so take one that is meant for it |
   | Home page | `https://vidura.day` |
   | Privacy page | `https://vidura.day/privacy.html` |
   | Authorised domains | `vidura.day`, and as the second `vidura-app.pages.dev`. If the second is refused, leave it out, and its line in step 8 too |
   | Logo | None. A logo starts a check of its own |

7. **Audience and data.**
   - *Audience*: **External**. Never *Personal*: that is for you alone and [cannot be changed later](https://support.google.com/cloud/answer/15549945).
   - *Data access → Add scopes*: only `https://www.googleapis.com/auth/gmail.readonly`. It stands under "restricted". No other, not even name or email.
   - *Audience → Publish app*, so that it says **In production**. In *Testing* the leave ends [after seven days](https://support.google.com/cloud/answer/15549945). When Google speaks of a check, **do not hand it in yet.**
8. **The web page's client.** *Clients → Create client* → **Web application**, name "Web page".
   - *Authorised redirect URIs*, two lines, exactly so, with no stroke at the end:
     1. `https://vidura.day/m`
     2. `https://vidura-app.pages.dev/m`
   - *Authorised JavaScript origins*: leave empty.
   - It shows a **client secret. Leave it there.** Do not copy, download or send it. We do not use it.

### Project 2: Vidura sign-in

9. **Make it:** as step 4, with the name **Vidura sign-in**.
10. **Switch Drive on:** as step 5, with **Google Drive API** and nothing else.
11. **Branding:** exactly the table of step 6.
12. **Audience and data.** *External*. *Data access*: two scopes, `openid` and `https://www.googleapis.com/auth/drive.appdata`. Both should stand under "non-sensitive". Nothing else. Then *Publish app* → **In production**: with these two there is no warning page and no limit of 100.
13. **The web page's client,** as step 8, with these two lines:
     1. `https://vidura.day/g`
     2. `https://vidura-app.pages.dev/g`
     3. `https://vidura.day/ga`, the way back into the phone app

### Then

14. **Send the lead the two client ids,** and which is which. They end in `.apps.googleusercontent.com` and are public. Until the lead puts them in, nothing changes for anybody, and no mailbox can be connected.
15. **When the real signing key is there** ("The signing key comes first"), and after "The app moves to the project for mail": project **Vidura mail** → *Clients → Create client* → **Android**, name "Android app".
    - *Package name*: `day.vidura.app`
    - *SHA-1*: from the real key. On the computer where it lies, and it asks for the key's password:

      ```sh
      keytool -list -v -keystore <your key file> -alias <its name> | grep SHA1
      ```

    - Nothing to send: Google knows the app by these two. Only say that it is there.

**Do not make:** an API key, a service account, a client of the kind "Desktop", or anything in Firebase. Firebase makes Android clients by itself and takes the app's name and key.

## The app moves to the project for mail

For the owner, in this order. **Nobody of us has seen the console for this list**, so a button may have another name. The final key was made on 31 December 2026, and Google has never seen it. So nothing has to be deleted: the app that is signed with it is only added, and in one project.

1. **Done on 1 January 2027.** Project *Vidura sign-in* → *Clients* → the **web** client → *Authorised redirect URIs* → *Add* → `https://vidura.day/ga` → *Save*. Leave the lines that are there. Google may need some minutes. **Without this line nobody can sign in with the new app:** Google then says `redirect_uri_mismatch`.
2. **The new version of the site goes online. Done on 1 January 2027.** It names the app that is signed with the final key, and it has the page `/ga`. Android reads that when an app is installed, so the site comes before the app.
3. **The new app, signed with the final key, goes on the phone.** Which test app is there decides how, and nothing is lost in either: [phone-app.md](phone-app.md), "A phone that has a test app". The test edition, `day.vidura.app.debug`, stays beside it until the new one has everything. A test build with the same name, `day.vidura.app`, has to go first, because Android lets no other key over an app, **and it takes along whatever was never copied.** Then tap *Continue with Google* and choose your account. *Right:* Google's page opens in the browser, Vidura comes back by itself, and your records are there.
   If Vidura asks for a setting first, Android has not read the site yet. The page says what to tap.
4. **Project *Vidura mail*** → *Clients* → *Create client* → **Android**. Package name `day.vidura.app`, and the SHA-1 of the final key, `74:8B:69:2E:3E:BD:44:AF:47:81:7F:C7:06:29:19:31:73:AA:A6:C2`. **Never in *Vidura sign-in*:** there "Stop reading mail" would end the way in.
5. **On the phone:** *Track → Money → Read my bank's mail*, or *You → What Vidura reads → Mail → Connect*. *Right:* Google warns that it has not checked the app, and asks for one thing, to see your mail. Then the row says that it reads.
   Before step 4 it says "Google does not know this app for mail yet". Nothing else changes, and you stay signed in.

**The app of the test builds** can sign in too, once the person has let it open links of `vidura.day` in the phone's settings; the app says how. It cannot read mail, and stays out of *Vidura mail*: its key is no secret. Its Android clients in *Vidura sign-in* are needed only by apps from before this change. **Leave them until nobody uses one,** and then delete them.

**If the same name and signature ever has to move** from one project to another, delete it in the first and make it in the second. I could not check whether Google lets it be used again at once.

**The way back:** delete the Android client in *Vidura mail*. The app then says again that Google does not know it for mail, and everybody stays signed in. The line `/ga` can stay.

## The signing key comes first

- **No test build may be used.** All of them carry one test key, and whoever wants it can have it.
- **The test key is not a secret.** So it never goes into this project: a leave for real mail belongs to an app that only we can sign.
- **The real key** was made by the owner on 31 December 2026. Its certificate goes into *Vidura mail* and never into *Vidura sign-in*: one place in all of Google, and it may stay taken. So the app for friends comes only with the way in through the browser ([239](decisions/239-one-place-to-get-the-phone-app.md)). The key lies in two places, and goes into the GitHub environment `signing`, which has to be limited to `main` *before* that ([how](../apps/android/README.md#signing)). From then on `main` makes an app that can read mail.
- **Lost, it cannot be replaced:** a new key is a new app for Android and for Google, and everybody installs and connects again.
- **If the app goes to Google Play one day,** hand Play this same key. If Play makes its own, the project needs a second Android client with that one's SHA-1.
- Google also wants the makers of Android apps to [register name and key](https://developer.android.com/developer-verification), in four countries since September 2026 and everywhere from 2027. It is the same name and the same key.

So **the web page can be the first to read mail,** and the app follows with the first build from `main` that is signed for people.

## What people will see

1. Vidura says in plain words what comes next, before Google's page opens. No is as easy as yes.
2. Google: which account?
3. **"Google hasn't verified this app."** *Advanced*, then *Go to … (unsafe)*. This is true and allowed [for fewer than 100 people](https://support.google.com/cloud/answer/13464323). It goes once Google has checked us.
4. "View your email messages and settings", *Allow*. **That is more than we use:** Google has no leave for bank mail alone.

**It will not work** for accounts in Google's Advanced Protection, and for some of work or school. They use statements.

**It ends by itself** when the person changes the Google password, takes the leave back at Google, or does not use it for six months ([Google](https://developers.google.com/identity/protocols/oauth2)). In the browser it lasts an hour each time.

## How the page and the app ask, and why

| | How | Where the token is |
| --- | --- | --- |
| App | Google's own part of Android (`AuthorizationClient`), without the "server" kind | In the app, an hour. Google's part renews it |
| Page | The whole page goes to Google and comes back to `/m`. The answer stands behind the `#`, which no browser sends to a server | In that one page, until the mail is read |

**Google advises against this way for new web pages,** and I say it here so that nobody is surprised. The other two are worse for us: a script of Google's inside our page, which could read what stands there, or a secret on our server, through which every token would pass. I1 came to the same for sign-in (decision 140). `/m` is the one address of ours whose rules let it speak to Gmail. When the mail is read, the app is loaded afresh without that right. If Google closes this way, the button in the browser stops, and the app and the statements go on.

## Later

- **When nobody uses the old address any more:** take the second line out of steps 6, 8, 11 and 13.
- **Before more than 100 people:** Google's check. It needs the domain shown to be ours (steps 1 to 3), a home page and a privacy page there, a film of how somebody says yes, and a yearly look by a lab that Google names. The whole takes months, so begin about three before. One of its rules is that the use must be on [Google's list](https://developers.google.com/workspace/workspace-api-user-data-developer-policy); money entries are not named there, so **a no is possible.** Statements do not depend on it.
- **A client nobody uses for six months is deleted,** and Google writes 30 days before. So the address in step 6 has to be read by somebody.
- **Never delete the project.** The app's name and key may stay taken, and the 100 begin again only in a new one.

## Not checked

- **The console itself.** Names and order of the buttons are from Google's help.
- **Whether `vidura-app.pages.dev` is taken as the second domain.** It should be: `pages.dev` is on the public list of endings below which each name is its own. Without it, mail and sign-in work at `vidura.day` only.
- **Whether Google looks at the home page** when *Publish app* is pressed. If it does, `vidura.day` has to answer first ([moving.md](moving.md), step 1 of "The steps"). Do not fall back on *Testing* for friends.
- **Whether `openid` alone, without the email, is enough for sign-in** (I1's open question).
- **Whether the Android client works without a web client beside it.** Google's guide makes both, and says the second one is for a server, which we do not have. There is one here anyway.
- **Whether the app gets a new token in the background,** with no screen. Google says "without any user interaction"; it has to be tried on a phone.
- **Whether Google keeps the page's way open for new clients.** I found no date for its end.
- **That a checked project keeps the leaves people gave before.** I found nothing that says otherwise, and nothing that promises it.
