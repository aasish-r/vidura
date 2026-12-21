// Everything the server can see about one person. A column added here is a column added to docs/server.md.
//
// Numbered steps, run in one transaction the first time an object wakes under new code. Only ever add a step at the end:
// code that was rolled back must still run on newer tables. No table has a second index, because every index entry is a
// paid row.
export const STEPS = [`
  CREATE TABLE log    (seq INTEGER PRIMARY KEY, dev INTEGER NOT NULL, n INTEGER NOT NULL, epoch INTEGER NOT NULL, box BLOB NOT NULL) STRICT;
  CREATE TABLE snap   (id INTEGER PRIMARY KEY, upto INTEGER NOT NULL, parts INTEGER NOT NULL, epoch INTEGER NOT NULL, live INTEGER NOT NULL) STRICT;
  CREATE TABLE part   (id INTEGER PRIMARY KEY, box BLOB NOT NULL) STRICT;                  -- id = snap * 1000 + i
  CREATE TABLE file   (id INTEGER PRIMARY KEY, parts INTEGER NOT NULL, epoch INTEGER NOT NULL, bytes INTEGER NOT NULL) STRICT;
  CREATE TABLE file_part(id INTEGER PRIMARY KEY, box BLOB NOT NULL) STRICT;                -- id = file * 1000 + i
  CREATE TABLE ring   (id INTEGER PRIMARY KEY, body BLOB NOT NULL, sig BLOB NOT NULL) STRICT;   -- id = which * 1000000 + n
  CREATE TABLE holders(which INTEGER PRIMARY KEY, state TEXT NOT NULL) STRICT;             -- the ring as checked so far
  CREATE TABLE device (dev INTEGER PRIMARY KEY, member TEXT NOT NULL, key BLOB, last_n INTEGER NOT NULL, last_sum BLOB,
                       seen_day INTEGER NOT NULL, boxes INTEGER NOT NULL, gone INTEGER NOT NULL, push TEXT) STRICT;   -- seen_day: a date, not a time. boxes: sent that day
  CREATE TABLE passkey(id INTEGER PRIMARY KEY, member TEXT NOT NULL, cred BLOB NOT NULL, key BLOB NOT NULL, alg INTEGER NOT NULL, host TEXT NOT NULL) STRICT;
  CREATE TABLE recovery(name BLOB PRIMARY KEY, member TEXT NOT NULL) STRICT, WITHOUT ROWID;
  CREATE TABLE session(id BLOB PRIMARY KEY, hash BLOB, dev INTEGER NOT NULL, member TEXT NOT NULL, until INTEGER NOT NULL) STRICT, WITHOUT ROWID;
  CREATE TABLE remind (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, body BLOB NOT NULL) STRICT;   -- id = dev * 1000000 + the device's own number
  CREATE TABLE allow  (one INTEGER PRIMARY KEY, day INTEGER NOT NULL, read INTEGER NOT NULL, words INTEGER NOT NULL, paper INTEGER NOT NULL,
                       devices INTEGER NOT NULL, links INTEGER NOT NULL) STRICT;           -- what today's allowance has given out
`];
export const SNAP = 1000, FILE = 1000, RING = 1_000_000, REMIND = 1_000_000;
