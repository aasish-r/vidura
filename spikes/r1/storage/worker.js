// One "tab". Every database call happens in here; synchronous OPFS handles exist only in dedicated workers.
import init from '/lib/index.mjs';
const N = 50_000, words = 'paid dinner kharcha review Saturday Asha budget Goa flight medicine rent groceries'.split(' ');
let sqlite3, pool, db, careless = false, poolName = 'vidura-pool';
const t = async f => { const a = performance.now(); const v = await f(); return [Math.round(performance.now() - a), v]; };

async function open(vfs) {
  sqlite3 ??= await init({ print() {}, printErr() {} });
  if (vfs === 'opfs-sahpool') {
    if (pool?.isPaused()) await pool.unpauseVfs();
    // By default a failed start DELETES the store. `preserveOnInitFailure` stops that; the other option lets us try again.
    pool ??= await sqlite3.installOpfsSAHPoolVfs(careless ? { name: 'careless-pool', initialCapacity: 6 }
      : { name: poolName, initialCapacity: 6, preserveOnInitFailure: true, forceReinitIfPreviouslyFailed: true });
    return new pool.OpfsSAHPoolDb('/vault.db');
  }
  if (!sqlite3.capi.sqlite3_vfs_find(vfs)) throw new Error('vfs not available');
  return new sqlite3.oo1.DB(`file:vault-${vfs}.db?vfs=${vfs}`, 'c');
}
function fill() {
  db.exec(`DROP TABLE IF EXISTS rec; DROP TABLE IF EXISTS fts; CREATE TABLE rec(id INTEGER PRIMARY KEY, kind TEXT, at INTEGER, body TEXT); CREATE INDEX rec_at ON rec(at);
           CREATE VIRTUAL TABLE fts USING fts5(body, content='', tokenize='trigram');`);
  db.transaction(() => {
    const a = db.prepare('INSERT INTO rec VALUES(?,?,?,?)'), b = db.prepare('INSERT INTO fts(rowid,body) VALUES(?,?)');
    for (let i = 1; i <= N; i++) { const s = `${words[i % 12]} ${words[(i * 7) % 12]} ${i}`; a.bind([i, 'effect', i * 60, s]).stepReset(); b.bind([i, s]).stepReset(); }
    a.finalize(); b.finalize();
  });
}
const cmds = {
  async full({ vfs }) {
    const r = {};
    [r.openMs, db] = await t(() => open(vfs));
    r.version = sqlite3.version.libVersion;
    [r.insert50kWithSearchMs] = await t(fill);
    [r.dayQueryMs] = await t(() => { for (let i = 0; i < 100; i++) db.selectObjects('SELECT * FROM rec WHERE at BETWEEN ? AND ? ORDER BY at', [i * 9000, i * 9000 + 1440]); });
    [r.searchMs, r.found] = await t(() => db.selectValue(`SELECT count(*) FROM fts WHERE fts MATCH '"kharch"'`));
    [r.smallWrites100Ms] = await t(() => { for (let i = 0; i < 100; i++) db.exec({ sql: 'INSERT INTO rec(kind,at,body) VALUES(?,?,?)', bind: ['x', i, 'y'] }); });
    return r;
  },
  async seed() { db = await open('opfs-sahpool'); db.exec('CREATE TABLE IF NOT EXISTS rec(x); DELETE FROM rec; INSERT INTO rec VALUES (1),(2),(3)'); return 3; },
  async openWhenFree({ vfs }) { // after a reload the old page may not have let go yet
    const a = performance.now(); let tries = 0, first;
    for (;;) try { tries++; db = await open(vfs); break; } catch (e) { first ??= e.name; if (performance.now() - a > 20000) throw e; await new Promise(r => setTimeout(r, 50)); }
    let rows; try { rows = db.selectValue('SELECT count(*) FROM rec'); } catch { rows = 'EMPTY DATABASE'; }
    return { ms: Math.round(performance.now() - a), tries, first, rows };
  },
  async count({ vfs }) { const [ms, d] = await t(() => open(vfs)); db = d; return { ms, rows: db.selectValue('SELECT count(*) FROM rec') }; },
  async pause() { db.close(); pool.pauseVfs(); return {}; },
  async lockThenOpen({ vfs }) { // what a waiting tab does
    const a = performance.now();
    return await new Promise((ok, no) => navigator.locks.request('vidura-db' + (careless ? '-careless' : ''), async () => {
      const lockMs = Math.round(performance.now() - a);
      ok({ lockMs, ...(await cmds.openWhenFree({ vfs })) });
      await new Promise(() => {});
    }).catch(no));
  },
  async holdLock() { await new Promise(ok => navigator.locks.request('vidura-db' + (careless ? '-careless' : ''), () => { ok(); return new Promise(() => {}); })); return {}; },
};
onmessage = async e => { careless = !!e.data.careless; poolName = e.data.name ?? 'vidura-pool'; try { postMessage({ ok: await cmds[e.data.cmd](e.data) }); } catch (x) { postMessage({ err: `${x.name}: ${x.message}`.slice(0, 300) }); } };
