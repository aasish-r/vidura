# The stage for the personas

**It plays again, and it reads no records.** The lead settled on 27 December: no tool that reads all records; what the person sees on the page is what counts. So in the evening the stage goes through the pages as the person could, Day, Tasks, Track, Notes and the bell, opens "What you said" and looks at what each sentence became. A tall picture of each page is kept in `evenings/`. The person who plays hears nothing of it.

An agent plays one of the [eighteen invented people](../../docs/personas/README.md), for a week, for weeks or once. It sees a picture of the screen, hears what a screen reader says, and has a phone or a laptop to tap, type and wait with. It never sees the code, an address or the name of a part.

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

**Google is the way in, as online.** The Google here is invented: a plain page with one account in the person's name and "Cancel", and a hidden folder that every device of theirs shares. Nothing reaches the real one, and the real page looks different, so what somebody says about Google's own page is no finding. `--before` opens the stage with the ways from before, which are switched off online. Medicines are closed, as for every new vault ([190](../../docs/decisions/190-one-switch-in-the-vault.md)).

For one day only, add to what the agent is told: *"You play only the first day of the week in `me.md`: when that day is over, write `notes.md` and stop with `./phone done`."*

## The clock

A week passes in an hour. `later 9h` moves the clock of the page, of the engine and of the server together. It has to be all three, because the app puts its clock right by the server's.

The minutes in the results are **not** measured. They are worked out: how many new words stood there and how fast this person reads, how many letters they typed, how often they tapped, and how long they waited. An agent needs no time to read, so its own clock would say nothing. `people.mjs` holds the speeds, and they are guesses.

## With which model

| | What it is good for |
| --- | --- |
| nothing said | A stand-in answers every hard sentence with the same task, "Something". Good for trying out the stage and what the device reads by itself. **What it understood says nothing about Vidura** |
| `play.mjs`, in the workflow "Paid answers" | **The whole week with the real model,** behind our own relay. Haiku plays the person as well. See below |
| `--at https://…` | **The version that is online, with the real model.** One day only: no clock can be moved there. See below |

## At the real address

```
INVITE=… LIVE=/a/folder/outside/the/repository node evals/personas/stage.mjs open grace --at https://vidura.day
```

Only when the lead has said so, with an invite for each person. The invite never stands on the line, in a log or in a result.

- **Google is invented here too,** laid over the browser. Nothing else outside is reached, and the sums and letters of real people get nothing from the stage.
- **At most 12 questions to the model for each person,** a try that is repeated counted too. The stage counts them and then ends the day. When the service says that it rests, everybody stops.
- **`LIVE` keeps the key of each invented account,** so that a stage that fell over can come back to it. That folder is a secret like any other: never into a repository.
- **`close` leaves the account standing.** With `FORGET=yes` it is forgotten through the app, and the stage stays open when it did not see that it is gone.
- `FILM=yes` records them, at 390 by 844.
- `SENTENCES=3` lets somebody say so many and then only look around. `QUESTIONS=30` moves the bound of 12: one question about a choice asks the model up to four times.
- **Every `open` is a new device for that account.** The server lets in only so many on one day, and each leaves a line in the bell. So look at the pages from the stage, and do not open it again for a glance.

## With the real model

One line in `evals/assistant/paid.txt` on a `build/voice…` branch, and the workflow does the rest:

```
../personas/play.mjs --who kabir,shanta --max-tokens N --minutes 90
```

Without `--days` everybody is played as long as their file tells. Each such line has a machine of its own, and the caps of all lines together are counted before any of them begins.

- **The key stays in one process,** `play.mjs`. The page, the server, the relay and the browser never see it. What the relay wants to ask comes to that process and goes on from there. The app is built in a job of its own, without a key.
- **One purse for both sides.** Every token counts as if it were of the dearest kind, cheaper ones as the part of it that they are. The worst a call can take goes out before the call. When the purse is empty the play ends: a Vidura that may not ask any more is not the one we want to see.
- The person sees the picture, what is said aloud and the words of the page. It says in one line what it thinks and how it is for it, and does one thing. In the evening it says what helped, what annoyed, and whether it would open Vidura tomorrow. It may give up, and then the reason is the result.
- The results lie in the run as `personas-simulated`. The log shows tokens only.
- `node evals/personas/play.mjs pretend --who kabir,shanta --days 2` goes the same way with nobody at the other end, for nothing.

## Afterwards: thirteen questions, the machine's side, one table

`play.mjs` does all three by itself when somebody's days are over, also when they gave up or the cap was reached. A part of the purse is kept back for it.

1. **The interview** (`interview.mjs`). The same person, in a conversation of its own, with who they are, their own diary and up to 36 of their own pictures. The questions are fixed and hope for nothing; "nothing" is a good answer. Every answer names the line of the diary it comes from, and a praise that names none is thrown away. Nobody is asked what it should cost, and what somebody says about that is left out. Most of them have one device, so only the three below are asked about a second one.
2. **The machine's side** (`wants.mjs`). Each evening the stage asks the engine, beside the page, what is filed and what would ring. For every sentence stands what became of it. `wants.mjs` holds what each person wants, taken from their week: kept, missing, wrong, or "somebody has to read it" where the answer is words. What they never said stands there too. **It can be wrong:** whoever pressed Undo wanted it gone, and it still says missing. So look at the day before you believe it. **And what their own week prescribes is no finding.** Shanta's week tells her to tap something wrong on Wednesday and to meet something small and grey on Sunday. She did, and explained both with the page. What the page has to do with it has to be measured.
3. **The table** (`table.mjs`). `out/points.json` and `out/table.md`: the point, who, how often, which kind, how bad, when, whether the machine saw it too, and one of two piles. What a rule can tell is filled in. The rest has a question mark, and somebody decides.

```
node evals/personas/table.mjs page evals/personas/out/points.json     # after deciding. Refuses while something is open, then writes table.md and issues.json
```

**Clear** is only a promise broken, a task that cannot be done, a wrong record, a word that two people did not understand, or medicine, danger and privacy; and only if the mend is small, can be undone and does not go against the philosophy. It becomes an issue with the label `ready`. Whoever cannot do what our own page asks of them has met a fault and has no wish. **Everything else is the owner's,** with one line for and one against, and nobody builds it before the owner has read it.

## Somebody else, and somebody who sees nothing

- **Kavya has Nikhil** (`WITH` in `people.mjs`). He is a script with a phone and an account of his own. `give` sends him the link that she has copied; he opens it, reads out his six digits, and puts something on the list by himself.
- **Sameer gets no picture** and cannot tap a place. What he cannot do by name, he cannot do.
- **Three have a link that opens medicines** (`code`): Shanta, Leela and Devika. All others meet the closed door, as everybody does whose link does not carry the word.

`bring.yml` puts what is written, and the pictures that somebody names, on a branch `pictures/testers-…`, for machines that cannot fetch the files of a run.

`personas.yml` rehearses all of it on GitHub with nobody at the other end, for nothing.

## The second device

Getting in is where people leave. So four of them get a second device on their second or third day (`SECOND` in `people.mjs`), and hear why only then. It stands in their file in docs/personas under "The second device": what happened in their life, what they want, and not how it is done.

| Who | What | The old one |
| --- | --- | --- |
| Dani, second day | another phone, with the same account as before | gone, and nothing of it at hand |
| Rosa, third day | the school's computer, which others use too | in her bag |
| Farhan, third day | his own laptop | charging in the other room, and stays his |
| Thiago, third day | Camila's old iPhone, with an account of its own | on the table, and goes to Bia tonight |

From then on they can put one down and take up the other, point a phone's camera at the other screen (it reads the picture that is really drawn there), and open a link they sent themselves. A key on paper is at hand if they said that they wrote it down, and only then.

**The machine counts** from the moment they hold it: taps, fingers, new words, the time worked out from their speeds, and wrong turns (Back, tapping what is not there, a page seen before). At the end it looks into the records of the new device: everything is there, a part, a new beginning without the old, or not in. And whether the lock had been offered before, and taken. **Whoever lost the phone without the lock has lost the records. Nobody helps them; that is the result.**

**What is made up here:** the fingerprint is the test browser's own, and it always works. "The same account" is the same made-up keeper at another address. The iPhone is this browser with another name and size, and no Safari. The computer has no passkey and offers none from a phone nearby, as a real one might.

With Google the same account brings everything back in two taps, and nobody needs the first device. The ways in this table and what the machine counts were made for the ways from before. Those ways are switched off in the app, and since 28 December nobody rehearses them (`rehearse-second.mjs before` stops where the lock used to be offered).

`node evals/personas/rehearse-second.mjs` goes through both by a script (`google` or `before` for one half), and is played by `personas.yml` when somebody starts it.

**The AI service.** Since only the AI reads what is said, whoever says no to it has a notebook and little else, and that is a result too. Nobody is told what to answer. In the files of Grace, Rosa and Thiago (`WILLING`) stands that they use such a thing already and have nothing against it, so that somebody meets the real one. They are not told to say yes. The machine's side shows what went to the model, already masked by the device, what came back, and how long it took. A pretended run goes red when no question reaches the model.

## What this stage cannot show

- **A notification is played, up to the last step.** Vidura's own question under the answer, the place it asks of the browser, the hours that wait in the vault and their locked words are the real ones. The browser's question is told to the person, who answers it (`allow yes`, `allow no`). The vault's alarm cannot be moved to another day, so the stage takes what waits there at its hour, opens it with that browser's key and says what came up. `open` taps the last one. Google's service is not in it, and no phone that is asleep: for that there are the walks in a real Chrome (`only=chrome` in `web.yml`). An iPhone gets none. The lock screen and the tile need the Android app.
- **The keyboard is told and not drawn.** Without that a tap into a field looked as if nothing had happened, and the first simulated Kabir gave up over it. That was a fault of the stage and not of Vidura.
- No keyboard covers half the screen, and no real microphone hears a wrong word. `type` stands for both.
- The fingerprint always works, once they say yes. Shanta's works one time in three.
- An agent is patient and polite. It finds dead ends, broken promises and words that confuse. It does not know boredom, delight or trust.
- It is told to look at every picture. The result says how many it opened; where that is few, it has only listened.
- It is told to stay in its room, and nothing forces it. What it did stands in the diary; whether it looked elsewhere stands only in the session it ran in.
