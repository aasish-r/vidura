# Your calendar in Vidura: what Google asks of us

By U2, 25 December 2026, for [issue 140](https://github.com/aasish-r/vidura/issues/140), from Google's and Android's own pages of that day. **I have not opened Google's console,** and no real calendar has been read. What could not be found stands at the end.

## In short

| | Android phone | Browser |
| --- | --- | --- |
| Whom Vidura asks | The phone: its own question, "Allow Vidura to access your calendar?" | Google, on Google's own page |
| What it can then read | Every calendar that is switched on in the phone's calendar app, also those of work or family | The calendars that the person owns. Vidura reads the main one |
| Google's check of our app | **None.** Nothing of Google is asked | **Yes:** the leave is *sensitive* |
| How many people before the check | No limit | **100 in the whole life of the project,** and each sees "Google hasn't verified this app" |
| Where it stands | Built, and connected to the row "Calendar" on "What Vidura reads" | Built and switched off ([decision 200](decisions/200-a-calendar-at-google-in-a-browser.md)) |

**So the phone goes first.** The owner and the lead have said yes to the browser; it waits for the security review and the owner's half hour in the console.

## The narrowest leave

| Leave | In Google's words | For us |
| --- | --- | --- |
| **`calendar.events.owned.readonly`** | "See the events on Google calendars you own" | **This one.** It reads, it cannot write, and it does not reach calendars that others share with the person |
| `calendar.events.freebusy` | "See the availability on Google calendars you have access to" | Narrower in what it tells: hours without a title. The day would say "Busy" five times. It would do for planning, and not for a day that a person reads |
| `calendar.events.readonly` | "View events on all your calendars" | Wider: also calendars of others |
| `calendar.readonly` | "See and download any calendar you can access using your Google Calendar" | Wider still |
| `calendar.app.created` | "Make secondary Google calendars, and see, create, change, and delete events on them" | **For writing, later:** Vidura's own calendar beside the others, and nothing else can be touched |

([The list](https://developers.google.com/identity/protocols/oauth2/scopes), and [what asking for events takes](https://developers.google.com/workspace/calendar/api/v3/reference/events/list).) It is one leave alone, so Google shows no boxes to tick: the person [approves or denies the whole](https://developers.google.com/identity/protocols/oauth2/resources/granular-permissions).

**Two steps** (the lead, 25 December): now only the first line. The last line is asked for later, at the first tap on "Put this in my calendar", and nothing else.

**The price of the narrowest one:** a work calendar that somebody else owns, or the family's that the partner made, is not read in a browser. The page has to say so.

## What Google checks, and how long it takes

- **Which kind.** Google names "reading events stored in Google Calendar" as its [example of a sensitive leave](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification). It is not *restricted*, as mail is, so [no yearly look by a lab](https://support.google.com/cloud/answer/13463073) is asked for.
- **What we hand in:** a home page and a privacy page on a domain that we have shown to be ours, why we need just this leave, and a film in English, unlisted on YouTube, that shows the whole way with Google's page in it.
- **How long:** Google's own pages differ. "[10 business days](https://support.google.com/cloud/answer/13463817)", not guaranteed; "[up to 10 days](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)"; and elsewhere that it "[might require several months](https://support.google.com/cloud/answer/7454865)", depending on the data. I would plan three weeks.
- **A leave that is added to a checked project** may be used at once, but until it is checked too, people see the warning page and the limit of 100 counts again ([Google](https://support.google.com/cloud/answer/13463817)).

## How many people before the check

| The project says | People | What they see |
| --- | --- | --- |
| *Testing* | 100, each written down by hand beforehand | A warning. The yes ends [after seven days](https://support.google.com/cloud/answer/15549945) |
| *In production*, unchecked | [100 in all](https://support.google.com/cloud/answer/15549945), "over the entire lifetime of the project, and it cannot be reset or changed" | "Google hasn't verified this app", then *Advanced* |
| *In production*, checked | No limit | Only Google's question |

For the first few people by invitation, the second line is enough. The third should be handed in as soon as the page works at `vidura.day`, because the warning frightens just those busy people whom we want.

## What Google's rules forbid

What is read may only serve what the person sees in the app; no advertising, no selling, no lending; no human reads it without being asked ([policy](https://developers.google.com/terms/api-services-user-data-policy)). It must never be used to make or improve a general model ([Google](https://support.google.com/cloud/answer/13463817)). Handing it on is allowed only for a feature the person uses and has agreed to.

**For us that means:** a title that goes to a model with the person's sentence is such a handing on. It needs its own words on "What leaves this device" and on the privacy page, and it happens only after the yes to the model. **So no title goes, from the phone or from Google** (the lead, 25 December). When an event clashes with a choice that is weighed, the model hears "something in their calendar", and the device puts the name into the finished sentence. A question about meetings alone is answered by the device. Only what the person writes themselves goes along as they wrote it.

## A project of its own at Google

There is one project for signing in, *Vidura sign-in*. The one for bank mail has its own check to pass and its own hundred people. The list of what to tap is in [calendar-try.md](calendar-try.md).

| Where | What happens |
| --- | --- |
| Into *Vidura sign-in* | Signing in has no warning page and no limit today. With a sensitive leave beside it, Google says that exhausting the 100 can "[cause Google sign-in to be disabled](https://support.google.com/cloud/answer/13463817)". And whoever stops the calendar [takes back everything given to that project](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) |
| **A project of its own, *Vidura calendar*** | Stopping ends only the calendar, it has its own 100, and it can be checked alone. **This one** (the lead, 25 December) |

It is a second *project* and no other *way*: the page goes to Google and back as it was built for bank mail.

## How the browser asks

The way that was built for bank mail and rests now: the whole page goes to Google and comes back to one address of ours with the leave behind the `#`, which no browser sends to a server. The leave lasts about an hour, is kept nowhere, and goes when the calendar is read. Google calls this way "[strongly discouraged](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow)" for new pages; the other two need either a secret on our server or Google's own script on our page. If Google ends it, the button in the browser stops, and the phone goes on.

**What follows for a person:** a browser reads when they tap, and not by itself. The page says when that was: "Read today at 09:40", with "Read again".

## Which hours are taken

[#143](https://github.com/aasish-r/vidura/issues/143) shows a plan before and after a new yes, so it needs the hours that are gone, day by day. An event is a happening like any other, so the plan sees it without a second list: the phone reads 90 days ahead, `strip` in `answers/rows.ts` gives the taken and the free part of a day, and a choice that is weighed names the clash. An event for a whole day, such as a birthday, takes no hours, because nobody can tell a birthday from a day off by its title. In a browser the same 90 days are asked for, and the last four weeks for the page of time (#186).

## Phone and browser together

The same meeting must not stand on the day twice. **Where a phone of the person reads the calendar, the browser does not offer Google:** its records come over by themselves, and it says "Read by your phone". What a browser had read goes as soon as a phone reads.

## Not found, or not checked

- **Whether `events.owned.readonly` reads the calendar called "primary".** The list of leaves for that request has it, and the main calendar is one's own; no page says it in one sentence. The first try with an invented account shows it.
- **Which kind each single leave is.** Google shows that in the console only.
- **Whether Google Play wants a declaration** for the phone's calendar. Its page on [permissions](https://support.google.com/googleplay/android-developer/answer/9888170) asks for a question at the right moment and a clear reason, and names no form for this one. We are not in the Play Store.
- **Whether a second project gets its own 100.** Google ties the number to "the project" and says no more.
