# 237: The emergency number is a large button too

**31 December 2026. The owner decided it.** Asked whether 112 should be as large as the line for people in distress: "Yes, make 112 a large button too".

Held by: `packages/engine/test/care-first.test.ts` "the line to talk to is that of the country the phone is in now"; `packages/engine/test/care-skip.test.ts` "opens with its numbers"; `apps/web/e2e/care-skip.spec.ts` "both numbers are large buttons", "it opens without a connection too"; `apps/web/e2e/say.spec.ts` "its emergency number"

## The choice

- **Two buttons of one size.** The number, whom it reaches, and a line below: "Call 14416, Somebody to talk to" and "Call 112, Emergency help. For danger right now." One tap opens the phone's dialler with the number in it, as before. The sentence that held 112 in smaller text is gone, because the button says the same.
- **The order stays.** The AI has one act for every danger, so the page cannot tell a body from somebody who may end their life ([235](235-the-help-page-can-be-closed.md)). The words on the buttons do the telling.
- **Both are in sight when the page opens.** With large text or a long sentence it opens just far enough on, and stays where it is once somebody has touched anything.
- **The country's own number, as before.** Where there is no line to talk to, the emergency number stands alone, once. Where the country is not known, no number is called the emergency number, and the page says to call the local one.

## Weighed

- **112 first.** Right for a pain in the chest. For somebody who may end their life, a person to talk to is the easier call, and the page does not know which it is.
- **The numbers above the words and Vidura's line.** Always in sight, but the page would begin with a number and not with an answer, and what is seen and what is read aloud would come in another order.

## Four questions

What new can be read, and by whom: nothing. Who could misuse it: nobody more than before. What happens when it fails: a number stands further down the page, as before.

## What would change our mind

A doctor or somebody who has lived through this who takes the wrong button, or an act of the AI that says which danger it is: then the order can follow it.

**Not checked.** No number was dialled, and no doctor has read the words. On the narrowest phones, 320 wide, with text at twice its size the first button and the second number are in sight and the words under it are not.
