# 170 · Bank mail is read on the device, and counts only when it is plain

Holds in part: how a mail is understood stands in [266](266-a-payment-is-proven-and-not-the-whole-mail.md), instead of the two strict rules of point 3. The Android app reads mail too, by Google's own sheet, see [247](247-the-app-signs-in-through-the-browser-and-reads-mail.md).

23 December 2026 · team P1 · [issue 78](https://github.com/aasish-r/vidura/issues/78) · the code is in `packages/money/src/{signed,posts,alert,gmail,gmail-pace,mail,mail-file,plain-words}.ts`, `packages/engine/src/bank-mail.ts`, `apps/web/src/mail.ts` and `apps/android/.../Mail.kt`

**Switched on in the browser** on 27 December 2026, by the owner: `mail` in `apps/front/google.json` holds the client id. It begins only when a person taps *Connect* and says yes at Google. **In the phone app** since 31 December ([247](247-the-app-signs-in-through-the-browser-and-reads-mail.md)): the way in left the app's client free for it. No real mailbox had been read when it was switched on.

**Choice.** With `gmail.readonly`, and only where there is a client id (`apps/front/google.json`) and at the one address Google comes back to, `vidura.day`. The page learns both from its own head. At any other address of ours nothing is offered, and one line leads there. The rules are written once, in TypeScript, and say what to ask Gmail next. The page or Kotlin fetches it. On the phone the rules run in Android's background engine, without network and files. In a browser the whole page goes to Google and comes back to `/m`, the one address that may speak to Gmail; afterwards the app is loaded afresh.

1. **Who sent it:** the domain whose signature Google checked, on our own list (`posts.ts`), and written to this mailbox. The name and the address a mail shows count for nothing. `google.com` and `amazon.in` are not on the list, because there strangers have words of their own signed.
2. **What is opened:** first the sender, the recipient and the subject. Only a mail that passes 1, and whose subject does not speak of a code, a password or signing in, is opened.
3. **What it says:** one sum that nothing else in the mail explains away, a word for how money moved on the person's own side, one day. **A mail that is not plain is unread:** money that went and came again, a correction, a cheque that is not cleared, two sums, two days. Unread ones are counted and said. Two things make it strict: **every word must be known** (`plain-words.ts`), so one word nobody foresaw leaves the mail unread; and **the direction must stand beside the person's own account** ("debited from your account", "you spent"), so "credited to the account of your beneficiary" is not income.
4. **What it writes:** one reading is one change. An account nobody has confirmed is asked about first. What a payment app tells never makes an entry; it is one more witness to the bank's.
5. **What is kept:** the entry, the id of the mail and one sentence, in the records. On the device also the ids of the mails looked at and, since 2 January 2027 (the owner), the address of the mailbox, so that "Open the mail" asks that account. It is in no record, no log and nothing that goes to the AI, and it goes when mail is stopped. Opening one mail is the last chapter.

   Held by: `packages/engine/test/mail-beside.test.ts` "opening a mail names the mailbox"

6. **How far back:** the first reading takes the last 90 days, so that nobody waits for it. The rest of a year is read only when somebody asks for it, on Money or under "What Vidura reads" ([issue 186](https://github.com/aasish-r/vidura/issues/186)). It goes in stretches of 90 days, the newest first. Each is filed as one change when it is read, so a break loses nothing, and the next time goes on from there. Of the past only payments count: a bill from last spring is no news. While more than 500 payments wait for an answer about their account, it stops. Afterwards its row under "What Vidura reads" says from when to when, with the way to take it out ([256](256-take-out-stands-only-in-the-settings.md)); what the person changed stays. The phone's app does the same.

7. **How fast** (31 December 2026): see "Read to the end" below.

**No mail goes to a model.** The research (R5) planned that for wordings nobody has seen. The rules read by meaning and not by a form for each bank, so for now an unknown wording is unread.

## Weighed

- *A pattern for each bank and wording* (as it was built before). Exact for what is known, blind for the rest, and all of it hearsay until a real mail matched.
- *A model that points at words in the mail.* Reads more. But text of mails would leave the device.
- *Reading by what must be proved (chosen).* Works for a bank nobody has looked at. The price is mails left unread.
- *Google's own script in our page*, or *a secret on our server*, for the leave in a browser. The first can read what stands in our page, the second sees every token. Google advises against the way we take ([google.md](../google.md)).

## Read to the end (31 December 2026)

**What happened.** In the owner's browser a reading stopped after 97 opened mails. Google had begun to refuse after some 20 seconds, each time with *rateLimitExceeded*, and Vidura gave up within a minute. [Google's page](https://developers.google.com/workspace/gmail/api/reference/quota) gives one person 6,000 units a minute in one project; the head of a mail costs 20 and a whole mail 60.

**Choice.**

- **The reader keeps its own pace** (`gmail-pace.ts`): at most 5,000 units in any 61 seconds and 4,500 over a long reading, so about 56 bank mails a minute. The first few mails do not wait. Another device may read at the same time; whoever is refused halves its pace and waits a minute and a random part of ten seconds, two minutes the next time. After four refusals in a row it stops.
- **A no is told by Google's word for it.** Too fast is waited out. 401, or a 403 of any other kind, ends the reading at once. A 403 without a word is waited out twice. A broken line and an error of Google's are waited out for some four minutes.
- **One mail that does not come stops no other.** It is asked for again in the next reading, and if it fails again it is counted as unread.
- **It is filed in pieces of 50 mails**, newest first, each before more is asked, so closing the page loses a minute at most. All pieces are one reading: said once, and one Undo takes all of them back. "Up to when was read" moves only at the very end.
- **The page still lives 15 minutes at most.** The reading ends by itself after 14, says that it is not the end, and the next one goes on from there. On the phone it is 8, because Android ends work in the background after 10.
- **The other pages can be used meanwhile.** The end loads the page afresh, because only that takes its right to speak to Google away. It waits until nobody writes or speaks and nothing was touched for 20 seconds, within the 15 minutes, and comes back to the same page.
- **Why it stopped is kept in the log of our mistakes on the device**: a kind, counts, statuses, and Google's word if it is on our list. Never an address, an id, a subject or a sum. It is sent nowhere.

**On a clock of the test, with invented mails:** 400 mails 6.9 minutes, 1,000 mails 17.6, so two readings. No refusal, whether a minute is any 60 seconds, a minute of the clock or refilled steadily.

**Weighed.** *Opening a mail without looking at its head first* would save a quarter of the units and is not done: rule 2 is a promise. *Whole conversations in one question* may cost less, but would open mails that nobody has proved. *Going up to the limit* saves a minute in ten and leaves nothing for a second device. *Keeping the leave, so that it goes on without the page* needs a wider leave or our server.

**The four questions.** Nothing new can be read, and nothing more leaves the device. Of a refusal the device now looks at one word. When the pace fails, Google refuses and the reading waits. When the log's list fails, a word of Google's would stand on the person's own device.

Held by: `packages/money/test/mail-pace.test.ts` "400 mails are read to the end below Google's limit"
Held by: `packages/money/test/mail-pace.test.ts` "a real no ends it at once"
Held by: `packages/money/test/mail-pace.test.ts` "the line for the log holds"
Held by: `packages/engine/test/bank-mail.test.ts` "a long reading in pieces"
Held by: `packages/engine/test/bank-mail.test.ts` "the page is closed in the middle"
Held by: `apps/android/test/mail.test.ts` "step by step as Kotlin goes"

## Where it stands is said on the page of money (1 January 2027)

The owner: "the mail reading should be shown on the money screen so that users know what they have to do to get this data. Also progress of reading mail should be shown on money screen".

**Choice.** One card, first on the page and always there, wherever mail can be read: what it brings and how to connect it, how far a reading is, why it stopped and one tap to go on, when it was last read and how much was found, or that this app cannot read mail and what works in its place. It took the place of two questions that stood there before.

- **One source.** `MailNow` in the engine says how it stands, `parts/mail.tsx` holds what can be done. The row under "What Vidura reads" and the card only draw it.
- **Google's page leads back to where it was begun,** to one of two places. What the page kept is never followed anywhere else.
- **"Not now" is asked once.** One line stays. Whoever stopped mail is not asked either.
- **The phone counts only what it has handed over,** a piece of 50 mails at a time. Before the first piece the card says that it reads, and no number. What Kotlin knows in between would need a new way from the phone to the page.
- **An app that Google does not know for mail** is asked before anybody is led to Google, and only at a tap. It cannot tell that from a phone without Google, and says so.
- **Why a reading stopped is kept on the device,** one word of a fixed list, beside the day on which it stopped.
- **`reading` in `apps/web/src/mail-said.ts`** says that mail is being read in this window. Nothing may load the page afresh while it is true.

**The four questions.** Nothing new can be read, and nothing more leaves the device. Google is asked for nothing new; the phone asks it a moment earlier whether the app may read mail, and only after a tap. When the word for a stop is missing, the card says that it has not come to the end.

Held by: `apps/web/e2e/mail-money.spec.ts` "from an empty page of money to the first payment"
Held by: `apps/web/e2e/mail-money.spec.ts` "says so at the first tap"
Held by: `apps/web/e2e/mail-money.spec.ts` "the phone reads by itself"
Held by: `packages/engine/test/bank-mail.test.ts` "the row says how far a reading is"

## Why there is no leave (1 January 2027)

A new phone said "Google no longer lets me read it. That happens after a new password, for one." Nobody had said yes to mail on that phone, and no password was new. "Mail" is one switch for all devices, and a leave is one phone's own. The app took "switched on, and no leave" for an end. After it the button only looked at the mailbox again, so nothing on the page led to Google.

**Choice.** An end is only said where there was a leave on this phone. The phone remembers that it had one (one yes or no beside its other settings, gone when mail is stopped), and hands the engine `ended` or `none`.

| What is so | What is said | What is offered |
| --- | --- | --- |
| Never given on this phone, or given back | "Not connected on this phone yet", and that Google asks once | Connect |
| A real end | "Google no longer lets me read it here", with a new password as one possible reason | Connect |
| No line, or no answer from Google | That it could not be read just now | Read on, or Connect |
| A leave that ran out in the middle, or a mailbox closed to apps | That one reason | Read on |
| Google's page shut, or a no: the phone cannot tell them apart | That it was closed without a yes | Connect |
| The box for mail was not ticked | That | Connect |
| Google does not know this app | That this app cannot read mail | The browser, a statement |

- **A leave that is found to be over is asked for once more** before anything is said of it. Google's library may have kept an old one, for example after the app was moved to another project.
- **It is each device's own matter.** Nothing of it is a record, so no other device hears of it, and mail stays on for them.
- **A wrong end that stands already comes right by itself:** one on a device where nothing was ever read is taken for "never given", on the page and in "What went wrong?".
- **One thing is said at a time.** A new yes or a new reading takes away what was said of the one before. After a stop "I no longer read your mail" is enough.
- **In a browser no end is ever said.** Its leave lasts an hour each time, so its end means nothing.

**Weighed.** *One switch for each device* would need a new setting, and "stop" would have to be said on each. *To ask Google by itself when the app opens* would put Google's page before somebody who did not ask for it.

**The four questions.** Nothing new can be read, and nothing more leaves the device. Google may be asked a second time for the leave. When the memory of the leave is lost, a real end reads as "not connected on this phone yet", and the button is the same.

Held by: `packages/engine/test/bank-mail.test.ts` "nobody has said yes on this phone", "comes right by itself"
Held by: `packages/engine/test/mail-two-devices.test.ts` "says so about itself alone", "a real end on the phone is said on the phone"
Held by: `packages/engine/test/wrong.test.ts` "does not repeat the reason that was none"
Held by: `packages/phone/test/phone.test.ts` "mail without a leave is not"
Held by: `apps/web/e2e/mail-money.spec.ts` "nobody has said yes on this phone", "a real end on the phone is said as one"

The Kotlin half is held by `MailSaysTest.kt` and, on an emulator with an invented Google, by `MailAskedTest.kt`.

## A search that Google refuses (1 January 2027)

On a phone every "Read on" ended after two seconds with "Google did not hand over a few of the mails", and never came to its end. The reader asks four searches, each for the mail of up to 25 domains. One of them that was answered with a plain no (400, 404, 413 or the like) ended every reading in exactly this way, so "up to when was read" never moved. Shown with invented answers; **which status Google gave on that phone is not known.** [Google's page](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) names no longest search and no most names.

**Choice.**

- **A refused search is asked again in halves,** down to one domain, and that once more without the words that leave out codes. Codes stay closed all the same, by their subject (rule 2). Only what Google refuses even then is left out, and the reading comes to its end.
- **Whose mail was left out is remembered with the day it begins on,** on the device, and the next reading asks for it from that day. It stays owed until a reading that found it has come to its end. So nothing is lost, and the ids keep anything from being read twice.
- **It is never called whole.** The page names the banks, from our own public list. "I have read to the end" and "I found no mail from ..." are not said of them.
- **Where no search at all is answered,** the reading ends with a reason of its own, and nothing moves on.
- **"What went wrong" says Google's number** and its own word, from the log on the device. No bank, address or subject stands in it.
- **A look a moment after the last reading asks nothing,** and now says so. Before, the phone handed it over as a reading that had come to its end, and the page took it for one.
- **When mails were looked at and nothing was entered, the page says why:** taken out before, here already, not read for certain, told by an app alone, or written to another address. What was taken out stays out. The numbers add up to all mails looked at. Before, the phone kept them and showed none of them.
- **Stopped and connected again:** if the app is closed before the phone hears of the stop, the phone still remembers mails whose payments the records have let go, and would never read them again. So the page tells it when the records know of no mail, and it begins anew, unless something still lies in its inbox.

**Weighed.** *Shorter searches from the start:* more questions each time, for a limit nobody has seen. *Stop asking for what was refused:* then a fault at Google that passes would leave a bank out for good.

**The four questions.** Nothing new can be read, and nothing more leaves the device: the same searches in smaller parts. New on the device: names of domains on our own list, each with a day. They go when mail is stopped. One that is not on the list is never asked for.

Held by: `packages/money/test/mail-pace.test.ts` "a search that Google refuses is asked again in smaller parts"
Held by: `packages/money/test/mail-pace.test.ts` "what was left out is asked for by the next reading"
Held by: `packages/engine/test/bank-mail.test.ts` "a search that Google refuses"
Held by: `packages/engine/test/bank-mail.test.ts` "nothing was entered"
Held by: `packages/engine/test/wrong.test.ts` "a search for mail that Google refused"
Held by: `packages/engine/test/bank-mail.test.ts` "read, stop, connect again, read on", "the numbers say what became of every mail"

## Google had refused nothing (1 January 2027)

On the owner's phone 26 senders were "refused", down to one name each: all that stand in the third and fourth of the four searches, and none of the first two. A query that Google does not like would not be so tidy. **They simply had no mail in that time.** When only some fields of an answer are asked for, and none of them has anything in it, Gmail answers with 204 and no body, and not with 200 and an empty list. That is in no page of Google's; it is in [a log of somebody else's](https://github.com/googleapis/google-api-ruby-client/issues/864), with the very form of our question. Our reader took everything but 200 for a no, asked again in halves, and left each of them out. In a browser the empty body was taken for a broken line.

**Choice.** A search also asks for Google's estimate of how many there are, which is always there. And 204 is an empty answer. What was "left out" on a phone is asked for once more by the next reading and is then no longer owed. The halves of the chapter above stay for a real refusal.

**Weighed.** *One list of the whole mailbox by date, with our own list of signers deciding on the device:* it cannot be refused for its words, but it would look at the head of every private mail (20 units each, so 250 a minute, some twenty minutes for a mailbox of 5,000), and the promise is that we look at banks. Not needed.

**Not known:** the number that Google gave on that phone. "What went wrong?" shows it there.

Held by: `packages/money/test/mail-pace.test.ts` "a search that finds nothing is no refusal"

## Counted

Invented mails, one set to practise on and the others written by somebody who had not seen the rules. The first look at each is the clean figure; after that the rules were mended because of it, and the set is practice.

| First look at | Mails | Right | Unread | Wrong |
| --- | --- | --- | --- | --- |
| `unseen`: alerts as banks word them | 129 | 100 | 24 | **5** |
| `unseen2`: made to mislead | 129 | 51 | 58 | **20** |
| `unseen3`, an ordinary month with the small print of real mails | 89 | 23 | 66 | 0 |
| `unseen3`, new ways to mislead | 70 | 29 | 38 | **3** |
| `unseen4`: plain, misleading, and in the simplest words | 149 | 34 | 106 | **9** |
| `unseen5`: the same three kinds again | 159 | 41 | 115 | **3** |
| `unseen6`: the same, with small print nobody had seen | 160 | 13 | 147 | 0 |
| `unseen7`: the same, half of the misleading ones hidden in the small print | 160 | 7 | 153 | 0 |

The twenty turned rule 3 round, from "what is known to be wrong is left out" to "only what is plain counts". The nine brought "every word must be known": a list of what is suspicious is never finished, a list of what is understood can be. The three were cents set small beside the dollars, a second telling of an old payment, and money between two own accounts; each is closed as a kind and not as a mail.

**Two first looks in a row, 320 mails, had nothing wrong. The price is reading very little of what is new.** After `unseen6` common sentences of advice are set aside whole, unless they say what became of this very payment; with that 39 of its 55 plain payments are read, and in `unseen7`, with other small print again, 2 of 56 plain payments were read. So a bank whose small print nobody has seen is mostly unread, and it says so. All sets now: practice 125 of 186, `unseen` 86 of 129, `unseen2` 39 of 129, `unseen3` 77 of 159, `unseen4` 19 of 159, `unseen5` 46 of 159, `unseen6` 51 of 160, `unseen7` 7 of 160, none wrong. After `unseen7` one thing was changed: more of what is not understood is counted as unread and not passed over. It made no new entry in any set. The way to read more is the banks' real small print, seen once each, or a sentence that comes back word for word under many mails of one bank; not a looser rule. `node evals/mail/tally.mjs <set> missed` counts again, and a test holds that none is wrong on the sets we know. In all sets together 38 of some 790 payments are passed over without being counted as unread, mostly where a mail names no word for how money moved, or is taken for a failed one; that is a known gap. **No real mail has ever been read.**

Held by: `packages/money/test/mail-sets.test.ts` "goes in for certain"
Held by: `packages/money/test/mail.test.ts` "money goes the way the sentence says or it is left unread"
Held by: `packages/money/test/mail.test.ts` "small print is set aside only where it speaks in general"
Held by: `packages/money/test/mail.test.ts` "only the signature Google checked is believed"
Held by: `packages/engine/test/bank-mail.test.ts` "one reading is one change that one undo takes back"
Held by: `packages/engine/test/bank-mail.test.ts` "the past year comes only when it is asked for"
Held by: `apps/android/test/mail.test.ts` "the leave goes to Google"
Held by: `apps/front/test/front.test.ts` "switched on, one address may"

## The four questions

- **What new can be read, by whom?** By the device: the person's Gmail, after a yes. Google's leave is for the whole mailbox and we use less; both pages say so. By our server: nothing. By Google: that this app asked. Another device of the person gets the entries and their sentences, locked, like every record.
- **Who could misuse it?** A sender who imitates a bank; a bank's real mail to somebody else, sent on; somebody who has the leave for its one hour; somebody holding the phone, who sees entries as before.
- **What stops them?** Points 1 to 3. The leave is in no file, log, record or message, and Kotlin sends it only to addresses that fit a short pattern. Nothing in a mail is followed, loaded or run. `/m` has every other rule of the site.
- **When that fails?** One Undo takes back one reading. Stopping gives the leave back and can take out all that only mails told. If Google changes how it writes its check, nobody is believed and nothing is read.

## The mail opens in Vidura (2 January 2027)

The owner: "Open mail in money opens the mail inbox. I want it to open the specific email which is being asked about."

**Choice.** "Open the mail" fetches that one mail from Google at the tap, with the leave that is there, and shows its words under the question. There is no link into Gmail any more.

- **Why no link.** Gmail's website for phones leaves out the part that names the mail. Its own phone address opens a conversation and not a mail, and Google describes it nowhere. On a computer the link is reported to work only in a Gmail tab that is already loaded. The Gmail app has no public way to one mail. Nothing of this was tried in a real mailbox by us.
- **The mail is data.** Only words come through: no script, picture, form or link. It is in no record, no storage, no address, and does not go to the AI.
- **On the phone** Kotlin fetches it and hands it to the page. The leave stays in Kotlin.
- **In a browser** the page goes to Google and back to `/m`, first without a page of Google's. The leave is forgotten when the mail is there. The right to speak to Gmail goes with the page: at once when the mail is closed, after an answer once nobody touches anything, after 15 minutes at most.
- **What stands in the way is said:** a yes that Google wants again, a mail that is gone, no line, a mail without words.
- **After a stop there is no button,** so an old payment never asks for a new leave. The sentence stays.

**Weighed.** *Gmail's phone address:* smaller, but not the very mail, and it can change any day. *Keeping the mails:* opens without Google, and breaks point 5.

**The four questions.** New to read: one mail that was read before, by the person who taps. A mail could try to run or load something: only its words are drawn, as text. If that fails, the rules of the page still let nothing of a stranger's run or load.

Held by: `packages/money/test/one-mail.test.ts` "a mail comes out as its words"
Held by: `apps/web/e2e/one-mail.spec.ts` "the mail opens under the question"
Held by: `apps/web/e2e/one-mail.spec.ts` "the right to speak to Gmail goes after an answer"
Held by: `apps/android/test/mail.test.ts` "one mail to look at"

## What would change our mind

- More than one mail in four of a real mailbox's bank mails unread, after a month. Then a masked model job that may only point at words.
- One wrong sum. Then the rule it came through is closed first and mended second.
- Google ends the way back behind the `#`.
