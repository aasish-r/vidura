# The first minute and the first week

What a person sees and what Vidura says, from the first open to the first Sunday. By R7. It keeps the three drawn screens (Hello, FirstSay, FirstDone) and changes some words and the order of two system prompts. Nothing here adds a screen, a mode or a setting.

## What goes wrong today

Walking the eight [personas](../personas/README.md) through the drawn screens on paper found six places to trip.

1. **The fingerprint comes before the reason.** The canvas note says it follows straight after Hello. Shanta's bank told her never to do that. Ingrid leaves. Nobody has anything worth locking yet.
2. **Hello does not say that this is an AI, or that words leave the phone.** Ingrid looks for it first. The model provider's [usage policy](https://www.anthropic.com/legal/aup) also requires telling people that they are dealing with an AI, at the start of a session or in the interface.
3. **Two of the six examples cannot be answered on the first day.** "Where did my money go this month?" and "Can I take Friday off?" need records. A person who taps one meets an empty answer in the first minute.
4. **Tapping an example files somebody else's life.** "Tap one to try it" on "Remind me to take my tablet at eight in the morning" would put a tablet in Kabir's day.
5. **The first promise cannot be kept as drawn.** "I will ask about the tablet at eight each morning" needs leave to notify. On Android 13 and later a new app's notifications are [off by default](https://developer.android.com/develop/ui/views/notifications/notification-permission) until the person allows them. Nothing on the screen asks. An inexact alarm may also arrive [up to an hour late](https://developer.android.com/develop/background-work/services/alarms); an exact one needs a permission that a new install does not have. So it is said only where the phone has allowed it. Elsewhere: "I will put the tablet in your day at 08:00 each morning", and in a browser also: "This page cannot ring, so I cannot call you then."
6. **The money is in rupees and lakhs for everyone.**

## The first minute, word for word

### Hello · 0 seconds

> **I have used Vidura before**

This stands above everything, small and underlined. Whoever comes back has read the rest once, and at a slow reading speed that page was most of the wait. One tap asks for their own lock. (23 December, I1.)

> *Good evening. I am Vidura. I keep track of things so that you do not have to.*

Under it, in `meta`, new:

> I am software that uses AI. Your records are kept locked. To understand a sentence I send it to an AI model, with the names and account numbers I recognise swapped out first. **What leaves, and when**

The last four words open the page that already exists. This is the whole of the notice: no box to tick.

> How should I address you?

Three buttons, in the order set by the phone's region: see [voice.md](voice.md). "By my name" does not open a new screen. The say bar takes the keyboard, its hint changes to "Your name", and Enter goes on. Anything else typed in the bar is taken as the answer.

If the hour is unknown or odd, "Good evening" becomes "Hello". Between 23:00 and 05:00 it is always "Hello".

### FirstSay · about 8 seconds

> *{Address}, then. What should I keep an eye on? One thing is enough, or everything at once.*

With no address: *What should I keep an eye on? One thing is enough, or everything at once.*

> People say things like

| Example | Why it is here |
| --- | --- |
| Dentist on Tuesday at four, and call the landlord | Shows that a messy sentence is welcome. **First in the list** |
| Remind me to take my tablet every morning at eight | The commonest daily thing, and it repeats |
| Paid 600 for dinner | Money with no symbol: the currency is the phone's |
| I want to save for a trip by March | A goal, and Vidura asks how much |
| Count my headaches | Something watched, with no target |
| What can you do? | For people who want a list |

> Tap one to change it, or say your own.

**A tap puts the words in the say bar, with the cursor at the end. It files nothing.** The other two examples, and "Plan my week", move to the say bar's own list, where they appear once there is something to answer from.

### The sentence · about 20 seconds

The words become the dark bubble at once. Beneath it the results land one at a time, 80 ms apart, as the phone files them. No spinner in the first second. After that, one line in `meta`: "Reading that." After sixteen seconds the phone stops waiting and says the offline line; the words are already kept. (Most sentences are read in two. Why sixteen: [041](../decisions/041-sonnet-reads.md).)

### FirstDone · about 25 seconds

> *Three things, all kept. The landlord still needs a day.*

The card "Now in your Vidura", with where each thing went, and Undo. Then **one** offer, the first of these that applies:

| Order | If | Vidura says | Button |
| --- | --- | --- | --- |
| 1 | Something will ring: a medicine, a task with an hour, or whatever somebody wants to be reminded of. Not an appointment by itself | To ring you at eight, I need your phone's leave. | Allow |
| 2 | The browser may forget, or this is the third thing kept. Again after a week, while one lost device would take everything | Lock this with your fingerprint, the way you unlock your phone. Your phone checks it, and I never receive it. Your records can then open on your other devices too. | Lock it |
| 3 | A connection bears on what was said | Doctor's appointments can come from your calendar. | Connect |

> That is all the setup there is.

This line is said only once something besides this one device opens the records.

If the phone says no to 1: *Then I will not ring. The tablet waits in your day.* It is not asked again unless the person asks for a reminder.

**Clock target.** Someone who says one sentence is on FirstDone within 45 seconds of the first open, having met no system prompt that they did not cause.

### Why the fingerprint can wait

R2's design already gives the phone a key that needs no fingerprint, and a device key that proves which phone is calling. So the first records can be locked, and as I read R1 and R2 even sent to the vault, before a passkey exists. The passkey is what lets a *second* device in. That is a benefit to offer, and not a toll.

The cost: until the passkey exists, a lost phone loses everything. That is a few minutes of records, and the offer comes with the third thing kept. On the web the offer comes straight after the first sentence, because a browser may clear its storage.

If R1 or R2 finds that this cannot be done, the fallback is: Hello, FirstSay, the sentence, **then** the fingerprint, then FirstDone. The person has still spoken first.

**The invite.** R1 lets nobody start a vault without an invite code. On the web the code is in the link and is never shown. In the Android app a friend may have to type it. Then Hello comes first and complete, and the say bar's hint becomes "The code from your invite". With no code: *This is open only to invited people for now. You can look around, but I cannot answer yet.*

## Value with nothing connected

Everything in the first week works from what is said. In order of how soon it pays:

1. A messy sentence sorted into the right places, with one Undo. **First minute.**
2. A reminder that comes at the right time and stops when answered. **First morning.**
3. "Did I take it?" answered plainly. **First day.**
4. Your own words found again, with the date. **Second day on.**
5. What an evening costs, once the week holds five or six things. **Third or fourth day.**
6. A week placed around what is fixed. **First Sunday.**

Every page of Track has its frame from the first day: the months, now, and its lanes. One reading is a dot on Now, two are joined (the owner, 27 December 2026, #184).

## The first week, day by day

**One offer a day at most, and none on a bad day.** An offer that is ignored twice does not come back. A bad day: words of anger, sadness, fear or pain on it, a day that was cleared, and the week after a death or after the care page. One thing is still asked then: for leave to ring, under a medicine that could not ring without it.

Held by: `packages/engine/test/promises.test.ts` "on a bad day nothing is offered"; `packages/engine/test/promises.test.ts` "on a bad day a tablet that could not ring"; `apps/web/e2e/words.spec.ts` "leave to ring is asked"

| Day | What Vidura may do unasked | Words |
| --- | --- | --- |
| 1, evening | Close the day if anything was kept | *A first page. Three things kept, and the dentist is on Tuesday.* |
| 2, morning | Show the day. No night was ever told or measured, so there is no band about sleep (the owner, 31 December 2026). Once there is one, a missing night reads "Sleep last night · no data" | Line: *The dentist is at four. Nothing else is fixed.* |
| 2, first reminder | Ring once, and once more after 30 minutes. Answered on the lock screen | "Tablet, 08:00." Buttons: Taken, Later. Nothing about what the tablet is for |
| 3 | Offer the health hub, if sleep or steps were mentioned | "Sleep can come from your phone's health hub." |
| 3 or 4 | Put a question in the say bar's list, once six things are in the week | "Can I take Friday off?" |
| 4 | The recovery key. **The same day as the fingerprint** if this is the only device and the passkey cannot open the vault (R2) | As drawn |
| 5 | Offer to read bank mail, if three payments were typed | "You have typed four payments. A statement from your bank could do that." |
| Any, once | Offer the "Say it" tile on the phone, after the third sentence that was spoken. Shown on one day only, and never again after a no | "“Say it” can stand among your phone's quick settings. One press there, and I listen." |
| 6 | Nothing | |
| 7, Sunday, after 17:00 | Offer to place what has no day | *Three things have no day. Shall I place them?* With one thing, its name: *Call the landlord has no day. Shall I place it?* |

**Two silent days:** nothing. **A week of silence:** nothing. There is no "we miss you". On the return, the day opens at now, one line says what has a date this week, and the days between are blank and not counted. "The rest can wait" is said only when it is true: not beside a medicine, and not beside something that is late.

Held by: `packages/engine/test/promises.test.ts` "after weeks away one line says"; `packages/engine/test/promises.test.ts` "beside a medicine nobody is told"

## Eight walks

Written by reading the screens as each person. **No real person and no running product was involved**, so these are predictions to test.

| Who | Says first | The first "oh" | Where they would trip | Still here on day 7? |
| --- | --- | --- | --- | --- |
| Grace | "Kamau wedding 9 Jan, 60k, half paid" | One sentence held a day, a price and a debt | Her money arrives by SMS, which Vidura does not read. She must say each payment. Income has no monthly shape, so a path of equal deposits is wrong for her | Yes, if speaking a payment takes three seconds |
| Ingrid | Nothing. Opens "What leaves" | The page admits something unflattering | No way to take everything out and leave is drawn | On trial. One invented fact ends it |
| Dani | "dentist monday, text landlord abt the heat, marco has my saturday" | Three places, no questions | After midnight "tomorrow" means after sleep. The timetable column runs 05:00 to 24:00, and their shift ends at 01:00 | Yes, if day 23 does not scold |
| Rosa | "papá toma su pastilla a las 7 y a las 8 de la noche" | It is filed under him | One reminder after "given" and she stops trusting it. The first build speaks English | Yes, for the clinic answer |
| Nadia | "I have UC. Count the nights I'm up and any blood" | It counted, and said nothing else | "Weight is easing down" would lose her. So would a drawn "expected" period | Yes, once the consultant has read the page |
| Kabir | "aaj 340 udaa diye canteen mein" | "₹340, food, today." No remark | A slow first screen. A loan to a friend counted as spending | Perhaps. Money pulls him back near the 20th |
| Shanta | "I take thyroid tablet before breakfast and BP tablet after" | "Did I take it?" has an answer | At 200% text the bell and her initial leave the screen (measured on the drawn screens) | Yes, if Anjali does not have to ring |
| Thiago | "add Camila" | None on day one | Sharing is after the first release | Only with an honest line and a reason to wait |

What the walks change:

- **Thiago's no must come quickly.** "Add Camila" answers: *I cannot share between two phones yet. I have written down that you asked. I can keep both your weeks here, on this phone.*
- **"Did I take it?"** needs three different answers: taken, with the time; not marked; and not due yet. "Not marked" must never read as "not taken".
- **Rosa's record for her father** is the case the philosophy leaves open. The first build should allow it as drawn for "someone in your care", since that is who will come.
- **Leaving.** "Forget everything" should work from the say bar on the first day. The drawn screens are silent on it; the lead has put it in the first build. "Give me everything" was in it too and is out for now, by the owner's word of 25 December 2026.

## Three moments worth making extraordinary

People praise relief and honesty in their reviews, and leave over price tricks, work and nagging (figures in [r7.md](../research/r7.md)). These three are chosen because in the reviews I read nobody praised another product for them, and because each already has a screen.

### 1. Everything at once (FirstDone, and every day after)

Someone empties their head in one breath, and it lands in the right places while they watch.

- The untouched sentence stays on top, so trust can be checked at a glance.
- Rows land in the order spoken. Each says where it went: "in your day", "on Track", "no day yet".
- At most one question, and only if a row cannot be filed without it. The others are already kept.
- One Undo for all of it, and a tap on a row changes that row.
- **Bar:** first row within 1.5 seconds for half of all sentences, five things in one sentence handled, nothing lost offline.

### 2. The cost, seen (Ask, Bell, PlanWeek)

**A wish, and not built** (the lead, 23 December 2026). Until it is, a future says its costs in words.

Today the two futures are two lists of words. The philosophy promises more: the Goa line "bends by ₹600 in one future and stays whole in the other". Nobody drew the bend.

- Inside each future, under "What changes", draw the parts that exist: the `strip` for a day that moves, or a short length of the line for a goal that bends. Same component, 10 to 40 px high. Nothing new to learn.
- Touching a future marks it with the 2 px edge and redraws only what differs, in 240 ms. With reduced motion it simply changes.
- After the choice, the day itself shows what moved, with Undo. No further word about the cost.
- **Bar:** a person can say what each way costs after five seconds, without reading aloud.

### 3. Your own words, at the right moment (AskAgain, Night)

Nobody else hands you back what *you* said the last time you stood here.

- Only their words, whole, with the date. In quotation marks and in Inter: the drawn screen sets them in Vidura's own italic, which makes them look like Vidura's opinion.
- Once per choice. Only from a choice of the same kind, with the same person or the same cost.
- **Never** words said in anger, grief or pain, unless asked for. If the phone cannot tell, it stays silent. So nothing about health is quoted, nothing said on a bad day, and nothing in a script the rules cannot judge. Held by: `packages/engine/test/promises.test.ts` "words of anger, grief or pain never come back"; `packages/engine/test/promises.test.ts` "what was said after the last choice"
- Both ways: the evening they were glad of, and the one they paid for.
- **Bar:** in testing, "how did it know that?" and never "why is it bringing that up?"

### One more, found on the way: the page for the doctor

Of 145 recent five-star reviews of two symptom trackers, 31 mention a doctor, a medical team or a provider (counted by keyword). Vidura already has the parts: a question, an answer, and "Keep on Body". Saying "Make a page for Thursday's consultant" should give counts, dates and gaps, with no opinion, ready to show or print. I suggest it as the first thing we show to strangers with a long illness.
