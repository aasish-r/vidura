// The same data and the same questions for every candidate, so numbers compare.
// Invented records only. Works as a classic script (window.VBench) and as a CommonJS module.
(function (root) {
  const DAY = 86400000;
  const T0 = Date.UTC(2024, 0, 1);
  const N = 50000;
  const WORDS = ['kharcha chai', 'dinner with Asha', 'auto se office', 'sabzi aur doodh', 'review Q4 plan',
    'call Amma', 'Goa budget', 'bijli ka bill', 'run 5 km', 'migraine since morning', 'kiraya', 'film tonight',
    'deep work', 'guitar practice', 'dawai li', 'Kiran ka birthday', 'groceries', 'Good film. Tired, but glad I went.'];
  function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const SCHEMA = [
    'CREATE TABLE IF NOT EXISTS rec(id INTEGER PRIMARY KEY, kind INTEGER NOT NULL, at INTEGER NOT NULL, minor INTEGER, body TEXT NOT NULL)',
    'CREATE INDEX IF NOT EXISTS rec_at ON rec(at)',
    'CREATE INDEX IF NOT EXISTS rec_kind_at ON rec(kind, at)',
    "CREATE VIRTUAL TABLE IF NOT EXISTS rec_fts USING fts5(body, content='rec', content_rowid='id', tokenize='trigram')",
    'CREATE TRIGGER IF NOT EXISTS rec_ai AFTER INSERT ON rec BEGIN INSERT INTO rec_fts(rowid, body) VALUES (new.id, new.body); END',
  ];
  const INSERT = 'INSERT INTO rec(id, kind, at, minor, body) VALUES (?,?,?,?,?)';
  const LAST_DAY = T0 + 999 * DAY; // 1,000 days, about 50 records a day
  function rows() {
    const r = rng(7), out = [];
    for (let i = 0; i < N; i++) {
      const kind = Math.floor(r() * 5);
      out.push([i + 1, kind, T0 + Math.floor(r() * 1000 * DAY), kind === 1 ? Math.floor(r() * 500000) : 0,
        WORDS[Math.floor(r() * WORDS.length)] + ' ' + Math.floor(r() * 10000)]);
    }
    return out;
  }
  const Q = {
    day: (d) => `SELECT id, kind, at, minor, body FROM rec WHERE at >= ${d} AND at < ${d + DAY} ORDER BY at`,
    search: (w) => `SELECT rec.id, rec.at, rec.body FROM rec_fts JOIN rec ON rec.id = rec_fts.rowid WHERE rec_fts MATCH '"${w}"' ORDER BY rec.at DESC LIMIT 50`,
    line: () => `SELECT at / ${DAY} AS d, sum(minor) AS s FROM rec WHERE kind = 1 GROUP BY d ORDER BY d`,
    many: () => 'SELECT id, kind, at, minor, body FROM rec ORDER BY at DESC LIMIT 5000',
    count: () => 'SELECT count(*) AS n FROM rec',
  };
  const p = (a, q) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(2); };
  // db = { exec(sql), insertMany(sql, rows), all(sql) }, all async.
  async function run(db, name) {
    const now = () => performance.now(), res = { engine: name };
    let t = now(); const data = rows(); res.makeRowsMs = Math.round(now() - t);
    for (const s of SCHEMA) await db.exec(s);
    t = now(); await db.insertMany(INSERT, data); res.insert50kMs = Math.round(now() - t);
    async function time(label, n, f) {
      const ts = []; let len = 0;
      for (let i = 0; i < n; i++) { const a = now(); len = (await f(i)).length; ts.push(now() - a); }
      res[label] = { n, rows: len, first: +ts[0].toFixed(2), p50: p(ts, 0.5), p95: p(ts, 0.95) };
    }
    await time('day', 100, (i) => db.all(Q.day(T0 + ((i * 37) % 1000) * DAY)));
    const words = ['kharch', 'budget', 'Asha', 'glad', 'bijli'];
    await time('search', 40, (i) => db.all(Q.search(words[i % words.length])));
    await time('lineByDay', 10, () => db.all(Q.line()));
    await time('read5000', 10, () => db.all(Q.many()));
    return res;
  }
  const api = { DAY, T0, LAST_DAY, SCHEMA, INSERT, Q, rows, run, p };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VBench = api;
})(typeof self !== 'undefined' ? self : globalThis);
