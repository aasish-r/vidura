# 080 · A change is JSON, a message is CBOR, and a box is squeezed before it is locked

22 December 2026 · team B3 · the code is in `packages/sync/src/format.ts` and `cbor.ts`; the figures come from `node packages/sync/tools/bench.ts 50000`

**Choice.** The core writes a change, or a part of a snapshot, as JSON. `sync` never looks inside. It puts these parcels into a small CBOR wrapper, squeezes the whole with deflate, pads it and locks it. Messages to the server are CBOR too, so locked bytes travel as bytes. The CBOR is our own hundred lines, only the kinds we use, and it refuses everything else.

**Options weighed.** Bytes per change, on made-up records with random ids. A change here writes two or three records.

| | JSON | JSON, squeezed | CBOR | CBOR, squeezed |
| --- | --- | --- | --- | --- |
| One change in a box (two seconds of work) | 1396 | 389 | 1069 | 375 |
| Twenty changes in a box | 1385 | 215 | 1061 | 221 |
| A thousand (days offline) | 1381 | 200 | 1058 | 206 |
| Reading 3,000 changes | 77 ms | | 338 ms | |
| Writing them | 60 ms | | 117 ms | |

- *CBOR inside the box as well.* Once squeezed it saves nothing, and it reads four times slower than the runtime's own JSON.
- *A table of short field names.* It would have to stay in step between app versions, and deflate already does that work.
- *JSON for messages.* Locked bytes would have to be written as base64, a third larger.
- *A CBOR library.* The format allows far more than we send, and the server reads these bytes from strangers. A hundred lines that refuse the rest are easier to check.

**Why.** Squeezing decides the size, not the format. JSON was the fastest to read, and an unknown field in it survives a trip through an older app.

**A whole life.** 50,000 records in 20,000 changes: 4.2 MB in 108 boxes, or 5.6 MB as a snapshot in 86 parts. On a laptop, a new device had its first part after 0.06 seconds and everything after 5. No phone has been measured.

**What this leaves open.** Squeezing before locking lets a size say a little about what is inside. An attacker would have to choose part of the text and watch the sizes many times. Padding, to 256 bytes at least and then in steps, blurs it and does not remove it.

**What would change our mind.** A phone that needs more than ten seconds to take in a full life, most of it spent reading JSON.
