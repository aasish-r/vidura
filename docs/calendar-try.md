# Trying your Google calendar for the first time

For the owner. About twenty minutes, at a computer. Names of buttons are from Google's help pages of 27 December 2026; I have not been in Google's console myself, so one may read a little differently.

## What you tap at Google

Use an account of yours that will stay, with two-step sign-in on. Nothing here costs money. If Google asks about billing, say no.

1. **Make a project of its own.** [console.cloud.google.com](https://console.cloud.google.com) → *Menu → IAM & Admin → Create a Project* → name **Vidura calendar** → *Create*. Do not take the one for mail or for signing in: whoever stops the calendar would stop those too.
2. **Look at the top of the page:** *Vidura calendar* must stand there from now on.
3. **Switch the calendar on.** *Menu → APIs & Services → Library* → **Google Calendar API** → *Enable*.
4. **Who asks.** *Menu → Google Auth platform → Get started*:
   - App name **Vidura**, and an address for help that people may see
   - Audience **External**
   - an address where Google can write to you
   - the tick under Google's rules, *Continue*, *Create*
5. **Branding:** home page `https://vidura.day`, privacy page `https://vidura.day/privacy`, authorised domain `vidura.day`. *Save*. **No logo:** a logo starts Google's check.
6. **Data Access → Add or remove scopes → Manually add scopes:** put in this one line and nothing else, then *Update* and *Save*:

   ```
   https://www.googleapis.com/auth/calendar.events.owned.readonly
   ```

7. **Clients → Create client → Web application,** name **Web page**. Under *Authorized redirect URIs*, *Add URI*, exactly so, with no stroke at the end:

   ```
   https://vidura.day/calendar
   ```

   Leave *Authorized JavaScript origins* empty. *Create*.
8. **Copy the Client ID.** It ends in `.apps.googleusercontent.com`. It is no secret. **Leave the client secret where it is:** we do not use it, so do not copy or send it.
9. **Audience → Publish app,** so that it says **In production**. If Google offers a check ("verification"), do not begin it yet.
10. **Send the lead the Client ID.** Until it is put in, nothing changes for anybody.

## What the lead does

1. Put the id into `apps/front/google.json`: `{ "calendar": "<the id>", "for": "try" }`. `front.test.ts` says today that it is empty; that line changes with it.
2. Put that version online as usual.
3. `curl -sI https://vidura.day/calendar | grep -i content-security` has to name `www.googleapis.com` once, and the same for `https://vidura.day/` must not.

With `"for": "try"` nobody is offered anything. Only a browser that has once opened the address below is.

## Your try

**Since 27 December 2026 it is offered to everybody in a browser** (`"for": "all"`), so step 1 is now: open *What Vidura reads* on `https://vidura.day`.

**Before:** in your Google calendar have one event tomorrow, one that lasts a whole day, and, if you can, one invitation that you have not answered.

| | You do | What should happen |
| --- | --- | --- |
| 1 | Open `https://vidura.day/calendar#try` in Chrome or Safari on a computer | "You can try your Google calendar in this browser now." |
| 2 | *Connect*, read what is said, *Go on to Google* | Google's page asks which account |
| 3 | Google says that it has not verified this app: *Advanced*, then go on to `vidura.day` | One question: to see the events on calendars you own |
| 4 | *Allow*, or *Continue* | Back in Vidura: "... events from your calendar." |
| 5 | Open tomorrow, and the week | The events stand there with a line at their side. The invitation you did not answer is **not** there |
| 6 | Say "What do I have tomorrow?" | The same events, answered on the device |
| 7 | Change something in Google's calendar, then *Read again* | The change is there |
| 8 | *Stop reading it* | All of it is gone, and "Google has taken the leave back" |

Whether step 7 asks for a yes again is one of the things we want to know.

## If it says something else

| You see | What it means | Who |
| --- | --- | --- |
| At Google: `redirect_uri_mismatch` | The address in step 7 of the first list differs by a letter or a stroke, or is not known yet. Google says it can take five minutes to a few hours | You |
| At Google: the app is blocked, or only for testers | *Publish app* was not pressed, or your account is one of work or school that forbids it | You |
| "... with the number 403" | The Calendar API is not switched on in this project (step 3), or it was a few minutes ago | You |
| "... with the number 404" | This leave does not open your main calendar. We could not find out beforehand | U2 |
| "Google gave me something else than I had asked for" | Another line stands in step 6, or none | You, then U2 |
| "Somebody sent you here with an answer I did not ask for" | More than ten minutes went by at Google, or it came back in another window. Tap *Connect* again | You |
| Step 1 shows the usual page and no such line | The version with the id is not online yet | The lead |

Tell us the number or the line, and nothing out of your calendar. Pictures of the page show your events, so please send none.

## Good to know

- **A hundred people in all** can say yes before Google has checked the project, over its whole life, and nobody gets a place back. So please try with one or two accounts.
- **A client that nobody uses for six months is deleted.** Google writes 30 days before.
- **On an iPhone from the home screen** the way to Google and back may open in another window. Nobody has tried it. Begin on a computer.
- **Offered to everybody** since 27 December 2026. Before more than the hundred come, the project is handed in for Google's check ([calendar.md](calendar.md)).
