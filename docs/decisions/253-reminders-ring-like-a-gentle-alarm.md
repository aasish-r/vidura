# 253: reminders ring like a gentle alarm

**1 January 2027.** The owner: "Actually let's make all reminders like alarms. Maybe gentler ring tones but the small sound of notification is not enough to remind".

**The choice.** On Android every reminder at an hour that the person gave rings for just under a minute, softly at first and then louder, at the loudness of the alarm, and vibrates. It is the sound of the notice itself, a file of our own that lasts that long. Whatever takes the notice away stops it. Nothing new is asked of anybody.

**What rings, and what does not**

| | How it sounds |
| --- | --- |
| A task, an appointment with "an hour before", a tablet (once more after half an hour), a question about a tablet at an hour that was said | the tone |
| The last day of something, a question that only waits, a tablet that has no hour yet, "open Vidura once", news of a group | the phone's short sound, as before |

A question that waits, at an hour that is Vidura's own, popped up at the top of the screen until now. It stands in the list like the others of its row.

**What was weighed**
1. **A notice whose sound lasts a minute.** Android plays it, also when our app is closed, and it ends by itself. Nothing of ours has to be awake to stop it.
2. **A short sound that Android repeats until somebody answers.** It rings on without end, unless something of ours wakes after a minute and stops it. When that fails, it never stops.
3. **A player of our own, in a service.** It could fade out when somebody calls. It needs a right of its own, and rings nothing when Android has closed it.
4. **A page over the locked screen, as an alarm clock has.** Another right, and a new screen. Not built: the owner would be asked first.

**The channels.** Android never changes the sound of a channel that is there. So there are two new ones, "Medicines, like a gentle alarm" and "Tasks and appointments, like a gentle alarm", and the old "At the exact time" goes, once no notice stands in it any more. Whoever had turned an old one down or off finds the new one turned down as far. Another sound is chosen on Android's own page for the channel; it plays once, for as long as it lasts.

**A phone call.** Android keeps a reminder out of a call that is going on. One that has begun to ring when somebody calls would go on. So while it rings the app looks every five seconds, the least that Android allows, whether the phone is busy, and then makes it quiet. The notice stays. That a call is on needs no right; who calls would, and is not asked.

**One sound in a second.** Android lets an app make one sound in a second. So what rings goes before a note of the same minute, and waits out the second of a note that came just before it: otherwise a tablet could be silent.

**The tone** is arithmetic (`packages/phone/src/tone.ts`), so there is no recording and no licence. An open page makes it out of the same lines, and the phone has it as a file (`node apps/android/tone.ts`). Three were made, and the owner listened and chose the singing bowl: "Bowl tone sounds good". Another one is another file under the same name, and no new channel.

**In a browser.** An open page plays the tone beside the notice, if somebody has touched that page since it was loaded: no browser lets a page make a sound before that. The notice stands until it is answered, where the browser can do that. A page that is closed has the browser's own short sound, and no page can change that.

**The four questions.** New that can be read: nothing, the tone says nothing of what it is about. Who could misuse it: another app on the phone could open ours with the name of a reminder that has just rung, if it knew it, and its sound would stop; the notice stays. What leaves the device: nothing more, and the locked hour of a browser says in its locked text when it is no reminder. When the sound fails, the notice stands there as before.

**What is not known.** Nobody can hear a simulated phone. The tests read what Android says that it plays. How it sounds, how loud it is and whether it wakes somebody has to be heard on a real phone.

**What would change our mind.** People who still miss reminders, or who sleep through a tablet: then option 4 is drawn and shown to the owner.

Held by: `packages/phone/test/tone.test.ts` "it begins softly, grows"
Held by: `packages/phone/test/tone.test.ts` "lasts as long as the tone, and not a second more"
Held by: `packages/phone/test/tone.test.ts` "nobody answers: it ends by itself"
Held by: `packages/phone/test/open-rings.test.ts` "a reminder stands until it is answered"
Held by: `packages/engine/test/quiet-rings.test.ts` "a question brought up before its time"
Held by: `apps/web/e2e/rings.spec.ts` "an open page plays the gentle tone beside the notice"

On the phone it is held by the Kotlin tests `RingsTest` ("every hour that the person gave rings like an alarm", "whoever had turned the old sound down is not rung at") and `OnTheEmulatorTest` (`anyAnswerStopsTheSoundAtOnce`, `twoAtOneMinuteAreOneSoundStandAsTwoAndOneAnswerMakesBothQuiet`, `theOldChannelGoesAndANoticeThatStandsInItIsNotLost`), and by the group "gentle alarm" of `apps/android/device.ts`.
