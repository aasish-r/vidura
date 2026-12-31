// Not in tables.ts, where everything counts as a table that people's vaults have.
/** Behind the switch (docs/decisions/248). Whoever turns it on puts this at the end of STEPS. */
export const LISTS = `
  -- What a closed phone is to ring, in one piece that only that phone opens. n: how often it was left. mark: the devices' own number for what it says. got: the phone's sign that it opened one.
  CREATE TABLE list   (dev INTEGER PRIMARY KEY, n INTEGER NOT NULL, mark BLOB NOT NULL, body BLOB NOT NULL, got BLOB NOT NULL) STRICT;
`;
