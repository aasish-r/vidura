# How security is kept, week by week

**Who.** A security reviewer (`.claude/agents/security-reviewer.md`), separate from the architect and from every team, looks at Vidura every four hours while it is being built. It attacks and proposes; it does not mend. The lead decides on every finding within the same round.

**Where findings go.** Never into public. Each is one issue on the private board, the repository `aasish-r/vidura-private`. Whoever cannot open that writes it into their closing report, which only the owner can read. The board gets one neutral line: how many, how heavy, and which team is meant. Details go to that team privately, from the lead. A finding is published, if at all, after it is mended.

**How heavy, and what follows**

| Weight | Means | Follows |
| --- | --- | --- |
| critical | somebody can read, change or lose another person's records, or a sealed fact leaves the device | everything else of that team waits. Nothing is joined or put online |
| high | the same with a condition that can really occur, or a protection that can be switched off unseen | mended before the work it concerns is joined |
| medium | needs an unlikely chain, or harms without exposing | mended before the first testers |
| low | makes us stronger | a task like any other |

**Time that is kept for it.** One team place (S1) is always reserved for security and takes nothing else. When no finding is open, it works on hardening: how it is built, packages, the page, the app on Android, what to do when it goes wrong ([when-it-goes-wrong.md](when-it-goes-wrong.md)), and changing keys. Security tasks carry the label `security` and go before `now`.

**Gates.** Nothing is joined with a critical or high finding on it. No invite is sent before: no critical, high or medium one is open; the threat model is true for what is online; a second reviewer who has read none of the first one's reports has attacked the whole; and getting back in, revoking a device and forgetting everything have been tried on real devices.

**What GitHub does by itself:** refuses a push that holds a secret, scans the code on `main` and on pull requests, reports packages with known weaknesses, takes private reports from outside, and keeps `main` from being rewritten.
