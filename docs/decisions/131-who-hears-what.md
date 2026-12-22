# 131 · Who hears what somebody says

E1, 22 December 2026. Read on the makers' own pages on that day. "Not known" means that no page of theirs settles it.

**Choice.** We promise something about our own microphone only. About the keyboard's we say once, where it happens and on the privacy page, that its maker decides. We never write "your voice never leaves the phone" about a way that is not ours.

| Way | Does the voice leave the phone? | What is kept | Who can switch it |
| --- | --- | --- | --- |
| **Our microphone, Android app** | No. Only Android's on-device recogniser is made, and where there is none we do not listen. Whoever made the phone's recogniser wrote it, and we cannot look inside | Nothing by us | The microphone's leave |
| **Our microphone, a browser** | No: we ask for [`processLocally`](https://webaudio.github.io/web-speech-api/), "a requirement that the speech recognition process MUST be performed locally". A browser that does not know the word is not listened with. That is every Safari, and [Chrome on Android as far as MDN knows](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SpeechRecognition.json) | Nothing by us | The microphone's leave |
| **Google's keyboard on a Pixel, "Advanced"** | ["stays on your device and isn't sent to Google servers except when you use the 'Fix it' or detailed edits features"](https://support.google.com/gboard/answer/11197787) | as they say there | Its settings, Voice typing |
| **Google's keyboard, the newest kind on a few phones** | Yes: ["your text, audio input, and your corrections to voice output will be temporarily processed by Google"](https://support.google.com/gboard/answer/17468539) | "never saved, stored, or shared" | Choose Standard voice typing |
| **Google's keyboard elsewhere** | **Not known** | Pieces that somebody [gives of their own will](https://support.google.com/gboard/answer/12373137), up to 18 months | Its privacy settings |
| **Samsung's keyboard** | **Not known.** There are [offline packs](https://www.samsung.com/us/support/answer/ANS10001592/), and the [general policy](https://www.samsung.com/us/account/privacy-policy/) speaks of recordings on their servers for voice commands | Not known | Its settings |
| **iPhone's keyboard** | It depends on the language. The phone [says it in its keyboard settings](https://www.apple.com/legal/privacy/data/en/ask-siri-dictation/); otherwise what is said is "sent to and processed by Apple". English of India is listed as staying on the phone. Hindi is not in that list, so it probably goes to Apple: that is my conclusion, not Apple's words | "not stored by Apple unless you opt in" | Settings, General, Keyboard, Enable Dictation |
| **Microsoft SwiftKey** | Yes: ["will be sent to Microsoft's speech services"](https://support.microsoft.com/en-us/swiftkey-keyboard/how-do-i-use-voice-to-text-with-microsoft-swiftkey-keyboard) | Not known for how long | Its settings |

In every way, once the words are in the bar, they are like typed ones: kept on the device, and read by a model only after a yes.

**Changed.** `privacy.html` said "What you say aloud is turned into words on your device." That was true of our microphone and not of the keyboard's. It now says so of our own, and: "The microphone on your keyboard is not ours. Its maker decides where your voice goes and what is kept of it, and Vidura gets only the words."

**Four questions.** *What new can be read, by whom:* nothing by us; the languages somebody chose stay on the phone. *Who could misuse it:* the keyboard's maker; anybody near enough to be heard. *What stops them:* for our microphone, the on-device recogniser or none; for the keyboard's, only that we say it before the voice goes. *When that fails:* a person was told whose microphone it is, and can type.

**What would change our mind.** A maker that changes its page. Whoever touches this table reads the page again and writes the new day.
