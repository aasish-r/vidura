# State of the security review

Neutral by rule: no open weakness is described here.

## Round 3 · 22 December 2026

**Commit:** `trial/next` 79b8a7e.

**Open findings:** critical 0 · high 1 · medium 2 · low 4. Two are new this round. Details went to the owner. Three of the earlier ones hold and are closed.

**Looked at closely**
- Every mend that is in `trial/next`: the old attack again, then a way round it, in memory and in Cloudflare's runtime.
- Area 6, the reader of papers: 13 kinds of overlarge or odd tables, and shared files through a whole engine that is closed and opened again.
- What is new since round 2 in the rings, the notes at the door, the mask, lines on their way to the page, and the rules that load after the first day.

**Read and not run**
- What the Android app takes from other apps, saves, shows on a locked screen and keeps out of backups.
- The measuring, on `build/measure-joined`: which groups are held back, and what one sum less another would say. It is not in `trial/next` yet.
- GitHub's settings, as far as this machine may see them: the rule for `main` and `build/first` is as it was, and the board is closed to outsiders.

**Held when tried**
- A key on paper that nobody confirmed changes nothing about who can open the records, alone, with two guests, or days later.
- A note at the door cannot be replaced by another holder.
- The line that says who came is not pushed out by other lines.
- The vault's 101 tests in Cloudflare's runtime pass.

**Not looked at**
- Area 7, sharing: it is not in the first release.
- No phone and no emulator, no live service, no real model, no browser this round.
- pdf.js itself was not fuzzed, only what is made of its words. The reader of mail is not joined to the app yet, and was not tried.
- The guardrails beyond secrets that are said in words. The measuring with numbers.
- GitHub's environments, secrets and who has to approve: this machine may not see them.

**Next:** the open mends first. Then broken files for pdf.js itself, the reader of mail, the guardrails with fresh sentences, and the app on an emulator.

## Round 2 · 22 December 2026

**Commit:** `trial/next` 42ea6b7. The guardrails stand in it completely. The measuring was read on `build/measure` b387c23.

**Open findings:** critical 0 · high 0 · medium 3 · low 4. Teams: K1, V3, G1, V4, S1. Details went to the owner. Of the five of round 1, four hold when they are tried again, and one holds in part and is counted here.

**Looked at closely**
- The mends of round 1, each with an attack of our own, in memory and in Cloudflare's runtime.
- Area 4, the page and the app: the page's rules, the service worker, what other apps and links can start, the clipboard, the list of recent apps, the lock screen, backups, saving a file. The app was read and not run.
- Area 5, what goes to a model: the mask, its last gate, the relay, tickets, the log.
- Area 6, text from outside: calendar entries, shared text, papers, and what of them reaches a line of Vidura's.
- Area 9, how it is built: packages and their checksums, workflows, actions, secrets, what GitHub is set to where it can be seen.
- Area 10, when it goes wrong: the written plan, and forgetting everything with several windows.
- Areas 11 and 12, the guardrails and the measuring: a reading and a few tries each.

**Held when tried**
- A key that is asked for without a lock is not made a quarter of an hour early, and not after a stop that arrives while it is being made.
- The largest removal from a ring of 32 fits. Ids of another shape or size are refused. A ring that is full lets nobody in and lets holders be taken out.
- Forgetting everything with two and three windows, asleep, writing, opened or closed meanwhile: all cases of the project's own test pass in Chromium and WebKit.
- An entry with false tags and new lines does not leave its field in a request, and a number to call does not reach a line of Vidura's.
- 1,308 tests of the project pass. No package has a known weakness, each has a checksum, and every action is pinned to a commit.

**Not looked at**
- Area 7, sharing: it is not in the first release.
- No phone and no emulator, no live service, no real model. Only our own answers stood in for one.
- The readers of papers were read and not fuzzed. The libraries for ciphers, for PDF and for the database were taken as good.
- GitHub's environments and who has to approve in them: this machine may not see them.
- Small groups in the measured sums were read and not worked through with numbers.

**Next:** the mends of this round first. Then a fuzz of the readers of papers, the measuring with numbers, and the app on an emulator.

## Round 1 · 22 December 2026

**Commits:** `build/fix-server` d1de895 (most of the work), `build/first` afd2833.

**Findings then:** critical 0 · high 1 · medium 2 · low 1. Teams: V3 and C3. Details went to the owner.

**Looked at closely**
- Area 1, the threat model: written, [`docs/threat-model.md`](docs/threat-model.md).
- Area 2, keys: the ring, the lock, linking, the paper key, passkeys, sealed facts, coming back, taking out.
- Area 3, the server: the gate, the vault, the door, tickets, the relay's entrance, limits, the log.
- Area 8, somebody close: the pages about keys, and "Forget everything".

**Held when read or tried**
- Boxes are bound to vault, device, number and key. A changed, swapped, hidden or repeated box stops the copying.
- A chain of ring changes that does not follow from the known one is refused.
- In linking, both sides are bound before the digits are shown.
- A token without a key writes nothing.
- The log takes five fields and no message of an error.
- The project's own tests: 108 in Cloudflare's runtime and 171 of `packages/crypto` and `packages/sync` pass on d1de895.

**Not looked at**
- Areas 4 (the page and the app, beyond a first reading), 5 (the mask and what goes to a model), 6 (text from outside), 7 (sharing), 9 (how it is built; S1 is on it), 10 (when it goes wrong), 11 (guardrails; G1 is on it).
- Nothing on a real phone, in a real browser or on the live service. No fuzzing of the readers of papers.
- The libraries for the ciphers were taken as good.

**Next:** areas 5 and 6, then 4. First of all, whether the open findings are mended.
