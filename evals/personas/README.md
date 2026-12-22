# The stage for the eight personas

An agent plays one of the [eight invented people](../../docs/personas/README.md) for a week. It sees a picture of the screen, hears what a screen reader says, and has a phone or a laptop to tap, type and wait with. It never sees the code, an address or the name of a part.

**These are agents and not people.** Every page and every picture of the result says "simulated". What they find is a hint where to look. It is never a proof that people like Vidura, understand it, or would come back.

## How to play

```
cd apps/web && npx vite build && cd ../..
node evals/personas/stage.mjs open kabir      # stays open. In the background, or in a window of its own. Prints a folder, the room
node evals/personas/stage.mjs close kabir     # when the agent has stopped
```

1. Open the stage. It makes a world for this person alone: the app as it is built, our own server with an invite of theirs, and their clock.
2. Give one agent the room and nothing else. **It uses Haiku**, as everybody does who drives a browser by hand. All it is told is: *"Your folder is `<room>`. Read `how.md` and `me.md` there and do what they say. Use nothing outside that folder."*
3. Close the stage. It says "Forget everything" in the app, looks whether the app says that it is gone, stops the world, deletes the room, and writes `evals/personas/out/<when>-kabir-simulated/`: `README.md` with the notes and each minute, `diary.jsonl`, and the pictures. That folder is not in the repository.

`--laptop` puts them at a computer. Several can play at once: each has ports of its own. On four processors, two at a time.

## The clock

A week passes in an hour. `later 9h` moves the clock of the page, of the engine and of the server together. It has to be all three, because the app puts its clock right by the server's.

The minutes in the results are **not** measured. They are worked out: how many new words stood there and how fast this person reads, how many letters they typed, how often they tapped, and how long they waited. An agent needs no time to read, so its own clock would say nothing. `people.mjs` holds the speeds, and they are guesses.

## With which model

| | What it is good for |
| --- | --- |
| nothing said | A stand-in answers every hard sentence with the same task, "Something". Good for trying out the stage and what the device reads by itself. **What it understood says nothing about Vidura** |
| `play.mjs`, in the workflow "Paid answers" | **The whole week with the real model,** behind our own relay. Haiku plays the person as well. See below |
| `--at https://… --invite CODE` | The version that is online. One day only: no clock can be moved there. `close` forgets the vault through the app, and says loudly if it did not see that it is gone. Then somebody takes it away by hand |

## With the real model

One line in `evals/assistant/paid.txt` on a `build/voice…` branch, and the workflow does the rest:

```
../personas/play.mjs --who kabir,shanta --days 1 --max-tokens N
```

- **The key stays in one process,** `play.mjs`. The page, the server, the relay and the browser never see it. What the relay wants to ask comes to that process and goes on from there. The app is built in a job of its own, without a key.
- **One purse for both sides.** Every token counts as if it were of the dearest kind, cheaper ones as the part of it that they are. The worst a call can take goes out before the call. When the purse is empty the play ends: a Vidura that may not ask any more is not the one we want to see.
- The person sees the picture, what is said aloud and the words of the page. It says in one line what it thinks and how it is for it, and does one thing. In the evening it says what helped, what annoyed, and whether it would open Vidura tomorrow. It may give up, and then the reason is the result.
- The results lie in the run as `personas-simulated`. The log shows tokens only.
- `node evals/personas/play.mjs pretend --who kabir,shanta --days 2` goes the same way with nobody at the other end, for nothing.

## What this stage cannot show

- **Nothing rings.** A web page that is closed has no alarm here. Reminders, the lock screen and the tile need the Android app.
- **The keyboard is told and not drawn.** Without that a tap into a field looked as if nothing had happened, and the first simulated Kabir gave up over it. That was a fault of the stage and not of Vidura.
- No keyboard covers half the screen, and no real microphone hears a wrong word. `type` stands for both.
- The fingerprint always works, once they say yes. Shanta's works one time in three.
- An agent is patient and polite. It finds dead ends, broken promises and words that confuse. It does not know boredom, delight or trust.
- It is told to look at every picture. The result says how many it opened; where that is few, it has only listened.
- It is told to stay in its room, and nothing forces it. What it did stands in the diary; whether it looked elsewhere stands only in the session it ran in.
