# 223. The phone looks which app is in front only while a focus runs, and asks over it

27 December 2026, V3, for #191. The owner said yes to focus and to the two leaves it needs. The record is [222](222-focus-is-a-clock-that-runs.md). Drawing: `pictures/focus` on the branch `kept/for-later`, "FocusAskPhone".

## The choice

- **A watcher that lives as long as the focus.** Android's service with a notice, "Focus until 11:30". Once a second it asks Android which app came to the front (usage access, which the screen time has already). With a dark screen it does not look at all. At `last` it ends by itself, also when nobody told it anything.
- **The question is a card over the app,** drawn by the phone itself from words that the core wrote. The app is open under it all along. Back to the work, open it for five minutes, or the back gesture: none needs an answer.
- **It never locks anybody out.** No leave, an app that forbids windows over it, a card that cannot be drawn: then the app is simply open.
- **Without the leave to draw over apps** a silent notice asks the same, with room for three of the answers and none for own words.
- **What it remembers** is the focus and which app is quiet until when: one locked file, gone with the focus. An answer goes to the records through the inbox, like "Taken" under a reminder.

Held by: `apps/android/test/shell.test.ts` "which app is in front is looked at only during a focus somebody started". The rules of when are tried in Kotlin (PullTest), each with a planted fault, and the whole of it on the emulator (device.ts, "Focus:").

- **Own words are looked at once before they are put away,** by the app's own short list for danger (`care.ts`), in Android's small engine ([218](218-a-closed-phone-looks-at-its-groups.md)). Nobody is left alone with such words: Vidura opens and answers them as if they had been said there, with the page of numbers, whatever was pressed. The words are handed over in memory and stand in no intent, and they are no reason that is counted. The engine has no network, and where it gives no answer in two and a half seconds the app looks when it has the words. Held by: `packages/engine/test/care-alone.test.ts` "words that nobody should be left alone with are heard on a closed phone".

## Security

- **What can be read that could not be before:** nothing new of the phone. Which app is in front, Android told us before with the same leave. New is that we may draw over other apps.
- **Who could misuse it:** a fault of ours could cover another app. The card is one window with one question, one file draws it (a test holds that), and it goes away by a tap, by the back gesture and when the app under it goes.
- **What stops others:** neither the service nor its buttons can be reached by another app. The notice names what somebody works on only on an open phone.
- **When it fails,** nothing is asked.

## Weighed

- **An accessibility service.** It hears at once which app opens, and it could read every screen. Far too much for one question.
- **The card as a page in a web view.** The same drawing as in the app for free, but a second browser over somebody's app, slower to appear, and one more thing that can break.
- **Blocking the app,** as other apps for focus do. The owner's rule is the opposite.

## What would change our mind

What it costs the battery on a real phone, which nobody has measured yet. Then it looks less often.
