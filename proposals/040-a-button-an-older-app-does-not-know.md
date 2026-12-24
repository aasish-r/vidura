# 040 A button that an older app does not know says so

**When: now, before the first testers. An app that is installed cannot be taught this afterwards. Size: an hour. For whoever joins `wish`, read by V3.**

**What is missing.** A question is a record, so it stands on every device with its buttons. What a button does is a field of its own (`Option` in `hands.ts`), and new versions add some. An older app that does not know the field takes the button for one that does nothing, answers "Kept.", and **closes the question on every device.** `docs/architecture.md` has the rule for records, "harmless when ignored, or marked". Nothing holds it for buttons.

**Proof.** Two whole engines: `build/wish` fd223781 asks, and an app without `wish` (online b28c0db2, and `step9-after` 245fdd4d, the same result) gets the tap.

| Said on the newer one | Tapped on the older one | There |
| --- | --- | --- |
| "Can you help me?" | **A person to talk to** | **"Kept."** No page with people, and the question is over |
| the same | My health, My money, My days | nothing at all, and not a word |
| "I want to track my health" | each of the five ways to begin | nothing at all, and not a word |
| the same, "My weight", "72 kg" | Ask me on Sundays | right |
| "BP tablet", "At what time?" | No reminder | right |

"Help me" by itself is safe: the care page is a state that both know. It is the button that is lost.

**The smallest change.** Before a button is acted on (`chosen` in `turns.ts`): does it carry a field, or wait for something (`pending.need`), that this version does not know, and nothing that it does know? Then nothing is written, the question stays open, and the line is the one that exists for records, `asideNewer`: "A newer Vidura wrote it. Update this one, …".

I tried it, 5 lines, and threw it away. All tests of the engine and the assistant stay green. In the table, the first three rows then write nothing and leave the question open for the newer app; the last two are as before.

**One thing beside it.** The page with people should not wait for an update. `wish` can write that button so that every version understands it, or leave it out where an older device stands beside. I have not looked for how.

**What it costs to leave it.** Every later button has the same hole on every phone that has not been updated, and phones are updated late. With the lines in the first version that is handed out, all later ones are safe by themselves.

**Not known:** whether the page shows that line under an open question. I read that the result of a tap is handed on, and opened no browser.

**Touches:** `turns.ts`, a test with a made-up field, one planted fault, one sentence in `docs/architecture.md`.
