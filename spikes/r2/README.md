# Spike R2: keys, linking, sharing

Throwaway code that settles one question: can one small signed keyring serve a person's vault, their sealed things and a thing shared by ten people? The report is `docs/research/r2.md`.

```sh
cd spikes/r2 && npm ci --ignore-scripts
npm test           # property tests, attacks, and vectors.json
npm run bench
npm run vectors    # makes a new vectors.json; the ring part changes each time because key wraps are random
```

Needs Node 22.18 or newer (it runs TypeScript directly). `browser/prf-move.mjs` needs Chromium and runs in GitHub Actions (`.github/workflows/spike-r2.yml`).

| File | What it holds |
| --- | --- |
| `src/envelope.ts` | The record envelope: header, nonce, associated data, padding |
| `src/identity.ts` | One 32-byte seed gives a hybrid KEM key pair and a signing key |
| `src/ring.ts` | The keyring: a signed chain of holders, with the key wrapped to each |
| `src/shared.ts` | Signed records in a shared ring, and attachments |
| `src/link.ts` | The secret channel used by device linking and invites |
| `src/recovery.ts` | The recovery key as text, with its checksum |
| `vectors.json` | Test vectors any other implementation must match |
