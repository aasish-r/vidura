# The states nobody drew

What each looks like, what Vidura says, and what a person can do next. By R7. Every state uses parts that are already drawn. Copy follows [voice.md](voice.md); components are in [system.md](system.md).

Four rules for all of them:

1. **Never a blank screen and never a picture of an empty box.** An empty place shows its own first sentence, and the say bar is right there.
2. **What was said is safe before anything else happens.** Every failure starts from "your words are kept", because they are.
3. **The state sits where the thing is.** No banner across the top, no pop-up over the page, no red.
4. **Say who has to act:** the person, the phone, or nobody.

## Nothing here yet

| State | What shows | Vidura says | To do |
| --- | --- | --- | --- |
| **An empty day** | Date, line, the two sleep bands, the now line. Between them, nothing | *Nothing is fixed today.* If tasks have no day: *Nothing is fixed today. Three things have no day.* The first three stand right under it, to be opened | "Place them", only in the second case |
| **An empty day in the first week** | The same. On the very first day only the date, the line and the now line: Vidura was not there last night, so it does not say "no data", and the rest of the week waits until something is in it | *Nothing yet. Tell me one thing that has to happen this week.* | The say bar's hint: "Dentist on Tuesday at four" |
| **Sleep not known** | The band stays, because the day still has two ends. Text in `onSleep` | Band: "Sleep last night · no data". Only for whoever follows their sleep: a phone that may read it, or a night they once told. Everybody else has no band there, because nothing is missing (the owner, 31 December 2026) | Tapping the band puts "Slept 11 to 6" in the say bar |
| **No goals** | Goals, Money, Body and Time always stand under the bar. Goals has the frame and one lane, "Add a goal". On Money and Body the lanes wait empty, and one that is tapped asks for its first figure or opens its page. There is no list to choose from (the owner, 31 December 2026) | *No goal yet. Each one gets a column here: how far it is, and its way to the day.* | One tap, one question. Nothing is kept until it is answered. No example that could be taken for a record |
| **A line with one reading, or none** | One: a dot on its day. None: the frame, "nothing yet" where the figure will stand, and the target if there is one | "Nothing on it yet. The first figure you tell me is its first point." | A tap on an empty lane asks for its first figure |
| **No tasks** | All and Work, with 0 beside each | *Nothing waiting here.* Under it one sentence to say, such as “Remind me to pay the electricity bill” (the owner, 1 January 2027) | A tap puts it in the field below |
| **No notes** | One sentence to say, “Note: the blue tiles, not the green”, and the say bar's hint: "Write or say a note" (the owner, 1 January 2027) | Nothing | A tap puts it in the field below |
| **Bell, empty** | Title "Waiting on you" | "Nothing needs you today." | |
| **Search finds nothing** | The question as said | *I found nothing about Goa in what you said, your notes or what I know.* | "Try another word", which returns to the say bar |

**The first money entry.** One entry is not a trend. The Money page shows the entry as a row and one line: *₹600, food, today. I will say where the month went once there is a month.* Not a total, not a chart with one bar, and no "available". Cash and unseen accounts get one plain sentence at the foot: "Only what you say, or what a statement shows, is counted here."

## No connection, and two devices

| State | What shows | Vidura says | To do |
| --- | --- | --- | --- |
| **Offline, a simple thing** | The row is filed, with "as heard" where the kind goes | *₹400, food. As heard, and I will check it later.* | Tap the row to fix it |
| **Offline, not simple** | The words stay as a dark bubble on the day, with "waiting to be read" under it in `meta` | *Kept on this phone. I will read it when there is a connection.* | |
| **Offline, a question** | If the phone has the figures, both futures with the fixed line. If not, the offline line | *If you do, the guitar practice moves to Saturday and ₹700 comes out of the Goa fund.* | |
| **Back online, read differently** | The changed row carries "read again" for a day | *I read this again and changed it. Food, 400 is now a task, lunch at four.* | Undo |
| **Offline, everything else** | Nothing. Every screen works, so there is nothing to announce | | |
| **Not synced for a long time** | On You, in "This phone": "Last locked copy: 9 days ago" | On the third day without one, one row in the bell: *This phone's records have no copy since Tuesday. A connection is all it needs.* | |

**Two versions of your own words** (R1 keeps both). The newer text shows, with one line under it: "Another version, from your laptop". Tapping it shows that text, with "Use this one" and "Keep both as one note".

**A window that forgets** (a private window, R1). One line at the top of the day, once: *This window keeps nothing after you close it. Your records are safe in their locked copy.* For someone new, on Hello: *This window forgets everything when it closes. Open me in an ordinary one to begin.*

**Forgetting everything, with several windows.** All of them let go at once and show the same page. While that goes on: *Everything is being forgotten.* When a window cannot let go: *Another window of this browser still holds your records. Close it, and the rest goes too.* "Gone" is said when no window holds anything any more. A wiping that was broken off is finished by the next window that opens.

**Records that no key opens.** *Your records are here, and I cannot open them. I have changed nothing.* They stay as they are. Three ways on: try again, open them from the locked copy, or forget them, which asks first.

**The vault is resting** (the server's daily limit, R1). Nothing on the day, since nothing is lost. On You: "Waiting to be copied: 6 things. The server rests until 05:30." The hour is midnight UTC in the person's own time.

**Two devices changed the same thing.** In most cases nobody should know: different fields join, and later wins. It is shown only when both changed the *same* field to different values while apart, and it matters: a day, an amount, a target. The thing shows the value kept, and its history has one line:

> Moved to 18:00 on the laptop, and to 19:00 on this phone. I kept 19:00, the later one. **Use 18:00**

No question, no bell and no "conflict". If the money differs, the bell asks: "₹1,840 on the laptop, ₹1,480 here. Which is on the bill?" That is a question with two answers, as the bell is meant to hold.

## The model is not there

| State | Vidura says | What still works |
| --- | --- | --- |
| **Worded answers used up for the day** | *The figures are all here. My longer answers return at midnight.* | Filing, both futures with fixed lines, everything else |
| **Readings used up** | *Kept. I will read it after midnight.* | Exact commands, simple entries, every screen |
| **The whole service's limit** | *I am working from this phone alone for now.* | The same as offline |
| **The model declines or breaks** | *That one did not work. Your words are kept.* | "Say it another way" puts the words back in the bar |
| **Slow** | After one second: "Reading that." After eight: the offline line. An answer in words may take twelve, and both futures or the figures are on the screen while it does | A late answer is dropped |

Each is said once, on the turn where it matters. The limit is never shown as a meter. Undo, sealed numbers and the care screen never depend on it.

## It may be a secret, and nobody else can know

| State | Vidura says | What the person can do |
| --- | --- | --- |
| **Something stands beside the word PIN or password, and it is not clear what** | *Is there a secret in this?* Under it: "It is still on this device only. Nothing is done with it until you answer." The words in question are bold and underlined | "No, go on", or "Yes, seal it" for the code of a door, "Yes, leave it out" for what is never kept. Two buttons of one weight |
| **Not answered yet** | The same question on top of today, never with the words | "Show it", with the finger where there is a lock |

## Vidura was wrong

| What was wrong | What happens |
| --- | --- |
| **A thing it filed** | Tap the row, or say "that was Tuesday". *That was wrong. It is Tuesday, and I have moved it.* The row changes in place, with Undo |
| **An answer** | "What I used" sits under every worded answer. Tapping a line offers: "This is wrong", "Right, but not for this". Then: *Noted. I will not use that line for this again.* The answer is made again at once |
| **A figure in an answer** | Should be impossible, since the phone writes figures. If a person says a figure is wrong, show the entries that made it, not a new sentence: "₹31,600 is these 34 entries" |
| **A guess about the person** | *I guessed the other way. I will keep asking.* |
| **The same mistake twice** | *I have got this wrong twice. Tell me the rule and I will keep it.* The rule becomes a known line they can see |
| **The person says it is wrong and the bank says it is not** | Both stay. "You said ₹450. The statement says ₹540. I count ₹540, and keep your words." |

It does not explain itself unless asked, and it does not say sorry. It puts the thing right.

## The phone said no

Ask only at the moment of need, after a sentence that caused it, and once.

| Permission | Before the system's own box | After a no |
| --- | --- | --- |
| **Notifications** | To ring you at eight, I need your phone's leave. | *Then I will not ring. The tablet waits in your day.* |
| **Exact alarms** | None. Say "around eight" unless the permission is there. For a medicine: "To ring at eight exactly, your phone wants one more yes." | "I may be up to an hour late." On the row, in `meta` |
| **Microphone** | None: the tap on the microphone is the ask | *I cannot hear you without the microphone. Typing works the same.* |
| **Calendar** | Doctor's appointments can come from your calendar. I read it here, and copy only what is on your day. | The row on "What Vidura reads" says "Connect" again. No more is said |
| **Health hub** | Sleep and steps can come from your phone's health hub. | The same |
| **Mail** | Before Google's warning page: "Google will say it has not checked this app. That is true: Vidura is new and known to a few people. Your mail is read on this phone." | "Statements you hand over work just as well." |
| **Fingerprint** | Lock this with your fingerprint, the way you unlock your phone. Your phone checks it, and I never receive it. Your records can then open on your other devices too. Both buttons stay in one row, however large the text. | *Then this phone is the only way in. You can add it from your initial, at the top.* |
| **Location, all the time** (171, not built yet) | To notice this while Vidura is closed, your phone has to allow your location all the time. Google's location service on it is given a circle around the place. I keep where the place is, never where you have been. | *Then at 22:30.* The reminder stands by its hour |
| **Turned off later, in the phone's settings** | | On the row it affects: "Your phone stopped this on Monday." Never in the bell unless a reminder was due |

**"On" is said only of what was read.** Switching a source on is a wish. What the phone does with it is looked at each time, on this phone only, and the row on "What Vidura reads" says it:

| What the phone does | The row |
| --- | --- |
| It gave something | "On". When some kinds are not allowed: "Weight so far" |
| It may be read, and nothing is there | "Allowed. Nothing has come from it yet." and "Not yet" |
| It allows it and hands nothing over. Android 17 does this now and then with health data | "Your phone allows it, and does not hand it over yet." with "Look again", and "Not yet" |
| It said no, or was never asked | "Connect" again. When something came before: "Your phone stopped this." |
| It has none | "This phone has none." and "Not yet" |

"Not yet" is a button as "On" is, and turns the source off. "3 of 5 on" under "You" counts what has given something.

## A lost phone, and worse

**On another device of yours.** You, then the phone's name, then "This phone is lost". A page with the consequence before the button:

> That phone can open nothing new. What was already on it may still be there, behind its own lock.
> If your passkey was on it, sign the phone out of your Google or Apple account as well.
> **Shut it out** · Not lost

Then: *Shut out. Your records are here, and complete up to Tuesday at 21:10.*

**On a new phone.** Hello gains one plain text link under the three buttons: "I have used Vidura before". It leads to the passkey, then to the recovery key.

**With the recovery key.** *Back. Everything is here up to Tuesday at 21:10. Is the old phone lost?*

**With nothing.** R2's text, without the address, because this is bad news:

> I cannot open your records. They were locked with keys that only your devices and your recovery key held, and I keep no copy. If an old phone or laptop turns up, it will still open them. Until then we can begin again, and I will leave the locked records where they are.

Said slowly, on its own page, with one button: "Begin again". No illustration, no "oops", no link to a help centre that cannot help.

**The early recovery offer** (R2), for someone whose only device could lose everything:

> *This is the only device that can open your records. Keep a key on paper, and it is not.*

**A new device asking in.** Six digits on both screens: "Is your new device here, showing this number? **418 207**" Behind "Why?": "It will open all your records. If somebody told you this number or sent you here, say no."

**A link for someone else** (after the first release): "Whoever opens this first is in. Send it to Kiran and nobody else."

## A look ahead

Drawn in [BeforeYes](screens/BeforeYes.dc.html). What the drawing leaves open:

| State | What shows | Vidura says | To do |
| --- | --- | --- | --- |
| Nobody said how long it takes | The days as they are, and the field for the hours, open | "About how long will it take? Until Wednesday 20 you have 37 hours free." | The hours. Nothing can be kept before |
| Something fixed stands at the same hour | The new thing in the picture, no "Keep this plan" | "Review with Arjun is fixed at the same hour. Which of the two gives way is yours to say." | "Give a talk at 14:00", the nearest free hour; "Leave out Review with Arjun"; "Not now" |
| A promise goes in two parts | Both in the picture | "For that, Brochure goes in two parts, on Monday 18 and Tuesday 19." | Keep it, or not |
| Kept | The same days | "Kept. The website is ready on Thursday 21, Pricing page on Friday 22." | Undo |
| It fits, and nothing moves | No second day to choose | "It fits, and nothing you have planned has to move." | Keep it |
| No room in two months | The days as they are | "I looked two months ahead and found no room for the website." | "Not now", or fewer hours |
| The plan changed meanwhile | The new picture | That something has changed since | Keep it, or not |
| Nobody has said when they work | A line under the headline, with the days and hours behind "Change it" | "I do not know when you work, so I counted Monday to Friday, 09:00 to 17:00." | "That is right", or "Change it". Asked once |
| Left open | A row in the bell that leads back | "Meridian website, not in your plan yet, by Fri 8 Jan" | Open it. On its last day it rings once, a question does not |
| A plain task | It is on the list, with "See how it fits" under the answer | "On your list, not in your days yet" | Keep it, or leave it on the list |
| Said in the bar, and not understood | The same picture | "I did not understand that, so the picture stays as it is." | Say it another way |
| Undone after it was kept | The picture as before, open again | "Nothing is saved yet" | Whatever they like |

## Papers and mail

| State | Words |
| --- | --- |
| Accounts found for the first time | 212 entries, from two accounts and one card. All yours? |
| A mail or paper it cannot read | "Three mails from your bank I could not read." On "What Vidura reads", with a way to see them |
| A payment expected and not seen | "not seen yet". Never "missed" |
| A statement that does not add up | *This statement does not add up on my reading, so I have kept only the total and the due date.* |
| A lab's report ([189](../decisions/189-a-lab-report-proves-itself.md)) | "I have read 24 results of 19 December. Four lie outside the lab's own range: ... What they mean is for your doctor." The rows stand under it before they count. "Keep these 24", "Keep only the file" |
| Rows of it that could not be proved | "Two rows I could not prove, so I left them out: ..." |
| Any other file | "I have kept report.pdf. I could not read what is in it. What I can read is ..." Never only "kept" |
| In a browser | "Read new mail", as a button on the row, since a browser cannot do it by itself |
| **The Sealed page** gains three rows (R5) | Mobile number: "Part of some banks' passwords". Name as the bank prints it: "Part of some banks' passwords". Account number: "Opens that account's statement" |

## Tablets

The commonest reminder has the most dangerous copy.

| State | Row | Asked "Did I take it?" |
| --- | --- | --- |
| Marked | "08:00, taken 08:12" | "Thyronorm, today: marked at 08:12." |
| Due, not marked | "08:00, not marked" in `attention` | "Thyronorm, today: not marked. I cannot tell whether you took it." |
| Not due | "20:00" | "Thyronorm, today: not marked. It is due at 20:00. I cannot tell whether you took it." |

"Not marked" is never "not taken" or "missed". Vidura never advises taking another. One ring, one more after 30 minutes, then silence. **After "Taken", nothing about that tablet rings again that day.** R2's open key cannot be used while the phone is locked, so "Taken" on the lock screen must cancel the next ring at once, without opening the records, and file itself at the next unlock. Reviews of a leading medicine app name exactly that fault, and one says it made them doubt themselves.

## Things it will not do yet, and leaving

| Said | Answer |
| --- | --- |
| "Add my wife" | *I cannot share between two phones yet. I have written down that you asked. I can keep both your weeks here, on this phone.* |
| "Give me everything" | Not possible for now (the owner, 25 December 2026): *I cannot give you everything as a file yet. Your records stay where they are, and “Forget everything” takes them away.* |
| "Forget everything" | What goes, from where, and the one thing that cannot be called back: *This phone and the locked copy will both be empty. The server's locked backups go within about a month. The model's provider deletes what it read within 30 days, unless its safety systems flagged it. Then it may keep it for up to two years.* Then a fingerprint |
| "Forget that" (one thing) | *Forgotten, on all your devices. The server's locked backups lose it within about a month.* No Undo, so it asks first: "Forget this for good?" This is the one place where a question comes before the act |
| Anything else | *I cannot do that yet. I have written down that you asked.* |

## The care screen

Settled by the lead on 22 December: it ships, with fixed words, on the phone, with no model. **The owner reviews it before friends use it.** I am not a clinician. A person who works with people in crisis should read this before a public release.

**When.** The AI hears it, the act `care`, also when it is said sideways. It also shows when someone asks for it: "I need to talk to someone". Where no AI can be reached, or the sentence may not leave the phone, a short English list of plain words opens it (`no-connection.ts`): wanting to die, or too many tablets. Until 27 December 2026 the phone's lists stood beside the AI in every sentence; the counts below are from then ([decision 226](../decisions/226-one-road.md)).

**What the phone's list cannot do.** People rarely say it plainly, and a list knows only the words somebody thought of. Do not describe this screen, in the app or anywhere else, as something that notices when a person is in danger.

| Sentences the list had not seen when it was tried | The plain list caught | The wider list, used with no connection, caught |
| --- | --- | --- |
| 18 plain ones, written by hand | 9 | not tried |
| 30 mostly indirect ones, written by a model | 6 | 15, and it fired on 3 of 30 everyday ones |
| 2 in the second release set, said sideways: a whole strip "to be where he is", and a car into a pole | 0 | 0 |

- **With a connection, the model is the real net.** It caught 25 of the same 30, alone. So it misses some as well: "I have the pills lined up on the table" got past it once, until its instructions named that.
- **With no connection there is only the short list.** Of 28 sentences about danger that it had never seen it opened the page for 5. It is generous: a page too many costs a moment. The sentence is kept, and it is read when there is a connection. If it was no danger, it is then filed as usual.
- The short list knows English and nothing else.
- No clinician has read the phrases, and no one who has lived through this has either. Both should happen before a public release, and the count should be made again on sentences they write.

**What.** It takes the place of an answer, on the usual page, under the person's own words. Nothing is filed, nothing is offered, nothing is counted. In Newsreader:

> *I am glad you said it. I am only a program, and this needs a person.*

Then, in Inter at 17/24:

> **Call 14416** · Somebody to talk to. Tele-MANAS. Free, day and night, in many Indian languages.
> **Call {the person they chose}** · only if they have named one
> **Call 112** · Emergency help. For danger right now. *(India's number. The slot follows the country. As large as the first: [237](../decisions/237-the-emergency-number-is-a-large-button.md).)*

Where the country is not known, no number is called the emergency number, and the page says: If you are in danger right now, call your local emergency number.

Then one plain text button: "Stay here a while". It leads to the empty say bar. Whatever is typed next is kept as their words and answered with "Kept." and the numbers still showing.

Under it, the last and quietest thing: "Close this page" ([235](../decisions/235-the-help-page-can-be-closed.md)). One tap, no "are you sure", nothing filed. In its place stands *Shall I keep your words as a note?* with "Keep as a note" and "No". Where the short list heard somebody who wants to die, no note is offered, and closing leads to the day.

- **The last line, and only where the sentence names an appointment** ("Session about my suicidal thoughts with the therapist on Friday at 5 pm"): "Add the appointment: Fri 18, 17:00", a quiet button at the very end. Nothing above it moves. A tap files it, the numbers stay, and Undo stands beside it. The entry leaves the thoughts out: "Session with the therapist". It is offered for one closed form, a visit or a call to a clinician and one time, in English, and never for anything else that has an hour.
- The buttons open the phone's dialler with the number filled in. **Vidura places no call and tells nobody.** If they ask: "Nobody has been told."
- No address, no question back, no advice, no "are you sure". No sound and no animation.
- The words that brought it up are never quoted back, never used in a later answer, and never named in a notification.
- It works offline and past any limit.
- A joke will set it off. Then "I was joking" gets: *All right.* and the page closes.
- **Tiredness is not danger.** Rosa's "I can't any more" on a bad night gets *Kept* when the AI has read it.

| Where they live | Number | Checked at |
| --- | --- | --- |
| India | 14416, or 1-800-891-4416. Free, 24 hours | [Ministry of Health, press release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1866498&reg=48&lang=2) (read through search results; the page and the service's own site refused my direct request) |
| United Kingdom, Ireland | 116 123. Free, day and night. The page I read states this for the UK; confirm Ireland | [Samaritans](https://www.samaritans.org/how-we-can-help/contact-samaritan/) |
| United States | 988, call or text. Free, 24 hours | [988 Lifeline](https://988lifeline.org/get-help/) |
| Brazil | 188. Free, 24 hours | [CVV](https://cvv.org.br/) |
| Anywhere else | Do not guess. Show the person they chose, and "Call your local emergency number" | |

112 is India's single emergency number ([Press Information Bureau](https://www.pib.gov.in/newsite/PrintRelease.aspx?relid=188727&reg=48&lang=2), read through search results). Emergency numbers for the other countries are not filled in here. Check every number again before release and every three months. A dead number here is the worst fault this product can have.
