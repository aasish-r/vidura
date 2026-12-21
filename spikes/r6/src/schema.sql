-- The readable database on the device. TypeScript (schema.ts) owns the shape; this is its projection for asking questions.
-- What syncs is `change`. Everything else can be rebuilt from it, so a migration is: drop, create, replay.
PRAGMA foreign_keys = OFF;              -- a change can name a record that has not arrived yet

CREATE TABLE change (                   -- the only thing that is sent, received and undone
  at TEXT NOT NULL, part TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, from_id TEXT, undoes TEXT, say TEXT, ops TEXT NOT NULL,
  PRIMARY KEY (at, part)                -- part: '' is mine alone; otherwise the audience this piece is locked for
) WITHOUT ROWID;
CREATE TABLE reg (                      -- who wrote each field last (at), and which change its value came from (src)
  id TEXT, f TEXT, at TEXT NOT NULL, src TEXT NOT NULL, PRIMARY KEY (id, f)
) WITHOUT ROWID;

CREATE TABLE thing (
  id TEXT PRIMARY KEY, role TEXT NOT NULL, name TEXT NOT NULL, state TEXT, parent TEXT, about TEXT, holder TEXT, audience TEXT, by TEXT NOT NULL,
  due TEXT, always INTEGER, page TEXT, sealed INTEGER, body TEXT NOT NULL    -- body: the whole record as JSON; the columns are what queries filter on
) WITHOUT ROWID;
CREATE INDEX thing_role ON thing (role, state);
CREATE INDEX thing_parent ON thing (parent) WHERE parent IS NOT NULL;
CREATE INDEX thing_about ON thing (about, role) WHERE about IS NOT NULL;
CREATE INDEX thing_audience ON thing (audience) WHERE audience IS NOT NULL;

CREATE TABLE happening (
  n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, act TEXT NOT NULL, state TEXT NOT NULL, day TEXT NOT NULL, start TEXT, minutes INTEGER, zone TEXT,
  thing TEXT, slot TEXT, about TEXT, audience TEXT, by TEXT NOT NULL, text TEXT, body TEXT NOT NULL
);
CREATE INDEX happening_day ON happening (day, act);
CREATE INDEX happening_thing ON happening (thing, day) WHERE thing IS NOT NULL;
CREATE INDEX happening_open ON happening (thing) WHERE state = 'planned';

CREATE TABLE effect (                   -- day and done are copied here so that a line is one index range and nothing else
  thing TEXT NOT NULL, day TEXT NOT NULL, happening INTEGER NOT NULL, i INTEGER NOT NULL, kind TEXT NOT NULL, unit TEXT, n INTEGER, done INTEGER NOT NULL,
  PRIMARY KEY (thing, day, happening, i)
) WITHOUT ROWID;
CREATE INDEX effect_happening ON effect (happening);

CREATE TABLE source (                   -- every witness of a record; "what did this sentence become" reads it backwards
  source TEXT NOT NULL, record TEXT NOT NULL, said_as TEXT NOT NULL, n INTEGER, PRIMARY KEY (source, record)
) WITHOUT ROWID;
CREATE INDEX source_record ON source (record);

CREATE VIRTUAL TABLE words USING fts5(text, fold, id UNINDEXED, day UNINDEXED, act UNINDEXED, tokenize = 'trigram');
