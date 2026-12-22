# The walk: every page beside its drawing

U2, 22 December 2026, on `build/walk` (from `trial/next` 622992b). Read this with the pictures beside it; drawn is always at the left, built at the right.

**How it was done.** `apps/web/e2e/walk.ts` opens 90 pages and states of the app in four ways: phone and laptop, light and dark. 45 of them have a drawing for the phone and 3 for the laptop, and those were laid side by side. The other pages were looked at alone. An empty life was opened on 17 pages. I looked at reduced pictures, not at every pixel, and only in Chromium.

**What it says in one line.** The pages are as they were drawn, in both themes. Eleven things were wrong; ten are mended here and one needs a decision about words. The rest differs for a reason.

To make the pictures again: `cd apps/web && npx vite build --mode pictures && node e2e/walk.ts`.

## Wrong, and mended

| Where | What was wrong | Now |
| --- | --- | --- |
| Week | Dinner and Wind down stood out on every day (the lead's post of 13:49) | What is there every day at the same hour is an outline with grey words. Moved, or meeting something else, it has its fill again |
| Week | The short night had lost its figure, "6h 40", the one that matters | Every measured night says its length |
| Track, laptop | With six lines the name of a target was cut to "a day · 31 Jan" | It stands whole, on two lines where one is too narrow |
| How a day closed, laptop | Friday was drawn twice, at the left and again under Thursday's note | Told once |
| What you said | Her own words looked like every other row | They stand on a white card, and what a sentence became is green, as drawn |
| Sealed | The arrow of the list was two broken wedges | An arrow |
| A PAN in the say bar | The same two sentences stood in Vidura's line and again in the card | The card says only what is new |
| The first answer | "I will keep writing to the landlord on your list" reads as a promise to write | I will keep “Write to the landlord” on your list |
| What Vidura knows, Find | "From your note “Amma's balcony” Before that: ...", two sentences without a stop | A stop |
| Laptop, ten pages | Small lines stood 12 px to the right of the words above them, and Vidura's line touched the card under it | One edge, and room |

## Wrong, and not mended

**After a choice, Vidura does not say who has not been told.** The philosophy and the drawing `Fit` have "Asha has not been told; that part is yours." The app says "Done. Film with Asha is today 19:30." and stops. The sentence exists in every language and is used only when somebody asks for a message. The lead has decided that it comes back; see the end of this page.

## Different for a reason

| Where | Drawn | Built | Why |
| --- | --- | --- | --- |
| Everywhere | "this phone" | "this device" | In a browser it is not a phone |
| Everywhere | Rows of 33 px, thin edges | Rows of 44, darker edges of fields | A finger, and people who see little (the lead's ruling on sizes) |
| Tasks, Home together, Health, You | Shared, letters for people, "you and Meera", People | Not there; "Arjun holds it" in words | Sharing between two people is not in the first release |
| Bell, Guess, Task, You | "Claude cancels it for you", Helpers | "You cancel it yourself before then" | Helpers come later |
| Reads, Task, Every entry | Mail | Statements and what was said | Mail is behind a switch |
| Every entry | "Zara, Vidura is not sure" | Filed as shopping | The example life has no doubtful entry. The question is built |
| Body | "Weight is easing down" | "Weight is 1.7 kg lower than in October" | No verdict on a body |
| Body, short stretches | December is named | It steps aside | A month never lies on "Now" (C1) |
| Have and owe | "Free to spend" | "Not promised yet", with the day of the balance | A figure from an old balance is no promise |
| Deep work | "Change it" | "Stop this step" | A step can be stopped, and changed by saying it |
| Guess | 19 of 20, "Should I stop asking?" | The guess alone | One answer is no record. The count shows from the tenth, the offer from the twentieth |
| The week cannot hold a task | "Tuesday" and "Next week" | One way and "Leave it for now" | Where only one way is free, leaving it is the other, with its cost (#35) |
| A choice | "Go, and move the review" | The same; with more than one, "Go, and move three things" | In the example three things move. The card above names them |
| A choice | "₹600 from the Goa fund" | Only when a price was said | Nobody says one in the example's sentence, and an amount that nobody said is never put in |
| Another evening out | Her words after the last one like it | Not shown without a model | Which words are like this one is the model's to say. Not seen here: the example has recorded answers for 17 December only |
| The week, phone | A name in every block | What is there every day is an outline without a name | "Win…" every evening is noise. The name is one tap away (the lead, 15:50) |
| Hello | Three buttons | Also what it is, for whom, and "I have used Vidura before" | People have to know before they begin |
| Recovery | "Lose this phone and I cannot let you back in" | Says it only when it is true | Meera has a second device and a passkey |
| How a day closed | "The review and Amma's call moved", "Slept 7h 15m" | "Calling Amma moved", "not seen" | The example life has no record of these two |

## Better than drawn

- **What leaves this device** names the 30 days, and has the button that stops it.
- **Fact:** "Came from" opens the note it came from.
- **What I used** shows what went, word for word.
- **Goal** says what spending does to the next deposit.
- **An empty life** has no empty box. Track, Every entry and Health offer things to say; the rest say one sentence. An empty Notes page has only the bar, as `states.md` asks.

## Decided after the walk

The lead's answers of 22 December, 15:50, are built on `build/walk2`:

1. **What Vidura reads, in a browser** says "Read by your phone. The newest came today at 15:30", and "On" only where it can be read.
2. **The example is looked at on her laptop,** so Sealed and Your devices speak of this device.
3. **The button says what it does.**
4. **"Done, madam. Asha has not been told; that part is yours."** stands after a choice, and after every move or cancelling that touches somebody else, whether it was said, tapped or dragged. Two sentences at the most: what moved stands in the list. With several people it is "Nobody has been told". It is not said where only the person's own errand names somebody, as in "Call Asha" or "a present for Asha". Built on `build/not-told`.

**Open: the last four digits of a sealed card.** They are drawn. For a card those four digits are the whole sealed fact and part of the password to its statements, so showing them would leave nothing behind the lock. The lead has been asked.

## Drawn, and not in the first release

Approve, AskOnce, GroupTask, LogFor, People, Shared, SharedAsk, TasksShared (sharing); Errand, ErrandDone, ErrandNeed, HelpAsk, HelpOffer, HelpReady, Helpers (helpers). Kept and Pin (an answer kept on a page) come later: [issue 52](https://github.com/aasish-r/vidura/issues/52). Map, MemoryMap and Parts explain the design and are no pages.

## Pictures

| | |
| --- | --- |
| The day | ![The day, drawn and built](walk/day.webp) |
| Say, and answers | ![Answers, drawn and built](walk/say.webp) |
| Tasks and the bell | ![Tasks, drawn and built](walk/tasks.webp) |
| Track | ![Track, drawn and built](walk/track.webp) |
| Money and body | ![Money and body, drawn and built](walk/money-body.webp) |
| Notes and You | ![Notes and You, drawn and built](walk/notes-you.webp) |
| The first minute | ![The first minute, drawn and built](walk/first.webp) |
| Laptop | ![Laptop, drawn and built](walk/laptop.webp) |
| Laptop, pages nobody drew | ![Laptop pages](walk/laptop-pages.webp) |
| Dark, phone | ![Dark, on a phone](walk/dark.webp) |
| Dark, laptop | ![Dark, on a laptop](walk/dark-laptop.webp) |
| An empty life | ![An empty life](walk/empty.webp) |

**Not looked at:** a real phone, Safari, large text (the picture tests hold it), the app's own screens on Android, and pages between two states.
