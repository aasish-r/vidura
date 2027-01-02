# 262: A phone asks at each ring whether it was settled elsewhere, and Google's wake-up goes through Google's own library

**1 January 2027.** The owner, asked whether the phone may look by itself about every half hour: "Let's do every 5 minutes?" And then: "Then how are whatsapp type apps working? Maybe we can also send events instead of polling". It goes on from [248](248-a-closed-phone-hears-of-other-devices.md).

Held by: `packages/sync/test/google-off.test.ts` "a closed phone looks by itself, and Google wakes nobody"; `workers/vault/test/rules.workerd.test.ts` "a phone is woken with nothing of anybody in the message", "without the key for it Google is asked nothing"; `apps/web/test/privacy.test.ts` "what our server learns of a phone that looks"; `packages/engine/test/wrong.test.ts` "went quiet because it was settled on another device"; `apps/android/test/shell.test.ts` "no part of the build watches"

On a simulated phone: `apps/android/device.ts`, "At the moment of a ring" and "A closed phone".

## Why not every five minutes

Android repeats work of a closed app every 15 minutes at the most often, and holds it back while the phone sleeps. Alarms could come more often, at most once in nine minutes by its guide, and they are the same alarms that the reminders need. So nothing here ever uses an alarm of its own.

## The choice: three nets

1. **At the ring.** The alarm goes off and **it rings, on its minute.** Only then the phone asks our server whether another device changed something, for four seconds to reach it and four to hear it. Marked, moved or deleted elsewhere, the notice goes and the tone with it. The tone grows from nothing ([253](253-reminders-ring-like-a-gentle-alarm.md)), so little of it is heard. No connection, no answer, a list that does not open, or one whose writer had not read all that the phone knew: it goes on ringing.
2. **In between,** every 15 minutes with a connection, which also brings what was set elsewhere. Android makes it less often while the phone sleeps. An open app hears of a change at once, over the line that it holds anyway.
3. **An event.** Another device leaves a new list, our server tells Google, Google wakes the phone, and the phone looks. **Built and switched off.**

**Nothing waits for the look.** It has a thread of its own after the alarm is over, because the next alarm would wait behind a receiver that is still busy. The phone is held awake for ten seconds at most.

**Of several that ring at one minute Android plays one sound.** When that one is settled elsewhere, its sound goes too, and a tablet that nobody took would stand there in silence. So what still rings begins its tone once more.

**What stays as it was:** a tablet that was put off for an hour in a browser still rings on the phone, because that is written down nowhere ([254](254-a-ring-can-be-put-off.md)). After a restart the phone rings and does not ask until it was unlocked once.

## Google's wake-up: which way

| | As a browser is woken (built in December) | Google's library for messages *(chosen)* |
| --- | --- | --- |
| Described by Google | nowhere for an app | yes, and its guide for sleeping phones asks for it |
| Did it work | no: each address was called gone | not tried: it needs a project of ours |
| New in the app | nothing | `firebase-messaging` 26.0.3 and what it brings: a number for the installation, and a part that could send measurements, which is told not to |
| New at our server | nothing | one secret, `WAKE_KEY`: the key of an account at Google that may send messages to our app |
| What Google gets | an address is asked for; no project, no account of ours | besides: that it is our project, and a number for this installation of the app, which Google keeps until the app gives it back, and up to 180 days more |

The December way is gone from the code. Analytics is not in it, nothing of it begins by itself, and without the names of a project (`apps/android/wake.json`) it does nothing. Google's newer kinds of message are a preview, so they are not used. The phone is named by the number of its installation, because the older name for it is being given up.

**As long as it is off,** the library, its right (`c2dm.permission.RECEIVE`) and its receiver are in the debug app alone, and the app that people install has none of it. Our server asks Google nothing without `WAKE_KEY`.

**The message says `look` and nothing else.** It is sent as urgent only when something within eight hours has changed, because Google slows down urgent messages that show nothing to the person. All others wait until the phone wakes by itself. That is why the look at the ring stays, whatever Google does.

### To switch it on

1. At Google: a Firebase project with Analytics off; in it the Android apps `day.vidura.app.debug` and `day.vidura.app`; a service account whose one role is "Firebase Cloud Messaging API Admin", and a key for it.
2. The four public names of the project go into `apps/android/wake.json`. They are in every app and are no secret. The key for the app is limited at Google to our two apps and to the two services that the library asks. The service account's key goes to our server as `WAKE_KEY` and nowhere else.
3. Once on the owner's own phone with the debug app. Nobody else before that.
4. `debugImplementation` becomes `implementation`, the two parts of the debug manifest go into the main one, `src/debug/.../Woken.kt` takes the place of the one in `src/release`, and `shipped.txt` is written anew.
5. The page about privacy says what Google learns (the table above and the one in 248). Words for it lie ready below.
6. What holds today that it is off is turned round in the same commit, so that it holds that it is on: `packages/sync/test/google-off.test.ts`; in `apps/web/test/privacy.test.ts` the line that lets the page say nothing of Google; in `apps/android/test/shell.test.ts` the one line of Firebase that the build may have, and that `shipped.txt` has none; in `PhoneSafeTest.kt` the right `c2dm.permission.RECEIVE`, which goes from `forTests` to `ours`; the planted fault "the app that people install asks to be woken by Google" in `tools/safe/breaks.mjs`. And the texts: `docs/server.md` (the phone's address at Google, and `WAKE_KEY`), and the head of `packages/sync/src/closed-phone.ts`.
7. Online in this order: our server with its key, then the page about privacy, then the Android app. An app before its server is not woken and looks by itself, as today. An app before the page would tell Google something that nobody has read.

**Words for the page about privacy,** written for the older way on 31 December and brought up to this one on 2 January 2027. Nobody has read them yet, and whoever switches it on checks them against what the library really sends:

- In the list of what our server can see, with the locked list for a phone: "and the phone's address at Google".
- After "Your phone also hears of what you set, move or tick on another device while its app is closed": "So that it hears of it sooner, our server asks Google to wake the phone, with a message that says "look" and nothing else. Google learns that Vidura is on that phone, when something that rings was changed on another device, and whether it is about the next eight hours. It does not learn what it is or for which hour. Google knows whose phone it is. It keeps a number for this installation of the app until the app gives it back, and up to 180 days more. If you do not let the app ring, none of this happens."

## Tried on a simulated phone (Android 17, in its deepest sleep, app closed and locked, 1 January 2027)

- The sleeping app alone did not reach our server. A moment later, at a ring, it did: Android lets the app through whose alarm has just gone off.
- Three reminders at one minute, all on the screen within half a second of it. The one that was ticked on the computer and the one that was moved there were gone after 0.9 seconds. The third went on, and was heard. The moved one rang at its new minute.
- With a server that takes the line and never answers, and with no connection at all: each rang on its minute and went on.

## The four questions

- **What can be read that could not be before, and by whom?** Our server hears the phone ask each time something begins to ring. So whoever runs it, or breaks into it, could learn the minute of each ring, and not what it is. No table keeps it, and the line in the log names nobody. Before, it knew such minutes only of browsers that may ring. Google: nothing, while it is off.
- **Who could misuse it?** Whoever breaks into our server could keep a list back or hand out an older one, or not answer. Somebody who steals `WAKE_KEY` could wake phones for nothing.
- **What stops them?** A list opens only with a word that stands in the person's locked records, so our server can make none and silence nothing. The phone takes no older list than its own. A message from Google is not read: it starts the same look as the clock does. The receiver takes it from Google's service alone.
- **What happens when that fails?** It rings. A needless ring is the harm, and never a missed one.

## Weighed

- *Asking a moment before the minute, and then not ringing at all.* No sound for what was settled. But it needs a second alarm for each ring, out of the same allowance, and on a phone that sleeps the two may come together or the second late.
- *Waiting with the sound until the answer is there.* Quieter, and each ring would be late by as long as the connection is bad.
- *A line of our own that stays open.* It needs a notice that never goes away, which only the owner could allow, and costs battery.

## What a simulated night costs

Three real hours on 1 January 2027: Android 17, the app closed, locked, unplugged, nobody touching it, nothing due to ring.

- **Six looks in 180 minutes,** 18 to 33 minutes apart. Android holds back what was asked for every 15.
- **The last four, which the phone's log still held, took between 0.03 and 0.5 seconds each.** At one of the six our server was asked twice; why was not looked into. Mostly there is nothing new.
- **The phone slept only lightly.** It never came into its deepest sleep by itself, where such work waits for hours. So a real night has fewer looks than these numbers would give, and what was changed elsewhere is then heard of at the next ring.
- **Battery: not measured.** A simulated phone has none, and its reckoning took the screen for lit all the time.

## Not covered

Nobody has tried it on a real phone: how its battery feels it, how often its maker lets it look, and whether a ring reaches the network on a phone that sleeps on a mobile line. Google's wake-up has not been tried at all, because there is no project yet.

## What would change our mind

A real phone on which the tone is clearly heard before it goes. Then the look may come before the sound, for two seconds at most. Or a battery that somebody notices.
