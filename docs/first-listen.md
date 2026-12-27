# Speaking to Vidura on two real phones

For the lead, ten minutes. Nobody has yet spoken to it on a real phone. Say the sentences as you would to a person, without waiting between words. Write what stands in the bar **before** you send it.

## Before (not counted)

The debug build is on the Pixel 7. **What it hears by itself is known since 22 December:** English of India and of the United States are there. Hindi can be fetched, and 34 others. Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati and Punjabi are not among them, as on the emulator. For those Vidura's own microphone has nothing on this phone, and the keyboard's microphone is the only free way. So Telugu is tried there. For that, add Telugu to the keyboard's languages and to its voice typing before you begin, if it offers it. On the iPhone open Vidura in Safari, with dictation on (Settings, General, Keyboard). Use the example person, not your own records.

## Pixel 7: our own microphone, 4 minutes

On "What Vidura reads", under "What you speak to me in", read the line above the list: it names the eight languages that this phone cannot hear, and the ways that do work. Add Hindi and fetch it. Then **flight mode on**, and press the microphone in the say bar.

| # | Say | Look for |
| --- | --- | --- |
| 1 | "Paid six hundred for dinner" | 600, and not "six 100" |
| 2 | "Lunch two forty, auto eighty, and remind me to call the plumber" | All three. No full stops is fine |
| 3 | "Move the review to Saturday, no, Sunday" | Both days stand there |
| 4 | "Kal subah nau baje dentist hai" | Hindi letters or Latin ones? 9 or "nau"? |
| 6 | "Paid sixty for tea", then "Paid sixteen for tea" | Which of the two it takes for the other |
| 7 | Say half a sentence, wait five seconds, say the rest | Does it end by itself? Is the first half still there? |

One more, if there is a minute: put Telugu first in the phone's languages, open Vidura and press the microphone. It says that it cannot hear Telugu and offers English or the keyboard, and it asks only once.

## Pixel 7: the keyboard's microphone, 3 minutes

Flight mode off. Tap in the bar, then the microphone **on the keyboard**.

| # | Do | Look for |
| --- | --- | --- |
| 8 | Sentence 2, then the keyboard's own Send, while the last word is still underlined | It is sent. It was mended against a played keyboard only, so this is the first real one |
| 9 | Sentence 1, and press our arrow while it still listens | Sent once. Nothing stays in the bar, or only what is new |
| 10 | Say "Call Asha tomorrow", tap "Asha" and choose another word the keyboard offers | One word changed, nothing doubled |
| 5 | With the keyboard in Telugu: "Repu tommidi ki dentist undi, and then Amma ki call cheyali" | Does it offer Telugu for speaking at all? Telugu, English, or nonsense that looks right? Letters of which script? |

## iPhone, 3 minutes

| # | Do | Look for |
| --- | --- | --- |
| 11 | Press our microphone | "I cannot hear you here. Your keyboard may", and the keyboard comes up by itself |
| 12 | Sentence 2 with the keyboard's microphone in English, then our arrow while it still listens | As in 9 |
| 13 | Sentence 4 with the keyboard set to Hindi | Does it hear the English word "dentist"? |
| 14 | Sentence 5 with the keyboard set to English | What it makes of it, word for word. This is what people will really send us |
| 15 | Sentence 7 | Doubled or lost words after the pause |

## What to send back

The words as they stood in the bar, for each number, with the phone and its version. A sentence that came out wrong goes into `evals/road/more.jsonl`. Three things decide whether testers can be told to speak:

- **8, 9 and 12 lose and double nothing.**
- **1, 2 and 3 are right in English.**
- **4 and 5 are near enough to be put right by hand,** or the language is not offered at all. Nonsense that looks right is worse than no microphone.
