# 248: A phone whose app is closed hears of what was changed elsewhere

**31 December 2026, changed on 1 January 2027.** The list and the phone's own look are **switched on** (`CLOSED_PHONE`): about every quarter of an hour, and at each ring. That, and Google's wake-up, which is built anew and **switched off**, stand in [262](262-a-ring-looks-before-it-goes-on.md). **Where this record speaks of Google, 262 takes its place.**

Held by: `packages/engine/test/phone-rings.test.ts` "is left for the phone, just as its own page would have it", "wakes the phone only then", "a phone that knows more by itself", "only when the phone has shown that it opened the list", "gets no list, until it may again"; `packages/sync/test/google-off.test.ts` "a closed phone looks by itself, and Google wakes nobody"; `workers/vault/test/rules.workerd.test.ts` "a phone is woken with nothing of anybody in the message"; `apps/web/test/privacy.test.ts` "what our server learns of a phone that looks"

**The question.** The Android app sets its alarms from a list that its page writes. While the app is closed it hears nothing. So a tablet that was marked on a computer still rings on the phone, and one that was set there does not.

## The choice

1. **Every other device of the person leaves the whole list of what rings for that phone at our server,** in one piece that only that phone can open. It takes the place of the last one. The device reads first what all others wrote.
2. **Our server asks Google to wake the phone,** with an empty message. The phone then fetches the list with a token that only reads. It also looks by itself, about every half hour when Android lets it, so a phone that Google does not reach hears of it later.
3. **The phone takes a list only when its writer knew all that the phone knows.** Otherwise what was ticked on the phone a moment ago would ring again.
4. **A browser goes quiet for a medicine only when the phone has shown that it opened the list.**

## What goes where

| | Today, with this switched off | With this switched on |
| --- | --- | --- |
| **From the phone to Google** | nothing for reminders | Once: the app asks Google's service on the phone for an address at which our server may wake it. Google learns that this app is on this phone and wants to be woken by our server. No account of ours, no library of Google's |
| **From our server to Google** | for a browser that may ring, one locked text at each hour | For the phone too: each time its list changes, an empty message to that address, with the word "look", whether a sleeping phone shall be woken, and that it may wait four weeks |
| **What Google could learn** | that something rings in a browser, and when | That something which rings was changed on another device, at that minute, and whether it is about the next eight hours. Not what, not at which hour, and no name. Google knows whose phone it is |
| **From the other devices to our server** | the locked records | Besides: the locked list, a number of eight bytes that says "the same as before" or "another", and whether it is about the next eight hours |
| **From the phone to our server** | what the open app sends. A closed app looks only if the person shares a group | Its address at Google. About every half hour, and when it is woken, a question whether there is a newer list, and a sign of 16 bytes that it opened the last one |
| **What our server could learn** | when each device last signed in, and the hours of browsers to five minutes | Besides: when something that rings was changed and by which device, whether it is soon, roughly how much rings (the length grows in steps of 8 KB), whether the list is the same as an earlier one, and at which times the phone has a connection, from which network address |

**Nobody but the phone reads what rings, when, or for whom.** The list is locked with a key whose one half never leaves the phone, and with a word that stands only in the person's locked records.

## The four questions

- **What can be read that could not be before, and by whom?** The table above: our server and Google learn times and changes, and no words and no hours.
- **Who could misuse it?** Whoever breaks into our server could wake the phone for nothing, keep a list back, or hand out an older one. Whoever steals the token can fetch locked things. Another app on the phone could try to send the wake-up.
- **What stops them?** Nobody can make a list without the word in the locked records. The phone does not take an older list than its own. The receiver in the app accepts only Google's service, reads nothing from the message, and the token goes to our own address alone.
- **What happens when that fails?** The phone rings by the last list it had, as it does today.

## The switch

Until 1 January 2027 our server had no table for lists and did not know the two calls. **The order now:** the server first, then the page with what it says about privacy, then the Android app. A page before its server asks for calls that the server refuses. It loses nothing by that, and tries again. Turned to false, the calls are refused again; the table stays.

## Weighed

- *Only the phone's own look every half hour, without Google.* Nothing goes to Google. But a tablet that was marked ten minutes before its hour rings all the same, and a sleeping phone may look only once in some hours. It is the smaller step if the owner does not want Google in it.
- *Google's library for messages.* A new package, a project and an identifier of the app at Google. The phone's service can be asked without all that, and that way was taken first. It did not work, and Google describes it nowhere, so 262 takes the library.
- *The words in the message to Google, locked.* One step less on the phone. Google would then keep locked words, and learn how long they are.

## What was tried, and what does not work yet

- **On a simulated phone** the closed app was woken by the cable. The check `A closed phone` in `apps/android/device.ts` then holds that it fetches the list, opens it, says so, and rings by it.
- **Google's wake-up did not work there.** Google's service on the phone gave an address each time, and Google's server then called it gone ("410, unsubscribed or expired"): at once, and for ten minutes. It was the same for an address from the phone's first minute, for one that was asked for after the service had brought itself up to date, with and without content, and at both forms of the address. What is asked of the service is the same as in the open library of UnifiedPush, version 3.1.0. Why it is so is not known.
- **What is next:** the same check on a real phone, with its owner's leave. If it is the same there, the phone's own look every half hour remains, or Google's library.
- Our server asks for ten minutes before it believes that a new address is gone.

## Not covered

A phone whose app was stopped by force hears nothing until it is opened: Android forbids it. **Nobody has tried it on a real phone.**

## What would change our mind

Phones that are woken so often that people notice it in their battery, or a maker of phones that holds the wake-up back so long that a marked tablet still rings.
