# A conversation by voice: what hears and what speaks

2 January 2027. Research only: nothing in the product was changed, and nothing here is decided. It weighs [133](../decisions/133-answering-aloud.md) anew, because the owner now wants a conversation.

**Every measure is from a cloud machine with four cores, and not from a phone.** Android's own recogniser and voices do not run there and were not compared.

## Hearing

Real: 75 sentences of five Indian speakers from [CMU Arctic](http://www.festvox.org/cmu_arctic/), old book sentences. Made by machine voices, from our own invented sentences: 96 everyday ones, 48 with a time of day, 48 with a sum. Fed in pieces of 0.1 s, as a microphone would.

| | Licence, code and model | Size | Wrong words, real speakers | Times right | Sums right | Names right, with hints | First word | End noticed | Memory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Moonshine](https://github.com/moonshine-ai/moonshine) small-streaming | MIT | 142 MB | 4.5 % | 48 of 48 | 45 of 48 | 28 of 32 | 1.1 s | 1.0 s | 450 MB |
| Moonshine tiny-streaming | MIT | 45 MB | 10.3 % | 47 of 48 | 41 of 48 | 23 of 32 | 1.0 s | 0.9 s | 210 MB |
| [TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) `en-ru-uk` | Apache-2.0 | 34 MB | 6.2 % | **20 of 48** | 43 of 48 | not tried | 0.3 s | 0.5 s | 110 MB |
| TinyASR `en-es-it-pt` | Apache-2.0 | 34 MB | 7.4 % | 48 of 48 | **30 of 48** | 27 of 32 | 0.3 s | 0.5 s | 110 MB |

- TinyASR's English file writes "half past seven" as 6:30, 3:30 or 1:30. The other file writes "eighty five thousand" as "85,00". Worth trying again when a new version comes: it is the smallest, and it alone judges whether a sentence is finished. That judgement came too early or before the last words in about one of eight, and was missing within 1.8 s in about one of seven.
- "lakh" is heard as "lock" by all of them. Moonshine and TinyASR take words as hints; "lakh" among them was not measured by itself.
- A package called `tinyasr` on PyPI is under GPL and is not the maker's.
- TinyASR's WebAssembly file ran in Node at about half of real time on one core. Moonshine's was not run.
- Left out: Moonshine medium (270 MB), Nemotron (some 700 MB), Kroko (no clear licence).
- [Android](https://developer.android.com/reference/android/speech/RecognizerIntent) says of the silence after which it ends: "these values may have no effect".
- [Svarah](https://huggingface.co/datasets/ai4bharat/Svarah), everyday Indian English, asks for an account first and was not used.

## Speaking

| | Licence | Size | First short sentence, four cores and one |
| --- | --- | --- | --- |
| [Kitten TTS 2 nano](https://huggingface.co/KittenML/kitten-tts-2-nano) | Apache-2.0, voices too | 9 MB | 0.2 and 0.3 s |
| Kitten pico | the same | 4 MB | 0.1 and 0.2 s |
| Kitten mini | the same | 48 MB | 0.7 and 1.6 s |
| [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) | Apache-2.0 | 92 MB | 0.6 and 1.4 s |

- **How a word sounds** is a part of its own. Kokoro's usual fallback is espeak-ng, GPL-3, which a closed app cannot take. Kitten's way needs none: misaki's word lists, CMUdict and a model of 3 MB, about 5 MB packed. It is Python and would have to be written for the app.
- Without help "Kiran" comes out like "Quran". A short list of names with their sounds mends it. A new name is guessed.
- Left out: [Supertonic](https://github.com/supertone-inc/supertonic) (ended by its makers; its licence forbids medical advice) and [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) (made for copying voices, and several ready ones carry people's names).
- Nobody here has heard the voices. Another model understood every sentence of each.

## The way in time

From the last word to the first sound: 1.0 s until the end is noticed, about 2.0 s for the reading of a sentence ([041](../decisions/041-sonnet-reads.md)), 0.3 s for the voice: 3.3 s. Side by side about 1.9 s, if the answer is read piece by piece, which is an estimate.

## What needs a finger

Android's window for a leave [cannot be changed](https://developer.android.com/training/permissions/requesting) by an app, and comes no more after two refusals. A browser wants a real tap for [notifications](https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static) and for [Google's page](https://developers.google.com/identity/oauth2/web/guides/use-token-model). So Vidura can ask aloud and hear a yes, and the last yes is a tap.
