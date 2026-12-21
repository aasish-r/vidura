'use strict';
importScripts('sqlite3.js');
let s, pool, db, vfs;
async function start() {
  s = await self.sqlite3InitModule({ print() {}, printErr() {} });
  pool = await s.installOpfsSAHPoolVfs({ name: 'vault', initialCapacity: 6, preserveOnInitFailure: true, forceReinitIfPreviouslyFailed: true });
  s.capi.sqlite3mc_vfs_create('vault', 1); vfs = 'multipleciphers-vault';
  db = new s.oo1.DB({ filename: '/spike.db', flags: 'c', vfs });
  // A throwaway key, given raw so that no slow passphrase step runs. In the product it comes from the Keystore.
  db.exec("PRAGMA cipher='chacha20'"); db.exec("PRAGMA key='raw:hex:" + '11'.repeat(32) + "'");
  db.exec('PRAGMA journal_mode=TRUNCATE; PRAGMA synchronous=NORMAL;');
}
const ready = start();
const torn = () => db.selectValue('SELECT count(*) FROM rec WHERE minor = -1');
const h = {
  async open() {
    db.exec('CREATE TABLE IF NOT EXISTS probe(x)');
    const head = String.fromCharCode(...pool.exportFile('/spike.db').slice(0, 6));
    return { vfs, plainHeader: head === 'SQLite', cipher: db.selectValue('PRAGMA cipher'), sqlite: s.version.libVersion, page: db.selectValue('PRAGMA page_size') };
  },
  fresh() { db.exec('DROP TABLE IF EXISTS rec_fts; DROP TABLE IF EXISTS rec;'); return 0; },
  exec(sql) { db.exec(sql); return 0; },
  all(sql) { return db.selectObjects(sql); },
  insertMany([sql, rows]) { db.transaction(() => { const st = db.prepare(sql); try { for (const r of rows) st.bind(r).stepReset(); } finally { st.finalize(); } }); return rows.length; },
  // A change too big for the cache, so half of it reaches the file before it is finished.
  begin() { db.exec('PRAGMA cache_size=20; BEGIN; UPDATE rec SET minor = -1;'); return { changedInside: torn() }; },
  rollback() { db.exec('ROLLBACK'); return { leftAfterRollback: torn() }; },
  check() { return { leftOver: torn(), records: db.selectValue('SELECT count(*) FROM rec'), integrity: db.selectValue('PRAGMA integrity_check') }; },
};
onmessage = async (e) => { const { id, m, a } = e.data; try { await ready; postMessage({ id, ok: await h[m](a) }); } catch (x) { postMessage({ id, err: String(x) }); } };
