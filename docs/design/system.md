# The design system

Taken from the sources in `docs/design/screens/`. The values are in [`tokens.json`](tokens.json). Where this page and a screen differ, the difference is listed under [What changed from the screens](#what-changed-from-the-screens). Written by R7.

**Proposed** marks what the screens do not show: the dark theme, motion, large text, and most states. The rest is measured from the sources.

![Four screens in the dark theme](dark-1.png)

![Four more screens in the dark theme](dark-2.png)

*The dark theme, repainted over the drawn screens by `spikes/r7/preview.mjs`. It previews the colours, not a built product.*

## The look in five lines

1. Paper and ink. A warm off-white page, white cards, near-black text. No shadows and no gradients.
2. Two colours, each with one meaning. **Green is the plan**: now, the path, what has been chosen or newly placed. **Orange is a cost or a last day.** Neither is ever decoration.
3. Two voices. Newsreader italic is Vidura speaking. Inter is everything else, including the person's own words.
4. Black is weight: sleep at both ends of the day, the main button, the person's own sentence, the line that has been lived.
5. Size carries order. Bold is for the one thing that matters on a page, not for headings in general.

## Colour

The screens use one near-black for five jobs. A dark theme forces them apart, so each job has a name. **Build with the role names. A hex value in a component is a mistake.**

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| `canvas` | #F4F5F2 | #121416 | The page |
| `surface` | #FFFFFF | #1C1F22 | Cards, lanes on the page, fields, plain buttons |
| `column` / `columnToday` | #E9ECE6 / #FFFFFF | #1A1D20 / #262A2E | A day in the timetable / today |
| `track` | #E0E3DC | #30363B | The empty part of a bar, the segmented control |
| `ink` | #15171A | #ECEEEA | Text, icons, a lived line and its points |
| `ink2` | #5B6168 | #A7AEB4 | Second text, times, done rows, things someone else holds |
| `rule` | #DADDD6 | #2E3439 | Hairlines between rows |
| `edge` / `edgeButton` | #C9CDC6 / #AEB4AB | #434A50 / #596168 | A future's outline / a plain button's outline |
| `field` | **#7B827A** | #747C83 | The say bar's outline, a task's ring |
| `action` / `onAction` | #15171A / #F4F5F2 | #ECEEEA / #15171A | The main button, the microphone, a letter that holds a task |
| `said` / `onSaid` | #15171A / #F4F5F2 | #2E3439 / #ECEEEA | The person's sentence |
| `sleep` / `onSleep` | #15171A / #F4F5F2 | #050607 / #ECEEEA | Sleep that happened, and the bands of the day |
| `sleepAhead` | #5B6168 | #2E3439 | Sleep still to come, in the timetable |
| `sleepEdge` | none needed | #596168 | A hairline round sleep, only in the dark |
| `blockDone` / `onBlockDone` | #D5DAD1 / #4A5057 | #30363B / #A7AEB4 | A past block in the timetable |
| `plan` | #1F5C4A | #6CC0A2 | Now, paths, targets, the chosen future, what is new |
| `attention` | **#A94D16** | #EE935C | "last day", "no one yet" |
| `attentionFill` / `onAttentionFill` | #B4541A / #FFFFFF | #EE935C / #15171A | The bell's count, a short night |
| `share1` to `share5` | ink to #C9CDC6 | ink to #434A50 | The five parts of a week on Time |

**Dark theme decisions.** Follow the phone's setting; there is no switch in the app. Sleep stays the darkest thing on the page and gets a hairline, because "dark is sleep" is learned on the first day. The person's sentence becomes a raised grey, since a white bubble at night is a lamp. The main button turns light. Done columns stay quieter than today's.

### Contrast

Text needs 4.5 and a shape that nothing else identifies needs 3 ([WCAG 1.4.3 and 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)). Printed by `node spikes/r7/contrast.mjs`, rounded down, and tested.

| Pair | Needs | Light | Dark |
| --- | --- | --- | --- |
| ink on canvas | 4.5 | 16.41 | 15.81 |
| ink on surface | 4.5 | 17.95 | 14.17 |
| ink on column | 4.5 | 15.05 | 14.49 |
| ink on columnToday | 4.5 | 17.95 | 12.37 |
| ink on track | 4.5 | 13.84 | 10.47 |
| ink2 on canvas | 4.5 | 5.72 | 8.22 |
| ink2 on surface | 4.5 | 6.26 | 7.37 |
| ink2 on column | 4.5 | 5.24 | 7.54 |
| ink2 on columnToday | 4.5 | 6.26 | 6.43 |
| plan on canvas | 4.5 | 7.13 | 8.52 |
| plan on surface | 4.5 | 7.81 | 7.64 |
| plan on column | 4.5 | 6.54 | 7.81 |
| plan on columnToday | 4.5 | 7.81 | 6.67 |
| attention on canvas | 4.5 | 5.10 | 7.88 |
| attention on surface | 4.5 | 5.58 | 7.06 |
| attention on column | 4.5 | 4.68 | 7.22 |
| attention on columnToday | 4.5 | 5.58 | 6.16 |
| onAction on action | 4.5 | 16.41 | 15.37 |
| onSaid on said | 4.5 | 16.41 | 10.79 |
| onSleep on sleep | 4.5 | 16.41 | 17.36 |
| onSleepAhead on sleepAhead | 4.5 | 6.26 | 10.79 |
| onBlockDone on blockDone | 4.5 | 5.73 | 5.45 |
| onAttentionFill on attentionFill | 4.5 | 4.97 | 7.66 |
| field on canvas | 3 | 3.60 | 4.35 |
| field on surface | 3 | 3.95 | 3.90 |
| action on canvas | 3 | 16.41 | 15.81 |
| action on surface | 3 | 17.95 | 14.17 |
| attentionFill on canvas | 3 | 4.54 | 7.88 |
| ink on track | 3 | 13.84 | 10.47 |
| edgeButton on canvas | nothing | 1.93 | 2.93 |
| edgeButton on surface | nothing | 2.11 | 2.62 |
| edge on surface | nothing | 1.61 | 1.84 |
| rule on canvas | nothing | 1.25 | 1.46 |
| rule on surface | nothing | 1.37 | 1.31 |
| blockDone on column | nothing | 1.19 | 1.38 |
| sleep on canvas | nothing | 16.41 | 1.09 |
| sleepEdge on canvas | nothing | 16.41 | 2.93 |

The rows marked "nothing" are hairlines and outlines whose words identify them. Two of the screens' own pairs failed or nearly did: the empty task ring at 1.93, and small orange text at 4.54 on the page and 4.17 on a timetable column.

**Colour is never the only sign.** Orange always sits on words that say the same ("last day", "no one yet"). The path is dashed as well as green. A held task has a filled letter and a free one a dashed ring. The parts of the week carry their hours in figures.

## Type

| Style | Size / line, weight | For |
| --- | --- | --- |
| `voiceFirst` | 28/36, italic | Hello and FirstSay only |
| `voice` | 21/27, italic | Every line Vidura says. 22/28 on a laptop |
| `title` | 24/30, 600 | The name of an opened thing |
| `titleSmall` | 22/28, 600 | An opened note or known line |
| `question` | 18/24, 600 | A question in the bell |
| `future` | 17/22, 600 | The name of a future |
| `card` | 16/22, 600 | A card's heading |
| `body`, `bodyStrong` | 15/21, 400 or 600 | Rows, buttons, sentences, the four words |
| `second` | 14/20 | Under a title, inside a future, the words under the top bar |
| `meta`, `metaStrong` | 13/19, 400 or 600 | Times, days, notes at the foot |
| `label`, `labelStrong` | 12/16, 500 or 600 | Small headings above a group |
| `chart` | 11/14 | Only inside a drawing or the timetable. Never for a sentence |

- **Bundle both fonts.** The drawn screens fetch them from Google, which tells Google who opens Vidura and when. Both are under the SIL Open Font License. The full variable files are 877 KB (Inter) and 496 KB (Newsreader italic); cut them to the Latin sets and two or three weights.
- **Checked in the font files:** both have ₹, €, £, ₦, ₱ and Latin letters with marks, including Vietnamese. **Neither has Devanagari, Tamil or Arabic**, and Newsreader has no Cyrillic. The person's words in those scripts fall to the phone's own font, at the same size with a line height of at least 1.6. Vidura's lines in those scripts are not designed.
- Times and columns of figures use `tabular-nums`. Money keeps the grouping of the currency's home: ₹1,20,000 and $120,000.

## Space and shape

- Text starts 20 px from the edge and cards 16. Rows inside a page-wide list use 20.
- Gaps: 2 to 4 inside a pair of lines, 8 to 12 between parts, 14 to 16 inside a card, 24 to 28 on the first screens.
- Radius says what a thing is: 24 a button, 20 a sentence, 16 a card, 12 a future or a sleep band, 8 a lane, 5 a block, 3 a bar. A sentence has one 4 px corner, at the lower right, where the speaker is.
- **Heights in the screens are minimums.** Never a fixed height on anything that holds words.

## Components

Every component has the states below unless its row says otherwise. *Loading* almost never exists: records are on the phone, and the lead measured a cold start to a full day in 481 to 562 ms on a Pixel 7 with 50,000 records. **No skeletons and no spinners.** Only a model's answer is ever waited for.

| State, for all | Rule |
| --- | --- |
| Pressed | `ink` at 6% over the part, at once. Dark: `ink` at 10% |
| Focus | 2 px `ink` outline, 2 px away. On the web only with the keyboard |
| Disabled | Not used. A thing that cannot be done now is not shown, or says why |
| Offline | No change, except where the last column says so |
| Long text | Rows and titles wrap to two lines, then end in "…". Vidura's lines, the person's words, costs and amounts **never** get cut |
| Large text | See [Text at 200%](#text-at-200) |

### Frame

| Component | Parts and sizes | States |
| --- | --- | --- |
| **TopBar** | Four words at 15 px, 22 apart, 44 high. The current one 600 in `ink`, others `ink2`. Bell 22 px with its count, then the initial in a 30 px ring | Nothing waiting: bell with no count. More than nine: "9+". The initial's target is 48 though it looks 30 |
| **BackBar** | Chevron 16 px and the name of where you came from. At the right, the moment or the parent | Long parent: ends in "…", 50% of the width at most |
| **SubWords** | Goals, Money, Body, Time. 14 px, 2 px underline in `ink` | A word appears only when its page has a card. With one page, the whole row is absent |
| **SubWords, `chips`** | On Tasks: All, Work, then the goals, projects and other tags in use, the most used first, then Shared, each with its count ([273](../decisions/273-goals-are-words-on-tasks.md)). Pills on `surface`, the current one `ink` with `canvas` words, 48 to touch | One row that is pushed aside on a phone, and the current one is always in sight. An arrow at the edge says that there is more, and a tap on it pushes the row. On a laptop it wraps. A long tag ends in "…" |
| **Tags on a row** | On Tasks: 12 px in a thin ring, between the name and the day. Not the word that the page is open on | A phone shows one, the goal before Work and Work before all others, and "+2" for the rest. Where the name needs the room, tag and day stand under it. A laptop shows all |
| **VoiceLine** | `voice`, 20 from the edge, `h1` where the page has no other title | Nothing worth saying: the line is absent and the page closes up. Failed: a fixed line. Reading: "Reading that." in `meta` after one second |
| **SayBar** | 48 high, radius 24, `field` outline, hint in `ink2`. Microphone 48, `action` | Typing: the microphone becomes a send arrow. Listening: the bar fills with the words as they are heard, and the microphone shows a stop square. Offline: the same. Long text: grows to five lines, then scrolls. Always above the keyboard |
| **SaySheet** | Rises from the bar. `surface`, radius 20 at the top. "You could say", then rows of 48 | The page behind fades to 35% and is hidden from screen readers. Six rows at most. The last is always "What can you do?" |

### Words

| Component | Parts and sizes | States |
| --- | --- | --- |
| **Said** | The person's sentence. `said`, 280 wide at most, at the right | Waiting to be read: "waiting to be read" under it. Very long: whole, never folded. Sealed number: dots, with "Nothing was sent" |
| **Buttons** | Main: `action`, 48 high. Plain: `surface` with `edgeButton`. Small: 44 high, 14 px. Text button: 14 px, underlined, 48 target | One main button on a page at most. In a pair of futures in the bell neither is main. Long label: two lines, and the button grows |
| **Undo** | A small plain button where the change was made | Stays until the next change to the same thing, or the day closes. After it: "Back as it was." and the button is gone |
| **Card** | `surface`, radius 16, padding 16, no shadow | Empty: the card does not exist |
| **Offer** | A card with one sentence and one small button | One on a page at most. Ignored twice: it does not return |
| **FootNote** | `meta` in `ink2` | One on a page at most. If it explains how to use the page, the page is wrong |

### The day and the week

| Component | Parts and sizes | States |
| --- | --- | --- |
| **SleepBand** | 40 high, radius 12, `sleep`. "Slept 7h 20m" and "Up 06:30" | Not known, for whoever follows their sleep: "Sleep last night · no data". Ahead: "Lights out 23:15", "7h 30m to 06:45". Short night: in words here, and `attentionFill` in the timetable |
| **DayRow** | 44 least. Time 44 wide, tabular. Name. Detail at the right. A tick when done | Done: `ink2`. Matters most: name in 600, one a day. No hour: "today" in the time place. Moved: "was 19:30". New: "new" in `plan`. Heard offline: "as heard". Someone else's: their letter. Not marked: `attention` |
| **NowRow** | 30 high. Time, a 2 px `plan` line, "now" | The page opens with this a third of the way down. Moves once a minute without animation |
| **WeekStrip** | 10 high, radius 5: sleep, own things, work, free. Two names under it | Nothing placed: sleep and free only. Runs from waking to waking, not midnight to midnight |
| **Timetable** | Hours 27 wide, seven columns 3 apart, 26 px an hour. Blocks radius 5 | The drawn range is 05:00 to 24:00. **It must follow the person:** 19 hours from an hour and a half before their usual waking. Dani's shift ends at 01:00. Blocks under 20 minutes: 9 px high, no name. Clash: side by side, half width each |
| **ClosingNote** | A card: What changed, The line it moved, One thing for tomorrow, Your words | Any part with nothing in it is left out. All empty: no note |

### Tasks and lists

| Component | Parts and sizes | States |
| --- | --- | --- |
| **GroupHead** | 13 px 600, a hairline under it, the letters and kind at the right | Long: wraps. On Tasks: "Today", "Later", "Comes again"; a goal is a word in the row on top |
| **TaskRow** | 48 high (drawn at 33). Ring 18 px in `field`, inside a 48 target. Name. Letter. When | Done: ring filled `action` with a tick, name in `ink2`, leaves at the next open. Last day: `attention`. No day: "no day". Held by someone else: all `ink2`, ring not tappable. Free: dashed ring at the right, "no one yet" |
| **Letter** | 20 or 24 px circle, one letter | Holds it: `action`. Shares it: outline. Nobody: dashed `attention`. Two people with one letter: two letters, "Ar" and "As" |
| **ListRow** | 48 to 58. Name, a second line, a value, a chevron if it opens | Value unknown: "not known" |
| **EntryRow** | Shop, kind, amount at the right | Not sure: becomes a card with the question and two small buttons. Not read: "unread". Not here yet: "not seen yet" |
| **Comment** | Who and when in `label`, words in `body` | A helper's comments have a 2 px `plan` edge |

### Lines and figures

| Component | Parts and sizes | States |
| --- | --- | --- |
| **Lanes** | Up to four lanes, `surface` on the page or `canvas` inside a card, radius 8, 4 apart. Time runs down, months at the left. Lived line 2 px `ink`, path 2 px dashed 4 4 in `plan`, target 4.5 px point | No target: stops at now. Gap: the line breaks, "no data" in the gap. One reading: a dot. None: the lane stands with "nothing yet" and no point. More than four: scroll sideways, months stay |
| **MarkedLine** | One line with its marks named at the right | Marks closer than 14 px: joined as "3 entries" |
| **Bars** | Name, a 6 px bar, a figure | Zero and unknown differ: "0" has an empty track, unknown has no track and the words "not known" |
| **ShareBar** | 14 high, five shares and a dashed part for "not seen" | A share under 2% is left out of the bar and kept in the list |
| **Spark** | About 104 by 40, the same line rules | One reading: a dot. None: now, and the target if there is one |

### Choices

| Component | Parts and sizes | States |
| --- | --- | --- |
| **Futures** | Two cards side by side, 8 apart, radius 16 or 12. Name, what happens, a hairline, "What changes", the costs | Suggested first: a way to fit it in. Touched: 2 px `plan` edge. A cost not known: "I do not know what this costs in sleep", never left out in silence. One cost each: still two cards. "Show another way" makes a new pair in place |
| **Question** | A card: when it matters, `question`, futures, the sealed guess, two buttons | Expired: "Decided itself at 18:00: it renewed." Answered elsewhere: "You answered this on the laptop" |
| **Guess** | Twenty dots, one per answer, a hollow one for a miss | Fewer than twenty: no dots and no offer |
| **Segmented** | You, Meera. `track`, radius 22, the chosen one `surface` | Only on a kept record |

## Motion

The screens draw none. **Proposed:** movement only shows where something went.

| When | What | Time |
| --- | --- | --- |
| Something is filed | The row slides 8 px into its place and fades in. Several: 80 ms apart, in the order spoken | 240 ms |
| Something moves in the day | The row travels to its new place, others make room | 240 ms |
| A future is touched | Only the strip or line that differs is redrawn | 240 ms |
| A line opens | Drawn once from top to now. Then the path | 480 ms, first time in a day |
| The say sheet | Rises with the keyboard | the phone's own |
| Pages | The phone's own back and forward. Nothing extra | |

Never: loops, bounces, counters that tick up, confetti, anything that moves while someone is reading. **Reduced motion** (`prefers-reduced-motion`, or animator duration scale 0 on Android): no travel and no drawing. Things are simply there, with a 120 ms fade at most.

Touch feedback: one light tick when something is kept, one when it is undone. None for navigation.

## The laptop

Drawn in Web, WebTasks and WebWeek at 1,360 wide.

- Header: 32 at the sides, "Vidura" in `wordmark` at the left. The words at the right are **Week, Tasks, Track, Notes**, since the day is always there.
- Two columns, 48 apart, 1,360 wide at most. The day is 340 to 400 wide. The right side takes the rest and is what the words change.
- Day rows are 42 high with a mouse. Tasks are one list, as on the phone, and no longer a column for each goal (1 January 2027).
- The say bar is centred at the bottom, 52 high, 720 wide at most.
- **Proposed.** Under 840 px the phone layout is used, up to 560 wide, centred. An opened thing (a task, a line, an answer) replaces the right side, and the day stays. The bell opens in the right side too, not as a floating panel. An answer about a choice marks the affected rows in the day at the left. That is what the laptop does better than the phone.
- **Keyboard, proposed.** `/` goes to the say bar. Tab runs: say bar, words, day, right side. Escape closes the right side to the last word. Ctrl+Z is Undo. No other shortcuts.
- Not drawn: Notes, the bell and You on a laptop. Use the phone's components in the right column.

## Accessibility

### Touch

Android asks for [48 by 48 dp](https://developer.android.com/guide/topics/ui/accessibility/apps); WCAG 2.2 asks for [24 at least and 44 at its stricter level](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum). We build to 48, and 44 is the floor.

Measured on the phone sources by `node spikes/r7/audit.mjs`: of 420 links and buttons, 91 are lower than 44 px. Most need only an invisible margin. Four need a change:

| Where | Drawn | Do |
| --- | --- | --- |
| Task rows (Tasks, Shared, Work) | 33 to 36 | 48. The page then scrolls; twelve rows no longer fit |
| The task ring | 18, and hidden from screen readers | A real checkbox with a 48 target, named "Done: Book the flights" |
| The initial | 30 | A 48 target round it |
| Blocks in the timetable | 26 for an hour | The whole day column is one target that opens the day. Blocks are targets only on a laptop |

**Dragging is never the only way** ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)). "Drag a block to move it, or say it" is right in spirit; saying it is not a tap, so each block and each kept card also offers "Move" when opened.

### Screen readers

**The day** is one list in the order of time, with "Now, 16:40" as a heading in it, so one gesture jumps there. On opening, focus goes to Vidura's line and not to the first past row.

> "One review stands between you and a free evening." · "Slept 7 hours 20 minutes, up at 6:30." · "7:00, run, 5.2 kilometres, done." · … · "Now, 16:40, heading." · "Pay the electricity bill, today is the last day. Button." · "18:00, Review, Q4 plan, 90 minutes."

**The timetable** is drawn as one picture with one description, so nobody using a screen reader can reach a block. Build it as seven lists, read **one day at a time and not across the hours**:

> "Thursday 17, today, heading, 5 things." · "Slept 7 hours 20." · "7:00 to 8:00, run, done." · "9:30 to 17:30, work." · "18:00 to 19:30, review, new."

Each block has the actions Open and Move. Hour labels are hidden.

**A line** is one stop with a sentence made from its figures, then its marks as a list:

> "Deep work. 2 hours 50 a day now. It was 2 hours 5 in November. The path reaches 3 hours on 31 January. 2 marks." · "8 December, made smaller: phone in the hall till 11."

The lanes read left to right, one lane at a time, not month by month. A gap is spoken: "No data from 3 to 20 November." The words "above" and "below" are not used: say "so far" and "ahead".

**Futures** are read whole, one and then the other, each with "What changes" as a heading. The buttons come after both, so nobody chooses having heard one side.

**Also:** a new line from Vidura is announced politely and does not take focus. A filed row is announced once, all together: "Three things, all kept." The bell reads "Bell, 2 waiting on you". Letters read as names. Vidura's line is an `h1` where the page has no title, and DayWeek needs one, as it has none.

### Text at 200%

Android goes to 200%, and since version 14 large text [grows more slowly than small](https://developer.android.com/about/versions/14/features). Use `sp` for sizes **and** line heights, and `rem` on the web.

**Measured on the drawn screens, in CI, by doubling every text size and line height and leaving the boxes alone.** Text spills out of 21 boxes on 13 of 62 phone screens at 130%, and out of 227 boxes on 48 screens at 200%. At 200%, 57 pages are taller than the phone, so every page must scroll. This is a plain doubling; Android's own curve is gentler for large sizes, so the real figures should be somewhat lower. **The cause is nearly always a fixed height**, which is why heights here are minimums.

![The day at 200% before any change](text-200.png)

| Part | From about 130% up |
| --- | --- |
| TopBar | Two rows: bell and initial above, the four words below. At 200% on the drawn screen **the bell and the initial are pushed off the page** |
| DayRow | The time goes above the name. Detail goes below it |
| SleepBand | Two lines, taller |
| Futures | One above the other, both whole, buttons after both |
| Pair of buttons | One above the other |
| Timetable | Replaced by the list of days with their strips. A seven-column grid cannot hold large text |
| Lanes | One lane across the page, scroll sideways to the next. Labels on their own row above |
| `chart` text | Grows to 150% at most. The spoken sentence and the marks carry the rest |
| TaskRow | The day goes under the name |
| SayBar | Grows. The microphone stays 48 |

## Screens, components and data

Data names follow R6's draft: things by role, happenings by act, effects by kind. "Later" is after the first release.

| Screen | Components | Data |
| --- | --- | --- |
| Hello | VoiceLine (first), Buttons, SayBar | Writes the address: a known line, always sent |
| FirstSay | VoiceLine (first), rows, SayBar | Nothing |
| FirstDone | BackBar, Said, VoiceLine, Card, Undo, Offer | What one sentence made |
| Main, DayWeek | TopBar, VoiceLine, SleepBand, DayRow, NowRow, WeekStrip | Happenings of the day; tasks due with no hour; rhythms; sleep readings; count of tasks with no day |
| Night | The same, ClosingNote | The day's happenings, one line's effects, what was said |
| Week | BackBar, VoiceLine, Timetable | Seven days of happenings and rhythms; tasks with no day |
| Said | BackBar, title, rows | `said` happenings and what came `from` them |
| Say | SaySheet over any page | Fixed list for the page and hour |
| WhatNow | Said, VoiceLine, Card, rows | Open tasks, their windows, the gap until the next fixed thing |
| PlanWeek | Said, VoiceLine, rows, Futures, Undo | Tasks with no day; the plan as one change |
| Ask, AskAgain | Said, VoiceLine, Futures, Buttons, quote | A worked-out pair, not saved until chosen; the last `said` after a like choice |
| Fit | Said, VoiceLine, DayRow with "was" and "new", Undo | The one change and its moves |
| SealCatch | Said with dots, VoiceLine, Card | Nothing stored until "Seal it" |
| Bell, Guess | Title, Question, Futures, Guess, ListRow | `question` things; guess and result; tasks with no day |
| Tasks, TasksWork, TasksShared | TopBar, SubWords, VoiceLine, GroupHead, TaskRow, Letter | Tasks by tag, parent, holder; counts now and a month ago. Shared: later |
| GroupTask | Title, Letters, VoiceLine, Comments, Buttons | One shared task and its comments. Later |
| Task | Title, VoiceLine, Card, Comments, Buttons | A task, the paper it came from, comments |
| Lines, Money, Body | TopBar, SubWords, VoiceLine, Lanes, Card, ListRow | Lines on that page, effects by week, targets, committed happenings ahead |
| Time | ShareBar, Bars, Spark | Time effects of the last week by kind; what was not seen |
| Goal | Title, VoiceLine, Spark or MarkedLine, TaskRow, ListRow | A goal, its children, effects that `serve` it |
| LineFocus, LineMoney | Title, MarkedLine, Card, Bars | One line, its marks, the step in play, effects by kind |
| Entries | Title, EntryRow, question | Money happenings by day |
| HaveOwe | Title, ListRow | Dated balances of accounts, funds, loans |
| BodyIssues | VoiceLine, count cards, ListRow | Counts by month; today's tablets; appointments; files |
| Health | Title, GroupHead, ListRow | Known lines, rhythms, tasks and files about the body |
| Pin | Said, VoiceLine, Bars, Button | An `ask` kept as a card |
| Notes, Note | TopBar, tags, rows; title, text, files | Notes, `said` that became nothing else, files |
| You | Title, ListRow in groups | Counts only |
| Known, KnownCard, KnownAbout, Fact | Title, ListRow, FootNote, Buttons | Known lines by subject, their source, what they replaced, their uses |
| Used | Title, rows in groups, FootNote | The `uses` effects of one answer; what was left out |
| Find | Said, VoiceLine, rows | Search over words, notes, known lines |
| Sealed, Recovery | Title, ListRow, Buttons, FootNote | The sealed keyring. Never a value until a fingerprint |
| Reads, Leaves | Said or title, ListRow, Cards | What is connected, last read; fixed text |
| People | Title, Letters, ListRow | People, groups. Later |
| Helpers, HelpOffer, HelpAsk, HelpReady, Errand, ErrandNeed, ErrandDone | Title, VoiceLine, Card, Comments, Futures | One task with a helper on it and its comments. Later |
| AskOnce, Approve, LogFor, Kept, Shared, SharedAsk, HomeGoal | Said, VoiceLine, Cards, Lanes, MarkedLine, Segmented | Records about or with another person. Later, except a record for someone in your care, which stays with the keeper |
| Web, WebWeek, WebTasks | The day, and one of the above at the right | The same data |

## What changed from the screens

| Change | Why |
| --- | --- |
| The task ring and say bar outline are darker | The ring was 1.93 against the page and needs 3 |
| Small orange text is #A94D16; fills stay #B4541A | 4.17 on a timetable column needs 4.5 |
| Task rows 33 to 48 | Touch |
| The person's words in AskAgain are in Inter, not Newsreader | The rule says Newsreader is Vidura's voice. In italic their sentence looks like its opinion |
| 19/25 and 20/26 become 21/27; #DDE1DA becomes #E0E3DC | One-offs |
| "Weight is easing down" becomes a figure and a date | It is a verdict on a body. For Nadia, losing weight means she is ill |
| The address on far fewer lines | [voice.md](voice.md) |

**Ruled by the lead on 22 December.** The cycle's expected days are drawn only as "your usual, 28 days", and only when past cycles are regular. I would call it regular when the last three lie within a few days of each other; that number is mine and needs a check. For everyone else the line stops at now.
