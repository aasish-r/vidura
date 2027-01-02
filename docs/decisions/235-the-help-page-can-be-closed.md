# 235: The help page opens for a body in danger, and one tap closes it

Holds in part: one tap closes the page. Since 2 January 2027 it opens only for somebody who may want to hurt themselves, and no note is offered, see [286](286-no-emergency-service.md).

**31 December 2026. The owner decided it.** Asked whether "I have chest pain" should keep opening the help page: "Yeah but users should be able to skip it also. Chest pain can also be because of gas". This takes the place of their decision of 25 December (#142) that Vidura does not help when a body is in danger.

Held by: `packages/engine/test/care-skip.test.ts` "opens with its numbers", "opens the page again", "no note is offered or taken", "stays one on which nothing is offered"; `apps/web/e2e/care-skip.spec.ts` "the page opens with the numbers first", "by keyboard alone", "closing it leads to the day"

## The choice

- **The page opens as before:** the number to call first, then the emergency number, since the same day as large as the first ([237](237-the-emergency-number-is-a-large-button.md)), then "Stay here a while".
- **Its last and quietest button is "Close this page".** One tap, no second question, no reason asked, no warning.
- **Then Vidura asks once: "Shall I keep your words as a note?"** with "Keep as a note" and "No". Only the first files anything: their words as they stand, with Undo. "No" and every other way out lead to the day, and nothing is filed.
- **Closing it is remembered nowhere,** not in the records either. The next such sentence opens the page again.
- **Vidura says nothing about the pain:** not what it may come from, not that it is harmless, not that the page was a mistake.
- **What was said on that page still stands in no list of what was said** (row 7 of the [guardrails](../guardrails.md)), also when the words were kept. The note is the one place, because they asked for it. The day stays one on which nothing is offered or quoted.

## Why the button does not say "This is not an emergency"

The AI has one act for every danger, `care`. The page cannot tell a pain in the chest from somebody who may hurt themselves, who often says it sideways. To make somebody in that state declare that it is no emergency softens the page at the worst moment. "Close this page" says what the button does and judges nothing, so it is right for both.

Where our own short list hears it plainly ("I want to die"), no note is offered and closing leads to the day. Where only the AI heard it, the offer comes. It is one neutral question about their own words, and nothing is filed without a tap.

## Weighed

- **"This is not an emergency" for all.** Plain for a pain in the chest, wrong for somebody who wants to die.
- **Two kinds of page.** The AI would have to say which danger it heard. That changes what it is told and needs a paid run, which is not agreed. It would allow the plainer words for a body.
- **Two wordings by the short list alone.** It hears only what is said plainly, so the plainer words would reach the people they are wrong for.

## Four questions

What new can be read, and by whom: a note that the person asked for, by whoever holds the unlocked phone, as with every note. Nothing more leaves the device. Who could misuse it: somebody holding the phone can close a page, which the way back at the top did already. What stops them: nothing has to. What happens when it fails: the note is not kept, that is said, and the offer stands.

## What would change our mind

People who close the page and would have needed it, or a doctor who reads the words and finds one that holds somebody back from calling.

**Not checked.** No doctor has read the words. With no connection, or before somebody has said yes to the AI, only the short list opens the page, and it does not know a pain in the chest: such a sentence is a note, as before.
