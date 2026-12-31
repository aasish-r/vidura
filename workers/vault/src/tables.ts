// Everything the server can see about one person. A column added here is a column added to docs/server.md.
//
// Numbered steps, run in one transaction the first time an object wakes under new code. **A step that ever ran for a person is never touched again: only add one
// at the end.** workers/online.ts compares them with the version that is online and stops when one was changed. Code that was rolled back must still run on newer
// tables, so whoever writes a row names its columns, and a new column has to do without a value. No table has a second index, because every index entry is a paid row.
export const STEPS = [`
  CREATE TABLE log    (seq INTEGER PRIMARY KEY, dev INTEGER NOT NULL, n INTEGER NOT NULL, box BLOB NOT NULL) STRICT;
  CREATE TABLE snap   (id INTEGER PRIMARY KEY, upto INTEGER NOT NULL, parts INTEGER NOT NULL, live INTEGER NOT NULL) STRICT;
  CREATE TABLE part   (id INTEGER PRIMARY KEY, box BLOB NOT NULL) STRICT;                  -- id = snap * 1000 + i
  CREATE TABLE device (dev INTEGER PRIMARY KEY, last_n INTEGER NOT NULL, last_sum BLOB, day INTEGER NOT NULL, boxes INTEGER NOT NULL,
                       push TEXT) STRICT;                                                  -- day: a date, not a time. boxes: how many were sent that day
  CREATE TABLE ring   (id INTEGER PRIMARY KEY, body BLOB NOT NULL, sig BLOB NOT NULL) STRICT;   -- id = which * 1000000 + n
  CREATE TABLE holders(which INTEGER PRIMARY KEY, state BLOB NOT NULL) STRICT;             -- each ring as checked so far
  CREATE TABLE session(keep BLOB PRIMARY KEY, used BLOB NOT NULL, member TEXT NOT NULL, since INTEGER NOT NULL) STRICT, WITHOUT ROWID;   -- keep: a hash of the token. used: the challenge
  CREATE TABLE paper  (id TEXT PRIMARY KEY, name BLOB NOT NULL) STRICT, WITHOUT ROWID;     -- the notes left at the door, by holder, to take back when the holder goes
  CREATE TABLE file   (file BLOB NOT NULL, i INTEGER NOT NULL, parts INTEGER NOT NULL, bytes INTEGER NOT NULL, box BLOB,
                       PRIMARY KEY(file, i)) STRICT, WITHOUT ROWID;                        -- box: NULL when the bytes are in R2
  CREATE TABLE remind (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, body BLOB NOT NULL) STRICT;   -- id = dev * 2^32 + the device's own number
  -- What today's allowance has given out.
  CREATE TABLE allow  (one INTEGER PRIMARY KEY, day INTEGER NOT NULL, read INTEGER NOT NULL, words INTEGER NOT NULL, paper INTEGER NOT NULL,
                       holders INTEGER NOT NULL, links INTEGER NOT NULL, writes INTEGER NOT NULL) STRICT;
`, `
  -- A file that is not whole yet. until: the date it goes, if no more of it comes.
  CREATE TABLE half   (file BLOB PRIMARY KEY, parts INTEGER NOT NULL, until INTEGER NOT NULL) STRICT, WITHOUT ROWID;
`, `
  -- The holder that left the note.
  ALTER TABLE paper ADD COLUMN who TEXT;
`, `
  -- What this month's tickets weigh together, and the step the door was told. One row, written over when a month begins. Without the row nobody is counted here: a check of ours.
  CREATE TABLE month  (one INTEGER PRIMARY KEY, month TEXT NOT NULL, weight INTEGER NOT NULL, step INTEGER) STRICT;
  INSERT INTO month(one, month, weight, step) VALUES(1, '', 0, NULL);
`];
/** Behind the switch (docs/decisions/235). Whoever turns it on puts this at the end of STEPS. */
export const LISTS = `
  -- What a closed phone is to ring, in one piece that only that phone opens. n: how often it was left. mark: the devices' own number for what it says. got: the phone's sign that it opened one.
  CREATE TABLE list   (dev INTEGER PRIMARY KEY, n INTEGER NOT NULL, mark BLOB NOT NULL, body BLOB NOT NULL, got BLOB NOT NULL) STRICT;
`;
export const PART = 1000, RING = 1_000_000, REMIND = 2 ** 32;
