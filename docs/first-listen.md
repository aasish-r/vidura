# Speaking to Vidura on two real phones

For the lead, ten minutes. Nobody has yet spoken to it on a real phone. Say the sentences as you would to a person, without waiting between words. Write what stands in the bar **before** you send it.

## Before (not counted)

The debug build is on the Pixel 7, and `node apps/android/device.ts phone` has run: its line "Which languages this phone hears by itself" says what to expect. On the iPhone open Vidura in Safari, with dictation on (Settings, General, Keyboard). Use the example person, not your own records.

## Pixel 7: our own microphone, 4 minutes

On "What Vidura reads", under "What you speak to me in", add the languages you speak. Fetch what is missing. Then **flight mode on**, and press the microphone in the say bar.

| # | Say | Look for |
| --- | --- | --- |
| 1 | "Paid six hundred for dinner" | 600, and not "six 100" |
| 2 | "Lunch two forty, auto eighty, and remind me to call the plumber" | All three. No full stops is fine |
| 3 | "Move the review to Saturday, no, Sunday" | Both days stand there |
| 4 | "Kal subah nau baje dentist hai" | Hindi letters or Latin ones? 9 or "nau"? |
| 5 | "Repu tommidi ki dentist undi, and then Amma ki call cheyali" | Telugu, English, or nonsense that looks right |
| 6 | "Paid sixty for tea", then "Paid sixteen for tea" | Which of the two it takes for the other |
| 7 | Say half a sentence, wait five seconds, say the rest | Does it end by itself? Is the first half still there? |

## Pixel 7: the keyboard's microphone, 3 minutes

Flight mode off. Tap in the bar, then the microphone **on the keyboard**.

| # | Do | Look for |
| --- | --- | --- |
| 8 | Sentence 2, then the keyboard's own Send, while the last word is still underlined | It is sent. It was mended against a played keyboard only, so this is the first real one |
| 9 | Sentence 1, and press our arrow while it still listens | Sent once. Nothing stays in the bar, or only what is new |
| 10 | Say "Call Asha tomorrow", tap "Asha" and choose another word the keyboard offers | One word changed, nothing doubled |

## iPhone, 3 minutes

| # | Do | Look for |
| --- | --- | --- |
| 11 | Press our microphone | "I cannot hear you here. Your keyboard may", and the keyboard comes up by itself |
| 12 | Sentence 2 with the keyboard's microphone in English, then our arrow while it still listens | As in 9 |
| 13 | Sentence 4 with the keyboard set to Hindi | Does it hear the English word "dentist"? |
| 14 | Sentence 5 with the keyboard set to English | What it makes of it, word for word. This is what people will really send us |
| 15 | Sentence 7 | Doubled or lost words after the pause |

## What to send back

The words as they stood in the bar, for each number, with the phone and its version. They go into `evals/heard/said.txt`. Three things decide whether testers can be told to speak:

- **8, 9 and 12 lose and double nothing.**
- **1, 2 and 3 are right in English.**
- **4 and 5 are near enough to be put right by hand,** or the language is not offered at all. Nonsense that looks right is worse than no microphone.
