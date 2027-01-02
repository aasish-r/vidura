# How security is kept

The basics in [AGENTS.md](../AGENTS.md) always hold. Regular reviews, gates and hardening wait until there are customers: [before-customers.md](before-customers.md).

**Where a finding goes.** Never into public. Each is one issue on the private board, the repository `aasish-r/vidura-private`. Whoever cannot open that writes it into their closing report, which only the owner can read. In public at most one neutral line: how many, how heavy, which team. A finding is published, if at all, after it is mended.

**How heavy, and what follows**

| Weight | Means | Follows |
| --- | --- | --- |
| critical | somebody can read, change or lose another person's records, or a sealed fact leaves the device | mended now. Nothing it concerns is joined or put online |
| high | the same with a condition that can really occur | mended before the work it concerns is joined |
| medium | needs an unlikely chain, or harms without exposing | mended before the first testers |
| low | makes us stronger | waits until there are customers |

**What GitHub does by itself:** refuses a push that holds a secret, scans the code on `main` and on pull requests, reports packages with known weaknesses, takes private reports from outside, and keeps `main` from being rewritten.
