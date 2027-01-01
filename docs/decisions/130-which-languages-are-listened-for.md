# 130 · Which languages are listened for, and what is shown when none can be

Holds in part: the microphone listens as written here, but what is heard in another language than English is only kept, see [214](214-english-only-for-now.md).

E1, 22 December 2026. Both halves are built: the languages on `build/ear` by E1, the say bar by U1 from this page.

## The person says which languages they speak

**Choice.** Vidura's own microphone listens for the languages of the phone's own settings, in their order, three at most. Somebody who speaks another one says so once, on the page "What Vidura reads", under "What you speak to me in". The list holds only what this phone says it can hear. Beside each language stands "Heard on this phone", "Not on this phone yet" with a button that fetches it, or "This phone cannot hear it. Typing works the same." The choice stays on the phone and goes when everything is forgotten.

![The page, light and dark](130/languages.png)

Until today everybody in India was listened to in English and Hindi, whatever they speak.

**Weighed.**
1. *Guess from the country.* Wrong for most people in the south of India, and nobody is told.
2. *Ask at the first tap on the microphone.* A question in the way of the first sentence.
3. *The phone's settings, and one quiet place to say otherwise.* Chosen. In a browser nothing is shown, because a browser gives no list.

**What is known about the languages, 22 December 2026**

| | Hindi | Telugu | Tamil | Kannada, Malayalam, Marathi, Bengali, Gujarati | Punjabi | English of India |
| --- | --- | --- | --- | --- | --- | --- |
| Android's own recogniser: a real Pixel 7, asked by the lead (web view 159, phone set to English of India) | can be fetched | **no** | **no** | **no** | **no** | there already |
| The same, on GitHub's emulator with Android 17 and Google's services, asked by us | can be fetched | **no** | **no** | **no** | **no** | can be fetched |
| Google's keyboard | listed only for a few new phones | listed in 2017 | listed in 2017 | listed in 2017 | not known | not known |
| Google's keyboard, the kind that stays on a Pixel | no | no | no | no | no | "English" |
| Samsung's keyboard | not known | not known | not known | not known | not known | not known |
| iPhone's keyboard | listed | no | no | no | no | listed, on the phone |
| Microsoft SwiftKey, its own voice typing | no | no | no | no | no | "English" |
| Chromium 161 on a computer, asked by us | can be fetched | no | not offered | not asked | not asked | can be fetched |

Android has [no published list](https://developer.android.com/reference/android/speech/RecognitionSupport); an app asks the phone. `apps/android/device.ts` prints it now: the emulator names 31 languages, and of India's only these two. **The Pixel says the same:** English of India and of the United States are there, Hindi and 34 others can be fetched, and none of the other eight languages of India is among them. **Whoever speaks one of those has nothing from Vidura's own microphone on this phone, and the keyboard's is the only free way.** The page says so above the list, with their names on a phone set to India, whose microphone the other one is, and that typing works in either script. The others are from [Google's help](https://support.google.com/gboard/answer/11197787), [Google in 2017](https://blog.google/products-and-platforms/products/search/type-less-talk-more/), [Apple](https://www.apple.com/ios/feature-availability/), [Samsung](https://www.samsung.com/us/support/answer/ANS10001592/) and [Microsoft](https://support.microsoft.com/en-us/swiftkey-keyboard/how-do-i-use-voice-to-text-with-microsoft-swiftkey-keyboard).

**Two languages in one sentence.** Android 14 has a [switch for it](https://developer.android.com/reference/android/speech/RecognizerIntent) and we set it, with the person's own languages. No maker's page names Telugu with English, or any other pair, for it. Google claims the change within a sentence for a [newer keyboard on a few phones](https://support.google.com/gboard/answer/17468539), "Hindi and other supported Indian languages", and that one sends the voice to Google. For Apple's dictation I found no claim. So: not known, until a phone has been tried.

**Somebody with an iPhone who speaks Telugu or Tamil** cannot dictate in it. They can type it in either script, or speak English or Hindi. We must not send them to a microphone that cannot hear them.

## When the first language cannot be heard, and another one can

The lead's decision, 22 December. A phone set to Telugu and then English was listened to in English, and Telugu heard as English is nonsense that looks right. So nobody listens, and the microphone says once:

> This phone cannot hear Telugu. *Listen for English* · *Use the keyboard*

- "Listen for English" is the same as leaving Telugu out on "What you speak to me in", can be changed there, and listens at once.
- "Use the keyboard" puts the caret into the bar. From then on the tap on the microphone does that by itself. Another first language is another question.
- With English first and Telugu second it listens for English and asks nothing. With Telugu alone only the keyboard is offered. It holds for every language, and for the tile as well.
- In a browser there is nothing to choose, because it is asked for its own language only.

## When our own microphone cannot hear here

Left: before. Right: now.

![Before and now](130/cannot-hear.png)

**Choice.** On a device with a touch keyboard, the tap on our microphone puts the caret in the bar, so that the keyboard comes up, and says:

> I cannot hear you here. Your keyboard may, if it has a microphone.
> Its maker then decides where your voice goes, not Vidura.

- The second line is said the first time only. It is the one place where it belongs: before the voice goes.
- On a computer it stays as it is: "I cannot hear on this device yet. Typing works the same."
- On an iPhone whose first language is one that Apple does not list, only: "I cannot hear you here. Typing works in either script."
- After "refused" nothing changes. Somebody who said no to a microphone is not shown another.
- The caret has to be set in the tap itself. An iPhone opens its keyboard for nothing later.

**Weighed.** *Hide our microphone where it cannot hear:* the bar would differ from phone to phone, and nobody would learn that they may speak. *Draw an arrow to the key:* it is in another place on every keyboard. *Say nothing of the maker:* not honest.

## One thing to watch

Android's documentation now marks [`createOnDeviceSpeechRecognizer`](https://developer.android.com/reference/android/speech/SpeechRecognizer) as deprecated in a coming version, and names `EXTRA_PREFER_OFFLINE` in its place. That is a wish and not a promise: "these values may have no effect". When the call is gone, Vidura's own microphone stops hearing on that version. It does not go over to the other one in silence.

**What would change our mind.** This was written before the Pixel was asked: "a real phone whose list has none of the person's languages; then the keyboard's microphone is the way, and ours should step back". For eight languages of India that is so now. For English and Hindi ours stays. It changes again when a phone's list grows, and the page then follows by itself, because it asks the phone each time.
