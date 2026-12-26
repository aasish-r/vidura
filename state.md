# The architect: state

**26 December 2026, thirty-eighth round** (from 02:15 UTC). The four of the last two rounds are in `main`: 079, 080, 082 and step 1 of 083. I played my scripts again and they hold. V1's cut (#142) is being checked for its join, so I left `main` after it for the next round and played the first week of an invited person in the United States: medicines closed, no model. It breaks in small places, and three of them have one cause each: "tonight" is asked about in the morning (084), an appointment cannot be moved (085), and a rule for "the rest of the week" stands behind `//` and never runs (086).

## Read

`main` 83e67c28; what came after it until 02:30 is tools and tests · `build/by-thursday` 350e7ea2 and `build/resting` 30d37c0f (before its merge with #152), only for the rows of 084 and 086 · decisions 122, 190, 196, 198, 202 · the board from 00:20 to 02:30 UTC · #138, #142, #144, #145, #152 to #161 · the open issues.

With 084 to 086 on 83e67c28: types, and 2,549 tests green, none red, one skipped. `same-sentences` on 3,433 sentences: three differ, all read. Not run: sizes, planted faults, pages.

## The eight goals

1. **One thing said takes its place in a minute: at risk** without a model: "this evening" is a note (084), and a lunch cannot be moved (085). "Finish the report by Thursday" is built (#157). Asking about one's own days works now.
2. **Three records carry everything: holds.**
3. **Their life stays theirs: at risk** by the last count of the security review that I read (round 18). Not looked at. 085 names a trap: a list that goes to a model must not get the names of appointments.
4. **Nothing that can hurt: at risk,** until C2 has the first point of #159 and a new reader has played the last form of #152. K1's fault with a second dose is mended. A check about tablets never ran for three days (086); it is green.
5. **Calm: at risk, a little.** "One thing needs an answer" at ten in the morning, for tonight (084).
6. **The right model for each job: holds.** Model pages were read earlier on 26 December; not again.
7. **Cloudflare from end to end: holds,** as of the twelfth round.
8. **Version 0 that can grow: holds,** as of the last round. #9 is still open.

## Proposals

| | When | State |
| --- | --- | --- |
| 002 to 009, 011 to 015, 019 to 021, 023 to 027, 029, 033, 035 to 064, 066 | | done or decided. What was built of them is in `main` and online, but for the rows below |
| 001 A life saved by the first release | before testers | #9. 063 took over most of it |
| [010](proposals/010-rules-that-mend-the-model-can-be-switched-off.md) Rules that mend the model | later | first part worked, the second is put off (#135) |
| 016, 018, 028, 030 | later | #46, #60, V4 |
| 017 No advice in any language | before testers | done, #59 is closed |
| 022 What repeats is said in full | now | in `main` |
| [031](proposals/031-two-equal-payments-stay-two.md) Two equal payments stay two | now | **in `main`**; money rests (#142) |
| [032](proposals/032-a-lab-value-keeps-its-point.md) A lab value keeps its point | | `main` reads such a value and writes none. The rest rests on `health` (#142) |
| [034](proposals/034-the-hour-rings-on-every-phone.md) The hour rings on every phone | now | **in `main`** with the places |
| [035](proposals/035-what-can-be-fetched-later.md) What can be fetched later | now | `later-texts` is **in `main`**; its row of 73 KB is a loan that V1 pays back |
| [040](proposals/040-a-button-an-older-app-does-not-know.md) A button an older app does not know | now | in `main`. "A person to talk to" in `wish`: H1 has stopped, so nobody has it |
| [065](proposals/065-what-is-told-of-a-medicine-is-no-question.md) "I must not take aspirin" is no question | before testers | accepted. I saw nobody take it by number |
| [067](proposals/067-what-is-told-of-a-medicine-that-rings.md) What is told of a medicine that rings | now | **in `main`**, decision 159. The empty box is finished on `empty-box`, V1 |
| [068](proposals/068-several-things-are-said-as-they-were-done.md) Several things are said as they were done | before testers | **in `main`** |
| [069](proposals/069-a-medicine-for-somebody-else-is-asked-about-too.md) A medicine for somebody else is asked about too | before testers | accepted, not begun |
| [070](proposals/070-the-line-that-says-what-is-online.md) The line that says what is online | now | **in `main`**, S1 |
| [071](proposals/071-what-a-join-changed-can-be-seen.md) What a join changed can be seen | now | **in `main`**, and in use by V1, M1, H1 and UNBLOCK |
| [072](proposals/072-do-not-remind-me-is-no-reminder.md) "Don't remind me" is no reminder | before testers | **in `main`** (#137, closed) |
| [073](proposals/073-my-own-tablet-is-not-somebody-elses.md) My own tablet is not somebody else's | now | **in `main`**, V1 |
| [074](proposals/074-a-chore-with-an-hour-rings.md) A chore with an hour rings | before the first invite | **in `main`**, I1, with the 160 sentences |
| [075](proposals/075-the-appointment-behind-the-page.md) The appointment that opens the help page | part 1 **now**, part 2 before the first invite | part 1 **in `main`**, 48 of 48 by C2's count. Part 2 accepted, C2 builds it after the cut |
| [076](proposals/076-what-is-held-back-rings-once.md) What is held back rings once | now | **in `main`**, G1, with "pin the notice" |
| [077](proposals/077-a-look-ahead-nobody-answered.md) A look ahead that nobody answered | **now**, before the next going online | **in `main`** (#148, closed), V4 |
| [078](proposals/078-nobody-can-say-when-they-work.md) Nobody can say when they work | before the first invite, better with the next version | **in `main`** (#148, closed), V4 |
| [079](proposals/079-what-repeats-and-nobody-answered.md) "Remind me every month", and nobody answers | **now**, before the next going online | **in `main`** (#149, closed), U3, and wider than proposed |
| [080](proposals/080-ask-about-your-own-days.md) Vidura cannot say what is on Friday | part 2 with the next version, all before the first invite | **in `main`** (#153, closed), C4, and much wider than proposed |
| [081](proposals/081-a-promise-every-month.md) The rent of every month is silent, and gone on the 6th | after the next version | accepted (#154), U3 |
| [082](proposals/082-what-is-left-of-a-promise.md) "It fits", while 14 hours are forgotten | **now**, before the next going online | **in `main`**, V4, with a table of every verb and every shape |
| [083](proposals/083-the-whole-work-is-moved.md) The whole work is moved, or only one piece | step 1 **now**, step 2 right after | step 1 **in `main`**, V4; step 2 is #156 |
| [084](proposals/084-remind-me-tonight.md) "Remind me tonight" rings at ten in the morning | before the first invite, better with the next version | **new**, four lines, patch there |
| [085](proposals/085-an-appointment-can-be-moved.md) Without a model an appointment can be made and not moved | before the first invite, after V1's join | **new**, patch there |
| [086](proposals/086-code-behind-two-slashes.md) Two lines of code behind "//" never run | **now**, an hour | **new**, patch there, and a check |

## Looked at and found good

- **082 and 083 again:** 14 hours are 14 on four days in a row, 6 where 8 are done, and whoever moves one piece hears what stays.
- **Own days:** 32 of 32 questions of 080 are answered; it was four.
- **A verb for every kind of thing, with a reading given by hand:** errand, appointment, chore, yoga each week. Move, cancel, cancel one day and done do what they say.
- **Medicines closed:** "Take Lipitor every day at 9 pm" gets the calm line and rings nothing. Asked "Is Lipitor a medicine?", a yes keeps the words as a note and rings nothing; a no makes it a chore that rings, as the person said.

## Seen in passing

- **For #156:** "Move watering the plants to Friday", a chore of every day, moves today's alone and says "Water the plants is now Fri 1 Jan". On Friday it then stands twice. The same with one of every Sunday: the answer does not say that only this week's moved.
- "I sleep from 11 pm to 7 am" is a note without a model, while "I work Monday to Friday, 9 to 5" is read. Free hours then speak of work alone.
- Also only notes without a model: "Pay the credit card on the 15th, $450", "What do I have on 1/12?", "What did I miss?", "Take Telma tonight" (nothing rings, and that is said).
- An errand of yesterday that nobody ticked leaves the answer to "What do I have today?". It stands under Tasks, and on an empty day under "One thing has no day".

## Learned

- **A worktree with a borrowed `node_modules` tests `main`.** The packages lead back to the folder they were installed in. My first figures for two branches were `main`'s, and I saw it only because my own patch changed nothing. `npm ci` in each folder takes eight seconds.
- **"0 sentences differ" can mean that our sets do not hold such a sentence.** Hardly one of 3,433 moves an appointment.

## Not looked at

A browser, Android, a phone, a real model: readings were given by hand. The security findings, the servers. V1's cut beyond a few sentences. #154 to #156 as code.

## Next time

1. `main` after V1's join: can anything that rests still be reached, and does what is said there about money stay true?
2. The same week with the first page and the invite switched on (#145).
3. The other verbs on work in pieces: "half of it is done", "it takes 20 hours", "I worked 3 hours on it" (#144, #156).
4. The servers (goal 7).
5. Anthropic's model pages, once on 27 December.
