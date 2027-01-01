# 272: A ring that another app cut off begins again

**1 January 2027.** Android plays the sound of one notice at a time, for all apps together. A reminder rings for nearly a minute ([253](253-reminders-ring-like-a-gentle-alarm.md)). When the message of another app comes in meanwhile, its short sound takes the place of our tone, and the tone does not come back. The notice stands there, and a tablet has rung for two seconds.

It was seen in the big test of the third release, on a simulated Android 12: "it rings: it is silent". Repeated, 1 of 40 was red, and Android's own log showed what came between: a notice of Google's, half a second after ours. With a message sent on purpose the tone was lost for good 40 times of 40 on Android 12, and on Android 17 each of the 32 times of 40 that the message was heard.

## The choice

While something rings, the app looks every five seconds anyway, because of phone calls. That look now also asks Android whether an alarm is being played at all. Where none is although one should be, the same notice is shown once more, and its tone begins anew.

| | |
| --- | --- |
| **Not while the screen is lit** | Somebody may be reading it. Android also makes a notice quiet by itself for whoever opens the list, and nobody can tell the two apart. Once the screen is dark it rings again |
| **Not after fifty seconds, and six times at most** | It ends, as before |
| **Not where the person wants it quiet** | the alarm turned down to nothing, Do not disturb without alarms, or another sound of their own choice |
| **Not after an answer or a call** | as before: what was answered is gone, and what a call made quiet stays so |

## The second cause: a swipe that is heard late

Whoever swipes a reminder away makes quiet what rings beside it (253). Android passes that on when it has time for it, on a busy phone some seconds later. By then another reminder may have begun, and our own app made it silent after 0.4 seconds. That was the other red one in 40.

Now each such word says which minute it is about. A reminder that came later and has rung for less than three seconds goes on. What rang at the same minute goes quiet as before, and so does everything when somebody calls. Android is also asked to pass it on at once.

## Weighed

1. **Look whether it is heard, and begin again** *(chosen)*. Nothing new is asked of anybody, and it goes on working when our app is closed.
2. A player of our own, in a service, that no notice can cut off. It needs a right of its own, and rings nothing when Android has closed the app (253).
3. Leave it: the notice stands there. That is a silent reminder, the worst fault this product can have.

**The four questions.** New that can be read: whether any app plays an alarm at this moment. It is asked while one of ours rings, written down nowhere, and needs no leave. Who could misuse it: another app that sends notices on and on can make it begin anew six times; before, one notice made it silent. What leaves the device: nothing. When the look fails, it is as it was.

**What is not solved.** Somebody whose screen stays lit, on a charger for instance, hears nothing more until it goes dark. And the silence lasts until the next look, about five seconds, and ten on a busy phone. Since Android 15 the phone may also play several messages in a row more softly; whether that touches a ring that begins again is not known.

**What would change our mind.** Somebody who is rung at again after reading it, or a phone that sends so many messages that six are not enough. Then a player of our own is drawn and shown to the owner.

Held by: no test, because those of `npm test` cannot look into Kotlin. On the simulated phone it is held by `OnTheEmulatorTest` (`anotherAppsSoundInTheMiddleOfARingDoesNotEndIt`, `whoeverLooksAtThePhoneIsNotRungAtAnew`, `aSwipeThatIsPassedOnLateDoesNotSilenceTheNextReminder`), with a real second app, and the rules by `RingsTest` ("a tone that another app cut off begins again, and only then", "a swipe that is passed on late silences no reminder that has only just begun"), each with planted faults.
