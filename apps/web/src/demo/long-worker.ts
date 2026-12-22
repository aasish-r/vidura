import { beside, Vault } from '@vidura/engine/browser';
import { longLife } from '@vidura/engine/long-life';
import { load, save } from '@vidura/engine/saved';
import init from '@vidura/engine/sqlite';

self.addEventListener('message', (e: MessageEvent<{ records: number; away: boolean }>) => {
  void (async () => {
    (globalThis as { sqlite3ApiConfig?: unknown }).sqlite3ApiConfig = { disable: { vfs: { opfs: true, 'opfs-wl': true, kvvfs: true } }, warn() {}, error() {}, log() {}, debug() {} };
    const lib = await init({ print() {}, printErr() {}, locateFile: () => new URL('../../../../packages/engine/vendor/sqlite3.wasm', import.meta.url).href });
    const kept = await beside(), db = await new Vault(lib).open(kept.key), store = longLife(e.data.records, 'me'); if (!e.data.away) store.trim(Date.now() - 30 * 864e5);      // as the engine does every day
   
    load(db.sql, Date.now, () => store.device); save(db.sql, { store }); db.close(); await kept.mark(true); self.postMessage(`written ${store.recs.size}`);
  })().catch((x: Error) => { self.postMessage(`failed: ${x.message}`); });
});
