# What the owner sets up at Google

By P1, 23 December 2026, from Google's pages of that day. For bank mail ([issue 78](https://github.com/aasish-r/vidura/issues/78)). Signing in with Google has its own page, `docs/easy-in.md` on the branch `build/easy-in`. **I have not opened Google's console,** so a button may have another name. What I could not check stands at the end.

## In short

| | Answer |
| --- | --- |
| How many projects? | **Two, kept apart:** *Vidura sign-in* and *Vidura mail*. No third one for now |
| How do friends get in? | *Vidura mail* is **External** and **In production**, without Google's check. At most 100 people in its whole life, until Google has checked it |
| What does the web page need? | One client of the kind **Web application** |
| What does the app need? | One client of the kind **Android**, tied to `day.vidura.app` and to **the real signing key** |
| What do you send us? | The web client's id. **Nothing secret** |
| What can be done today? | Steps 1 to 5. Step 6 waits for the real signing key |
| When does the first real mailbox connect? | **Only after the security reviewer has read the reader.** Setting up the project connects nothing |

## Why two projects and not one

1. **Stopping mail would end the sign-in too.** Taking a leave back takes back everything that the person gave to that project ([Google](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow), and [the same on Android](https://developer.android.com/identity/authorization)). "Stop reading my mail" must do only that.
2. **Trouble stays where it is.** Mail is on Google's list of *restricted* leaves, with a warning page, a limit of 100 people and a yearly check. Sign-in asks for none of these.

## Why not a third one, for the public

The research (R5) planned a project for friends and another for the public. **I advise one for both,** for a reason we only know now:

- An app's name and signing key together may stand in **one project only, in all of Google** ([Google](https://support.google.com/firebase/answer/6401008)). A second project could not have the same app. We would have to take it out of the first, and everybody would have to connect again.
- The limit of 100 holds [until the project is checked](https://support.google.com/cloud/answer/7454865). So the same project is handed in for the check later, and nobody has to do anything.

**The price:** the 100 are never given back, so nobody connects just to try. Our tests play Gmail themselves and need no project.

**It follows for sign-in:** the Android client belongs to *Vidura mail*. *Vidura sign-in* has a web client only, as I1 has built it. If sign-in ever comes into the Android app by Google's own sheet, this has to be thought through again first.

## The steps

Use an account of yours that will stay, with two-step sign-in on. If Google asks about billing, say no: nothing here needs it.

1. **Make the project.** [console.cloud.google.com](https://console.cloud.google.com) → the list of projects at the top → *New project* → name **Vidura mail**. Do not use one that is there already.
2. **Switch Gmail on.** *APIs & Services → Library* → **Gmail API** → *Enable*. Nothing else.
3. **Google Auth Platform → Get started / Branding.**
   - App name: **Vidura**. An address for help and one for Google's own mails: people see the first one, so take one that is meant for it.
   - Home page `https://vidura-app.pages.dev`, privacy page `https://vidura-app.pages.dev/privacy.html`.
   - *Authorised domains*: `vidura-app.pages.dev`. **If it is refused, stop here and go on when `vidura.day` is ours.** Then `vidura.day` stands in all three places.
   - **No logo.** A logo starts a check of its own.
4. **Audience and data.**
   - *Audience*: **External**. Never *Personal*: that is for you alone and [cannot be changed later](https://support.google.com/cloud/answer/15549945).
   - *Data access → Add scopes*: only `https://www.googleapis.com/auth/gmail.readonly`. It stands under "restricted". No other, not even name or email.
   - *Audience → Publish app*, so that it says **In production**. In *Testing* the leave ends [after seven days](https://support.google.com/cloud/answer/15549945). When Google speaks of a check, **do not hand it in yet.**
5. **The web page's client.** *Clients → Create client* → **Web application**, name "Web page".
   - *Authorised redirect URIs*: `https://vidura-app.pages.dev/m`, exactly so, with no stroke at the end. Later also `https://vidura.day/m`.
   - *Authorised JavaScript origins*: leave empty.
   - It shows a **client secret. Leave it there.** Do not copy, download or send it. We do not use it.
   - **Send the lead the client id.** It ends in `.apps.googleusercontent.com` and is public.
6. **The app's client. It waits for the real signing key** (next section). *Clients → Create client* → **Android**, name "Android app".
   - *Package name*: `day.vidura.app`
   - *SHA-1*: from the real key. On the computer where it lies, and it asks for the key's password:

     ```sh
     keytool -list -v -keystore <your key file> -alias <its name> | grep SHA1
     ```

   - Nothing to send: Google knows the app by these two. Only say that it is there.

**Do not make:** an API key, a service account, a client of the kind "Desktop", or anything in Firebase. Firebase makes Android clients by itself and takes the app's name and key.

## The signing key comes first

- **There is no build today that could be used.** The test builds of three branches of this morning carry three different keys: each branch makes its own. A client that is tied to one of them works for that branch alone, and stops when the key is thrown away.
- **The test key is not a secret.** So it never goes into this project: a leave for real mail belongs to an app that only we can sign.
- **The real key** is made once by the owner, lies in two places, and goes into the GitHub environment `signing`, which has to be limited to `main` *before* that ([how](../apps/android/README.md#signing)). From then on `main` makes an app that can read mail.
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

**Google advises against this way for new web pages,** and I say it here so that nobody is surprised. The other two are worse for us: a script of Google's inside our page, which could read what stands there, or a secret on our server, through which every token would pass. I1 came to the same for sign-in (decision 140). `/m` is a page of its own, without the person's records, and the only one that may speak to Gmail. If Google closes this way, the button in the browser stops, and the app and the statements go on.

## Later

- **When the address changes** to `vidura.day`: step 3 and one more line in step 5. The app's client stays.
- **Before more than 100 people:** Google's check. It needs a domain of our own, a home page and a privacy page there, a film of how somebody says yes, and a yearly look by a lab that Google names. The whole takes months, so begin about three before. One of its rules is that the use must be on [Google's list](https://developers.google.com/workspace/workspace-api-user-data-developer-policy); money entries are not named there, so **a no is possible.** Statements do not depend on it.
- **A client nobody uses for six months is deleted,** and Google writes 30 days before. So the address in step 3 has to be read by somebody.
- **Never delete the project.** The app's name and key may stay taken, and the 100 begin again only in a new one.

## Not checked

- **The console itself.** Names and order of the buttons are from Google's help.
- **Whether `vidura-app.pages.dev` is taken as a domain.** It should be: `pages.dev` is on the public list of endings below which each name is its own. Google's page also says that the home page must lie on a domain that one has shown to own. I read that as a rule of the check, and not of step 4.
- **Whether Google lets "In production" be pressed** with this home page. If not: wait for `vidura.day`. Do not fall back on *Testing* for friends.
- **Whether the Android client works without a web client beside it.** Google's guide makes both, and says the second one is for a server, which we do not have. There is one here anyway.
- **Whether the app gets a new token in the background,** with no screen. Google says "without any user interaction"; it has to be tried on a phone.
- **Whether Google keeps the page's way open for new clients.** I found no date for its end.
- **That a checked project keeps the leaves people gave before.** I found nothing that says otherwise, and nothing that promises it.
