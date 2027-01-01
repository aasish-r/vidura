# 259: No switch stands before a medicine

**1 January 2027. The owner was asked:** "Remove the old switch that can block medicines for everyone?" The answer was yes. This ends the half of [190](190-one-switch-in-the-vault.md) that is about medicines.

**What was wrong.** An early version was not to take in medicines, so a word of the server stood before each one. It had been open for everybody since 31 December. What was left of it was harm: a word counts for 30 days, so whoever had no connection for longer was told "I am not ready for medicines yet" when they said "I took it", and the mark was not made.

**The choice.** The switch is out of the app, the answers and the server. A medicine is taken in, marked, moved and stopped like anything else, with a connection or without one. What an older version had kept on a device, a no of the server or the tap that it was read, silences nothing any more.

**What stays at the server, and why.** An app from before this day takes in no medicine unless the server says the word, and after a clear no it ends the ones it has. So the server says `medicines` to every vault (`FOR_OLDER` in `packages/sync/src/protocol.ts`). It is no switch: no setting, no invite and nothing in a vault can take it away. It goes when no such app is in touch any more.

**What it costs.** Nobody can stop new medicines for everybody at once any more. If a fault about medicines is found, a new version has to mend it. The website has one within minutes, an app on a phone when its person updates it.

**Help with choices** keeps the switch as 190 has it.

| Weighed | Why not |
| --- | --- |
| Keep it, and let the word count for a year | The same refusal, later, and nobody would remember why |
| Take the word from the server too | Every phone that is not updated would stop taking in medicines on that day |
| Keep it for new medicines only | Somebody on a journey sets a tablet and is refused, which is the same harm |

**A window that keeps nothing** took in no medicine either, where there is a server. Now it does, as with any task. It says that it forgets everything, and the answer says that the page cannot ring.

**No longer tested, because it is gone on purpose:** the line "I am not ready for medicines yet" in every way a tablet is said; that nothing of one is written where they are closed; the day and the bell that said from when a medicine ends, the tap, and the pages on which it stood there only to be read.

**The four questions.** *What new can be read, and by whom:* nothing. The server knew for each vault whether medicines were open, and for new invites it does not any more. *Who could misuse it:* nobody gains anything. *What stops harm with medicines:* what [255](255-a-medicine-is-a-repeating-task.md) lists, and danger before everything. *When that fails:* a new version, as above.

**What would change our mind:** a fault about medicines that harms somebody before a new version reaches them.

Held by: `packages/engine/test/opens.test.ts` "is marked, the medicine rings, and another is taken in", "drawn before all is read"; `workers/vault/test/people.workerd.test.ts` "an app from before 1 January 2027"; `apps/web/e2e/world/world.spec.ts` "a tablet is taken in"
