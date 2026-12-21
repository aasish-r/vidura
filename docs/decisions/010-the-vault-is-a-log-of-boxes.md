# 010 · The vault is a log of locked boxes

22 December 2026 · proposed by team R1 · details in [`docs/research/r1.md`](../research/r1.md)

**Choice.** Each person has one Durable Object. It stores numbered boxes. A box is everything a device did in about two seconds, packed, padded and locked. Devices merge the contents themselves: the newest write wins, field by field, and words a person wrote are never dropped. When the log grows, a device replaces old boxes with one locked snapshot.

**Options weighed**

| Option | For | Against |
| --- | --- | --- |
| **A log of boxes** | 101 paid rows to import 50,000 records. The server cannot count records or see which one changed | A device must do the tidying, and that step deletes data, so it needs the most testing |
| One row per record, newest only | The server tidies by itself. Simplest first load | 100,000 rows for the same import: the free plan's whole day. The server sees every record's id and history |
| Evolu, a ready-made engine | Mature, encrypted, uses SQLite | Brings its own keys and schema in place of ours |

**Why.** Rows written are what the free plan runs out of soonest after storage, and half of the bill at 100,000 people. The privacy gain comes with it.

**What would change our mind.** The checksum comparison finds devices disagreeing in real use and we cannot find out why within a week. Then we look at Evolu. Or several people often write in one long note at the same time. Then that one field gets a text CRDT.
