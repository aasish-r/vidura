# 121: The fixed instructions stay in the maker's cache, for everybody at once

Holds in part: the jobs are not these three any more: every job of Sonnet or Opus is kept warm, `act` among them, see [226](226-one-road.md) and [150](150-understood-first-and-looked-at-twice.md).

**M1, 22 December 2026.** Accepted by the lead. V3 took over the part in `workers/relay`, with the three changes under "When it goes wrong".

**Choice.** The instructions of the three jobs that Sonnet does (`understand`, `weigh`, `recall`) are kept in the maker's cache for an hour instead of five minutes. The relay looks every ten minutes whether they were read in the last 45. When they were not, it sends one small call that reads them, and the hour begins anew. When nobody has asked for thirty hours, it stops, and the next question starts it again.

## Proven, from the maker's own count of tokens

Every trial had a first line of its own in its instructions, so that nothing else could have warmed them.

| First | Then a real question |
| --- | --- |
| A keeping call: a real request with the word "." and room for one token. 3,764 written for an hour | 3,764 read, nothing written. The next one the same |
| A real question, kept for an hour, and 390 seconds of nothing | 3,764 read |
| A real question kept for five minutes, as before, and 390 seconds of nothing | nothing read, 3,764 written again |
| A call of no tokens at all, which has to leave the form of the answer out: 2,681 written | nothing read, 3,767 written |

The form of the answer is part of what is cached. So the cheapest call, the one with no answer, warms something that no real question reads. The keeping call is built from the same function as a real one (`keep` beside `body` in `relay.ts`), and a test compares the two field by field.

## When it pays

`node evals/assistant/warmth.mjs` draws sixty days. Everybody lives in one zone, so the nights are empty, which is the hard case.

| | Questions that find them warm: five minutes | An hour | An hour, kept | Keeping calls a day |
| --- | --- | --- | --- | --- |
| 1 person, 25 sentences | 53% | 77% | 100% | 23 |
| 1 person, 100 sentences | 63% | 97% | 100% | 14 |
| 5 people, 50 each | 77% | 100% | 100% | 10 |
| 20 people, 50 each | 98% | 100% | 100% | 9 |
| 100 people and more | 100% | 100% | 100% | 9 |

- One person with 25 sentences has 45,800 tokens written in a day today, and about 60 with this.
- **It switches itself off** in two ways. While people ask often enough there is nothing to keep, and only the nights are left. And a keeping call weighs about a thirty-seventh of writing the instructions anew for an hour, so after thirty hours without a question it is better to let them go.
- With one keeping call for the whole service it costs the same for one person and for a million. It is never one for each person.

## Weighed

| | For | Against |
| --- | --- | --- |
| An hour, and no keeping call | No clock in the relay | One person alone still writes them again for one question in four, now at the dearer rate |
| Five minutes, and a call every four | The cheaper rate for writing | 360 calls a day |
| **An hour, and a call when it is needed** | Nearly every question finds them | A clock, and two hours of the day written down |
| Warming when the app opens | Never warms for nobody | The relay would learn when each person opens the app, and the first question would come before it is done |

## The four questions

- **What new can be read, and by whom?** The relay's till holds, for each of three jobs, the time somebody last asked, for the whole service. It holds the numbers of the day's tickets already, and the log a line for each call. Nobody's words are in a keeping call.
- **Who could misuse it?** Nobody outside can start it: it has no address, only a clock.
- **What stops it from running away?** It takes its worst price out of the day's purse first, like every call, and stops when that is empty. At most three calls every 45 minutes that cost anything.
- **When that fails?** The instructions are written anew by the next question, as today. The log says `cold` when a keeping call found nothing to keep; always `cold` means that the two requests have drifted apart.

## When it goes wrong

- **No key, no clock.** Without `MODEL_KEY` it asks nobody, takes nothing from the day and writes nothing down.
- **Cold three times running is seen.** The clock then ends in an error, which Cloudflare counts, and the Usage workflow, which looks three times a day, fails on it. It ends with the first call that finds them warm. The log alone would be read by nobody. That the runs of a clock stand in the same figures as requests is what Cloudflare's pages say; it has not been seen on the live service.
- **No answer in time counts as done.** Such a call may be charged, so its worst price stands. Tried again every ten minutes, a bad evening at the model's side would have eaten the day that people need. A refusal costs nothing and is tried again after ten minutes.

## What would change our mind

Another maker that keeps instructions by itself, or a reader so cheap that writing them is worth nothing.
