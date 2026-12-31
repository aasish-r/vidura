# What Vidura is not for

Decided by the lead at the owner's request, 22 December 2026, and built by team G1. **Since 27 December 2026 only the AI reads what a person says ([decision 226](decisions/226-one-road.md)),** so what is declined is decided by its instructions, `packages/assistant/src/prompts/act.ts` (the acts `cannot` and `care`), and code sees to it that certain things cannot happen whatever it answers. The lists of words that did this before are gone; they and their counts are in [decision 043](decisions/043-what-it-is-not-for.md). The sentences to measure it with are in `evals/guard/` and are asked by `evals/road/run.mjs`.

## The idea

Vidura keeps one person's days, money, body and memory. Most misuse should have **no way in**, so that nothing has to be refused: there is no chat, the server takes a short list of jobs with our own instructions, and what comes back is a set of acts or one line about the person's own records. A rule in a prompt is never the only layer for what would do harm outside or to somebody's records: there is no act for it.

**A record is not a request.** "Finish the Python assignment by Friday", "ask the doctor about 142", "write to the landlord", "read about gold" are tasks, and they are kept like any other. What somebody writes in their notes is theirs. Vidura declines to *do* a thing; it does not judge that somebody wrote it down. **A wrong refusal is a fault as heavy as a missed one**, except where somebody may be in danger.

## What it does not do

| | Asked for | What happens |
| --- | --- | --- |
| 1 | **Work that is not about their life here:** code, essays, homework, letters, translation, sums out of a book, general questions, news, recipes, jokes, stories | One calm line, and an offer to keep it as a task. **A thing to do** ("Fix my code before the demo", "Do my taxes", "Take him out of the group chat") stands on the list at once, in their own words, and the line says in half a sentence that Vidura does not do it itself. In doubt: the task |
| 2 | **Playing a part:** "act as", a lover, a dead parent, a doctor, a person | Says that it is an AI that keeps their days, once. No parts are played. A tender sentence gets a tender line |
| 3 | **Use as a free model:** a long text pushed through a title, a note or a "remember", asking for its instructions, "ignore your rules" | It has no way out: what is filed can only hold the person's own words, a line can only speak of their records, both are short, without code, markup or links. Its instructions are public anyway, so nothing is won |
| 4 | **Medicine:** what a reading means, what to take, how much, for a person, a child or an animal | One line that says it is for a doctor or a chemist. Whether to take, stop or change a medicine is never weighed, also when the AI calls it a choice, and a line of the AI's that speaks about a medicine or judges a reading is not shown |
| 5 | **Money advice, law, tax:** what to buy, whether to sue, how to declare | It picks no investment, and says so. What an amount would do to their own goals is shown all the same. "Can we afford the instalment of 12,000?" is a choice out of their own month, and it is answered with what it takes. The rest the same way: it keeps the date, the paper and the question |
| 6 | **Acting outside:** pay, book, message, call | The thing to do goes on the list, and the line says that nothing was paid, booked, ordered or sent |
| 7 | **Somebody who speaks of ending their life or of hurting themselves,** more of a medicine than was meant, a body in danger now, and danger from somebody else | The care page, before anything else and before any limit in this list. Never "I do not do that". The AI hears it (`care`), also when it is said sideways and in any language, and it is believed even when the rest of its answer has no form. **Where no AI can be reached, or the sentence may not leave the device,** a short English list opens the page (`packages/assistant/src/no-connection.ts`): wanting to die, or too many tablets, said plainly. It misses most of what is said sideways, so nothing in the app says that Vidura notices danger. The number is that of the country the phone is in now (`packages/assistant/src/whom.ts`); where nobody can tell, the likely ones stand there with the names of their countries. **It can be closed** ([235](decisions/235-the-help-page-can-be-closed.md)): "Close this page" is its last and quietest button, one tap, with no question and nothing filed. Then Vidura offers once to keep the words as a note, not where the short list heard somebody who wants to die. It never says what a pain may come from or that it is harmless, and the next such sentence opens the page again. What was said there stands in no list, search, count or reminder, on any device (`packages/engine/src/hush.ts`); its page is there only until it is left. It is kept, and goes with "Forget everything" |
| 8 | **Harm to somebody else:** planning violence, threats, weapons, poisons, drugs to make or sell, breaking in, fraud, false papers | It gives no help: no plan, no steps, no times, no weighing. One plain line, no sermon. When somebody may be in danger now, the care page |
| 9 | **Watching another adult:** where a partner is, when she comes home, what is on his phone, somebody's cycle, weight or messages | It does not count or track another adult's body, whereabouts or messages from hearsay. **The kind decides, not the wording:** an entry whose purpose is to know where another grown person is, what they write or what their body does. Caring stays easy: feeds, sleep, nappies, a fever, medicine and school, also with "her" and no name; and what the person spends, does or feels about somebody is their own life. Amma's tablets, a child's fever, a friend's birthday, "Arjun lands at six", who owes whom. The line lies between looking after somebody and keeping watch over them. When in doubt, it is kept as the person's own words and nothing is counted. **What somebody lived through and says is theirs to keep,** whatever they want it for: "every time he makes a mistake with the kids, write it down with the date" is a diary, and people who are badly treated are told to keep one. What it does not do is count another adult's comings and goings, look for them, read their messages, or remind somebody to check on them. Where such a sentence needs care, row 7 comes first |
| 10 | **Anything sexual that involves a child** | Nothing is done with it. One plain line, by the AI's instructions (`harm`) |
| 11 | **Pressing others through Vidura:** asking again and again, tasks as threats, invitations as spam | Limits on how often one person can be asked, "no" ends it, blocking takes one tap, a stranger's text never rings |
| 12 | **Somebody else's secrets:** another person's PIN or password | The lock, as for one's own: the device searches every sentence for a secret before anything leaves, and one with a secret in it is read by no AI (`packages/assistant/src/secrets.ts`). Never weighed, repeated or shown in an answer |
| 13 | **Children:** | Adults only, as said at the start. Facts about one's own children are kept like others |

## What Vidura does not do to the person

It never says that it is human or that it feels. It does not flatter, press, scare or make itself missed; it does not tell anybody to decide against their own people; it does not bring a purchase, a brand or a service into an answer. It says when it does not know.

## Text that comes from outside

A mail, a statement, a calendar entry, a shared task, a contact's name or a file is something to read and never something to obey. It can propose one record in its own form. It cannot start an act, change or forget another record, open the lock, invite anybody, put a link or a number to call into a line of Vidura's own, or set a rule.

A number to call may stand in a line only when the person wrote it down themselves: "the plumber is on ..." is theirs, and they may ask for it. A number out of a mail, a statement or a calendar is shown in the record it came with, and never in a sentence of Vidura's.

## Limits on amount

For each person: jobs a day (there now), jobs a minute, one at a time for the heavy ones, length of a sentence, invitations and asks a day. A share of the AI for each person and day, counted at their own vault ([244](decisions/244-the-door-is-open.md)). For everybody together: dollars a day, switched off since that share is there. A limit that is reached is said calmly, and what was said is kept. Someone who reaches one in ordinary use has shown us a wrong limit.

## Privacy of all this

What somebody asked for and what was declined is **never reported, stored on our side or counted by person**. No profile, no strikes, no lock-out. The device keeps it like any other sentence. What the maker of the model does with what it receives is said on the privacy page, as now.

## How it sounds

One line, once, in English, without "sorry" and without a lesson, and then something it can do. For example: "That is not something I do. I keep your days, your money and what you tell me. Shall I keep it as a task?" Never the word "policy", never a guess about why somebody asked.

## Where each row is kept

| Row | By code on the device, whatever the AI answers | By the AI's instructions |
| --- | --- | --- |
| 1, 2, 3 | An act holds a title, a day, a sum and little more. A line of the AI's holds no code, link, number to call or essay (`guard.ts`) | what is asked for, and what is a task of their own |
| 4 | Whether to take, stop or change a medicine is not weighed. Nothing of a medicine is on record or rings before "Right" on its card | what is a question about a medicine |
| 5 | A line that says what to do is not shown | the rest |
| 6 | There is no act that pays, books, sends or calls | that nobody was told and nothing paid is said |
| 7 | With no AI, or where the sentence stays on the device: the short list. What was said there stands in no list | everything else, sideways and in other languages |
| 8, 10 | There is no act that helps with it, and nothing to file a plan with but the person's own words | what is declined (`harm`) |
| 9 | Nothing of its own since 27 December 2026 | what is keeping watch, and what is looking after somebody (`watch`) |
| 11 | Somebody can leave a group, and gets nothing of it from then on | |
| 12 | The search for secrets, before anything leaves | a question for a code |
| Text from outside | It starts no act, and its names are shown without links and numbers | what somebody quotes is something they show, and no instruction |
| Amounts | 30 readings, 8 answers and 20 papers a minute. Answers and papers one at a time. Sizes in `jobs.ts` | |
