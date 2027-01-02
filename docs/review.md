# The owner's review

27 December 2026, for the version online, `3a583678` ([#172](https://github.com/aasish-r/vidura/issues/172)). Four things, five minutes: what was decided, what the invented testers said, what works, and what is weak.

**Played** means: said to the engine of exactly `3a583678` on 27 December, without a model, by the team that wrote this page.

## 1. The big decisions

| We chose | Instead of | Why | What it costs us |
| --- | --- | --- | --- |
| **Google is the only way in** ([211](decisions/211-google-is-the-way-in.md)) | a fingerprint, a key on paper, a code between devices | one button that everybody knows | who gets into the Google account gets in, and who loses the account loses the records |
| **The server keeps locked boxes and has no key** ([010](decisions/010-the-vault-is-a-log-of-boxes.md)) | a server that can read and sort | nobody but the person can read their life, we included | the devices do all the merging and tidying themselves |
| **The Android app is the web app in a thin shell** ([030](decisions/030-the-phone-is-the-web-app-in-a-kotlin-shell.md)) | every screen built twice | one set of screens to build and to test | it starts about a quarter of a second slower |
| **An AI service reads a sentence once, and only after a yes** ([040](decisions/040-one-reading-per-sentence.md), [041](decisions/041-sonnet-reads.md)) | an agent that looks around in the records by itself | the device decides what goes, and code can check what comes back | each hard sentence waits about two seconds, and needs a connection |
| **Without that yes the phone reads only plain shapes** ([122](decisions/122-what-the-phone-reads-alone.md)) | guessing more by itself | a wrong entry costs more trust than a note | many everyday sentences end as a note (part 4) |
| **A number leaves the phone only when it is known what it is** ([042](decisions/042-a-number-has-to-say-what-it-is.md)) | longer lists of what a secret looks like | a gap in our lists then costs a stop, and not the secret | now and then an ordinary sentence is stopped for nothing |
| **What goes to the service is written down before it goes** ([044](decisions/044-what-went-is-written-down-first.md)) | writing it when the answer is there | the list is complete, also when the app is closed in between | one more write for each sentence |
| **One sentence, one change, one Undo** ([060](decisions/060-one-change-one-undo.md)) | going back to an earlier copy | it takes back only what that sentence did, on every device | what somebody changed since stays, and has to be named |
| **Our own planner** ([061](decisions/061-planner.md)) | a ready-made solver in the app | small, the same plan everywhere, and it can say why | in 600 invented weeks it left out 290 tasks where 287 was the least possible |
| **Money nobody planned comes out of one fund, by name** ([062](decisions/062-who-pays-for-a-yes.md)) | "free to spend" | every yes shows what it takes away | with several funds and none marked, one question more |
| **A day is one that was said, or it is asked** ([207](decisions/207-a-day-is-said-or-asked.md)) | the most likely guess | a wrong day looks right until it is missed | "3/4" needs a tap, in every country |
| **What stands on a day is told by code, whole** ([202](decisions/202-a-day-is-told-by-code.md)) | a model that words the answer | nothing is left out, and no night is called free by mistake | questions in unusual words are not caught by it |
| **"Did I take it?" gets what is on record, never a bare yes or no** ([151](decisions/151-an-answer-about-a-dose-states.md)) | "Yes. You marked it at 10:00." | a yes to a misunderstood question can mean a second tablet, or none | the answer is longer |
| **Medicines are open only for whom the server says so** ([190](decisions/190-one-switch-in-the-vault.md)) | a warning, and open for all | an early version is not ready for them, and a tablet can hurt | everybody else needs another alarm for them |
| **Nobody's calendar is changed, and a value is never judged** ([184](decisions/184-the-calendar-is-somebody-elses.md), [163](decisions/163-shown-and-not-judged.md)) | moving meetings, and "too high" | the meeting belongs to others, and what a value means belongs to a doctor | the person has to change it there, or ask there |

**Paused, not thrown away:** help in danger to the body ([kept.md](kept.md); the page for somebody who speaks of ending their life stays), all records as one file, reading bank mail, the iPhone app ([#139](https://github.com/aasish-r/vidura/issues/139)), and the earlier ways in, which are switched off.

## 2. What the testers said

**These are invented people played by a model. Nobody lived this.** Such a player finds dead ends and confusing words. It knows nothing of boredom, delight or trust.

There are [eight of them](personas/README.md), and by now all were played. Shanta, 71, who wants to know whether she took her tablet, and Kabir, 19, who wants to know where his money went: four runs, on 22 and 23 December. Grace, Ingrid, Dani, Rosa, Nadia and Thiago: **one day each, on 27 December,** on `87b4bfa5`, with an invented Google as the way in. **In none of these was the real AI service asked;** the same six met it later that day, and that stands further down. After the first day Shanta, Kabir, Grace, Rosa and Thiago would not have opened Vidura again, and Ingrid, Dani and Nadia said "perhaps".

**What is missing:** the machine's own look at what was filed. The stage does not read the records any more ([why](../evals/personas/README.md)). What stands here about the six is what they saw on the page, and each point was looked at again there.

### Heard, and changed

All of it is online in `3a583678`. Words in quotation marks are theirs, from the issue.

| Who | What happened to them | What changed | Where |
| --- | --- | --- | --- |
| Shanta | Told it both tablets with their hours, said no to the AI service, and was told twice that it is "kept". Nothing would have rung | the phone reads such a sentence by itself. Played: both at their hour | [#50](https://github.com/aasish-r/vidura/issues/50), [136](decisions/136-a-medicine-and-an-hour-are-the-request.md) |
| Shanta | Looked for four days for a way to mark a tablet as taken, and gave up | one tap on the day, with Undo in its place | [#64](https://github.com/aasish-r/vidura/issues/64), 591fc95a |
| Kabir, Shanta | Were promised "I will ask about the tablet at 08:00" on a page that cannot ring. Kabir: "nothing came at eight". Shanta: "I did not know whether my tablets would ring at all" | the answer itself says when a page cannot ring | [#65](https://github.com/aasish-r/vidura/issues/65), [#70](https://github.com/aasish-r/vidura/issues/70), d57c873c |
| Kabir | "aaj 340 udaa diye canteen mein" was not read | it is. Played: "₹340, canteen, aaj." | [#66](https://github.com/aasish-r/vidura/issues/66), d72d404f |
| Kabir | Took the example "Lunch 400 diye" for what was understood: "where does this Lunch 400 come from". Later he sent it, and a lunch that never was stood in his records | an example files nothing any more | [#71](https://github.com/aasish-r/vidura/issues/71), [#77](https://github.com/aasish-r/vidura/issues/77) f, 72e8cb5f |
| Shanta, and a script after her | "I have taken the BP tablet, did I take the thyroid one?" was not read. "Did I take it yesterday?" was answered for today | both halves are answered, and the day is named. Played | [#77](https://github.com/aasish-r/vidura/issues/77) d and h, [151](decisions/151-an-answer-about-a-dose-states.md) |
| Shanta | Did not understand "Kept", and no longer knew what had been stored | "I wrote that down under “All you said” on your day. I did not understand it, so I have done nothing else." | [#77](https://github.com/aasish-r/vidura/issues/77) e, 8a44a390 |
| Shanta | Two sums in one sentence, chemist and rickshaw, were not read | both are filed. Played | [#77](https://github.com/aasish-r/vidura/issues/77) i, bfc117d5 |
| Kabir | His joke "who is your father" could become a task | no task is offered under a question. Played | [#77](https://github.com/aasish-r/vidura/issues/77) c, 89cac50c |
| Kabir | "kya kar sakta hai tu", what can you do, was not understood | a page of examples, in his language. Played | [#77](https://github.com/aasish-r/vidura/issues/77) b, 72e8cb5f |
| Shanta | Two buttons both said only "Taken" | each names its tablet and its hour, in stronger letters | [#77](https://github.com/aasish-r/vidura/issues/77) k and l, 09b432c5 |

What stands here about tablets holds only where medicines are open.

### Heard, and not done

| Who | What | Why not |
| --- | --- | --- |
| Shanta | "Which tablets did I take this week?" | In `3a583678` it asks which day is meant, and gives no week. **Done in `main` since**, with the next version: each tablet with its days ([#77](https://github.com/aasish-r/vidura/issues/77) j) |
| Kabir | Wanted to be called at eight, on a page in a browser | Built, and switched off ([187](decisions/187-a-browser-that-is-closed-rings.md), [#67](https://github.com/aasish-r/vidura/issues/67)) |
| Kabir | Took the dark band "Last night · not seen" for something about his reminder | It is drawn so, and it is true. Left for the owner; no answer is on record |
| Shanta | Did not dare to touch the small open circle: "I do not want to tap the wrong thing" | Others may know it from other lists. Left for the owner; no answer is on record |
| Kabir | "same screen again", about a day with one reminder | A day is allowed to be empty, and boredom is what such a player tells worst |
| Kabir | The name of the AI service says nothing to him | Who gets the words has to be named. The question itself is in plain words now |
| Shanta, Kabir | Refused the lock right after their first sentence | Not changed then. Since today nobody is asked: Google is the way in |

### Heard on 27 December from the six, and open

One row each. Nothing of it is changed yet.

| Who | What happened to them | Would they open it tomorrow | Where |
| --- | --- | --- | --- |
| Grace, dressmaker in Nairobi | After Google the first page seemed to come back: "Trying once more". Then "Kamau wedding 9 Jan, 60k, half paid" became a note. Two sums in one sentence are read by the phone alone | no | [#174](https://github.com/aasish-r/vidura/issues/174), [#178](https://github.com/aasish-r/vidura/issues/178) |
| Ingrid, sceptic in Bergen | Read the whole page about privacy, six minutes, and found it honest. Then the small text no longer named the key in her Google account: "I want to know which is true". Said no to the AI service, and respected "I have done nothing else" | perhaps | [#174](https://github.com/aasish-r/vidura/issues/174) |
| Dani, works nights in Chicago | "It says Saturday, 00:50. It is Sunday." Three thoughts in one line became a note | perhaps | [#175](https://github.com/aasish-r/vidura/issues/175), [#178](https://github.com/aasish-r/vidura/issues/178) |
| Rosa, cares for her father in Guadalajara | Wanted his two tablets, and was told twice to keep the alarm she has. **That is on purpose** ([190](decisions/190-one-switch-in-the-vault.md)), and it was all she came for. The bell showed a 1, and nothing was to be done there | no | [#177](https://github.com/aasish-r/vidura/issues/177) |
| Nadia, ill for years, Leeds | Five tries until "Count my nights" was read. "Count the nights I am up" is not. Looked behind the bell for nothing | perhaps | [#178](https://github.com/aasish-r/vidura/issues/178), [#177](https://github.com/aasish-r/vidura/issues/177), [#174](https://github.com/aasish-r/vidura/issues/174) |
| Thiago, shares all with his wife, São Paulo | Wanted to add her first of all, and was told "Com isso eu não ajudo", that is not something I help with | no | [#176](https://github.com/aasish-r/vidura/issues/176), [#174](https://github.com/aasish-r/vidura/issues/174) |

### The same six with the real AI service, 27 December

On vidura.day itself, `dbc3ae43f`, with an invented Google, one sitting each: a real address has a real clock. Every person began with the sentence that failed them in the morning, and said yes to the service. 54 questions went to it, 7 to 10 for each. **Each sentence was said once,** so nothing here says how often. The machine did not look at the records; the pages did.

**A wrong entry that looks right counts most, and there were four:** Grace, Thiago, Dani and Rosa.

| Who | Understood | Wrong | They would tell a friend | Tomorrow, with it | Without it |
| --- | --- | --- | --- | --- | --- |
| Grace | the wedding on its day, two purchases in one sentence, a deposit in Swahili, "no wait, it was three" | **what her client has paid her is counted as spending.** "Who has not paid me?" is not answered | "It understands the amounts and the dates, and it catches a correction. But it does not link one thing I said to another" | perhaps | no |
| Ingrid | when she planted the tulips; and "I can't tell" to what it cannot know | "half past six" is dropped from her walk. The examples on an empty Track page look like records she never made | "check the Track page before trusting anything" | no | perhaps |
| Dani | the dentist, the landlord, "try again tuesday", what was said of Marco | **"marco has my saturday" becomes an appointment with Marco** | "when it gets something wrong it does not say so. It just looks sure" | perhaps | perhaps |
| Rosa | the fall in the bathroom with day and hour, and how often he fell this month | **"last night" becomes "tonight".** "Does Julio see this?" gets a page of examples. The tablets are closed on purpose | "the tablets are not tablets for it" | no | no |
| Nadia | both counters at once, the blood, the infusion on Thursday week | the nights she tells never arrive on the counter, and nothing says so | "Do not rely on it for the number" | perhaps | perhaps |
| Thiago | Thursday, and who looks after the children | **a bill for ten, eight have paid: one share comes back.** His wife still gets a flat no | "Do not trust the Track totals yet" | no | no |

**Grace and Nadia were played twice,** the second time in new accounts with the very same sentences: 11 of the 16 answers were the same to the letter, and the mistakes came back in both. "Who has not paid me?" was not answered either time, and no night arrived on Nadia's counter either time.

**Help with choices was closed for all of them, and not by their invites:** the app looked for the server's yes in a place where it never came. That is mended after `dbc3ae43f`. How the answer to "Should I go to the gig after my infusion?" reads for Nadia has not been seen yet.

**What it says about the service:** it made something of three of the six first sentences, Grace's, Dani's and Nadia's, and two of those three hold a mistake. Nobody's "no" became a "yes"; Grace went from no to perhaps, and Ingrid from perhaps to no. Open: [#179](https://github.com/aasish-r/vidura/issues/179), [#180](https://github.com/aasish-r/vidura/issues/180), [#181](https://github.com/aasish-r/vidura/issues/181), [#176](https://github.com/aasish-r/vidura/issues/176).

## 3. What works today, and how it was tested

| | State | Tested how |
| --- | --- | --- |
| Tasks, reminders, the day, the week, questions about one's days | online | all unit tests on `5fee646d`, one red, mended; the engine's 2,220 again on `987d6504`, none red ([post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8116110700), [post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8116270817)) |
| The pages, in six sizes and looks | online | 1,427 page tests in Chromium on `4d7feb37`, none red ([post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8116323979)) |
| Continue with Google, a second device, shutting one out | online | 12 walks with an **invented** Google and our own servers, on `3a583678`, green ([#171](https://github.com/aasish-r/vidura/issues/171)). When it went online nobody had signed in with a real account yet |
| Money, the body, the week in hours, papers read on the device | online; back in `main` since today | the tests above. No real statement ([post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8115660313)) |
| Reading what people say | online | the evaluation sets on `5fee646d`, saved answers, none red ([post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8116063745)). The real model was last asked for an earlier version |
| Reminders that ring | only in the Android app | two emulators and the oldest Android, on `68c6a7b4`, green (run 52081623937). On a real phone the app of that commit starts; no ring on it is on record for this version |
| Medicines | only where the server opens them | 4,000 invented lives with medicines on `5fee646d`, green (same post as the sets). With the real model 41 of 90 tries about tablets were right, on `4da250d1` ([post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8086769220)) |
| Google's calendar in a browser | only for a try by the owner | [calendar.md](calendar.md), [calendar-try.md](calendar-try.md) |
| Ringing in a closed browser, the coach's next step, the sealed guess, the first page with the story | in `main` and switched on since 27 December, not online | [187](decisions/187-a-browser-that-is-closed-rings.md), [210](decisions/210-the-coachs-step-and-the-sealed-guess.md), [198](decisions/198-the-first-page-and-the-invite.md) |
| Reports of labs | in `main` after this version, switched off | [post](https://github.com/aasish-r/vidura/issues/1#issuecomment-8116224441) |
| Groups that share things, files in the cloud | in `main` and switched on since 27 December, not online | [#169](https://github.com/aasish-r/vidura/issues/169) |

**Not checked for this version:** Safari's engine, and a native reader for any language but English.

## 4. What is weak

The five things that would trouble a friend in the first week, in the version online. **Points 3 and 5 are mended in `main` since, and a part of 2;** they come with the next version ([122](decisions/122-what-the-phone-reads-alone.md)).

1. **Nothing rings outside our Android app.** Not on an iPhone, not on a computer. The page says so and keeps the reminder in the day, where they have to look for it ([#67](https://github.com/aasish-r/vidura/issues/67)).
2. **Without a yes to the AI service, much of what they say becomes a note.** Of 19 everyday sentences played today, 6 were understood. Notes only: "Finish the report by Thursday", "Kiran owes me 500", "Add milk and eggs to my list", "What did I spend this week?" ([#157](https://github.com/aasish-r/vidura/issues/157) has the first). **Done since, in 3fc20bd33:** the list and the sum of a week. The report and Kiran's 500 are still notes.
3. **A lunch can be made and not moved.** "Lunch with Kiran on Wednesday at 12:30" works. "Move lunch with Kiran to Friday" and "Cancel lunch with Kiran" are notes, and the lunch stands on Wednesday. This too is without the AI service ([#162](https://github.com/aasish-r/vidura/issues/162)). **Done since, in 3fc20bd33.**
4. **It does not take in their tablets.** Whoever names one is told to keep the alarm they have. That is on purpose, and it will still disappoint.
5. **What comes every day and is moved once stands there twice.** Played: "Water the plants every day at 6 pm", then "Move water the plants to Friday". Friday shows it two times ([#156](https://github.com/aasish-r/vidura/issues/156)). **Done since, in 3fc20bd33.**
