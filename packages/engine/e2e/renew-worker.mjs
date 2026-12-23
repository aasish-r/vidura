// A long life in the browser's own store, and the file written anew: how long, how big, and what is there afterwards.
import init from '/packages/engine/vendor/sqlite3.mjs';
import { Vault } from '/packages/engine/src/browser.ts';
import { load, prepare, renewed, save } from '/packages/engine/src/saved.ts';
import { longLife } from '/packages/engine/tools/life.ts';
const key = new Uint8Array(32).fill(7); let db, vault;
const count = () => ({ rows: db.sql.all('SELECT count(*) AS n FROM rec')[0].n, forgotten: db.sql.all('SELECT count(*) AS n FROM forgotten')[0].n, sound: Object.values(db.sql.all('PRAGMA integrity_check')[0])[0], bytes: db.sql.all('SELECT page_count * page_size AS n FROM pragma_page_count(), pragma_page_size()')[0].n });
const cmds = {
  async open() { vault ??= new Vault(await init({ print() {}, printErr() {} })); db = await vault.open(key); prepare(db.sql); return count(); },
  fill({ records }) { save(db.sql, { store: longLife(records) }); const life = load(db.sql, () => 1, () => 'a'); const ids = [...life.store.recs.keys()].filter((_, i) => i % 50 === 7); life.store.forget(ids, 'meera'); save(db.sql, life); return count(); },
  renew() { const at = performance.now(); renewed(db.sql, 1); return Math.round(performance.now() - at); },
};
addEventListener('message', async (e) => { try { postMessage({ ok: await cmds[e.data.cmd](e.data) }); } catch (x) { postMessage({ err: `${x.name}: ${x.message}`.slice(0, 300) }); } });
