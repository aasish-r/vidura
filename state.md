# State of the security review

Neutral by rule: no open weakness is described here.

## Round 1 · 22 December 2026

**Commits:** `build/fix-server` d1de895 (most of the work), `build/first` afd2833.

**Open findings:** critical 0 · high 1 · medium 2 · low 1. Teams: V3 and C3. Details went to the owner.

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
