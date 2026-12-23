// Works on the files below the engine: holds one so that a start fails, opens a pool with the options given, and looks at raw bytes.
import init from '/packages/engine/vendor/sqlite3.mjs';
import { POOL } from '/packages/engine/src/browser.ts';
let lib, pool, held;
const dir = async (name) => { let d = await navigator.storage.getDirectory(); for (const p of [`.${name}`, '.opaque']) d = await d.getDirectoryHandle(p); return d; };
const cmds = {
  async load() { lib ??= await init({ print() {}, printErr() {} }); return true; },
  async open({ name, careless }) { lib ??= await init({ print() {}, printErr() {} }); pool = await lib.installOpfsSAHPoolVfs({ ...POOL, name, ...(careless ? { preserveOnInitFailure: false } : {}) }); const db = new pool.OpfsSAHPoolDb('/t.db'); db.exec('CREATE TABLE IF NOT EXISTS r(x)'); const rows = db.selectValue('SELECT count(*) FROM r'); db.close(); return rows; },
  fill() { const db = new pool.OpfsSAHPoolDb('/t.db'); db.exec('INSERT INTO r VALUES (1),(2),(3)'); db.close(); return 3; },
  /** The next start fails, as it does when the page before still holds a file, but with nothing held that would also stop a deletion. */
  fail() { // the library first tries one spare file; only a failure on the store's own files leads to its deletion
    const real = FileSystemFileHandle.prototype.createSyncAccessHandle;
    FileSystemFileHandle.prototype.createSyncAccessHandle = function (...a) { if (this.name.startsWith('.opfs-sahpool-sync-check')) return real.apply(this, a); FileSystemFileHandle.prototype.createSyncAccessHandle = real; return Promise.reject(new DOMException('held', 'NoModificationAllowedError')); }; return true;
  },
  pause() { pool.pauseVfs(); return true; },
  async hold({ name }) { for await (const f of (await dir(name)).values()) { held = await f.createSyncAccessHandle(); return true; } return false; },
  drop() { held.close(); return true; },
  /** Takes away most of what is kept for one last line. How much there was. */
  async less({ bytes }) { const on = await (await (await navigator.storage.getDirectory()).getFileHandle('room')).createSyncAccessHandle(), was = on.getSize(); on.truncate(bytes); on.flush(); on.close(); return was; },
  async raw({ name, words }) { const all = []; for await (const f of (await dir(name)).values()) all.push(new Uint8Array(await (await f.getFile()).arrayBuffer())); const text = all.map((b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; }).join(''); return { bytes: text.length, found: words.filter((w) => text.includes(w)) }; },
};
addEventListener('message', async (e) => { try { postMessage({ ok: await cmds[e.data.cmd](e.data) }); } catch (x) { postMessage({ err: `${x.name}: ${x.message}`.slice(0, 200) }); } });
