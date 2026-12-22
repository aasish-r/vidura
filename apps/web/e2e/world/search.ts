// Looks through everything a server keeps on its disk for words that should not be there, in every form in which they could lie.
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { constants, inflateRawSync } from 'node:zlib';

const files = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));

/** SQLite tidies up when it likes: what stood in a journal moves into the main file, which may have been read already, and the journal is gone.
 *  So a look counts only when the disk was the same before and after it. Otherwise everything is read once more. */
function still<T>(dir: string, read: () => T): T {
  const state = () => files(dir).map((f) => { const { size, mtimeMs } = statSync(f); return `${f} ${size} ${mtimeMs}`; }).join('\n');
  let last: unknown;
  for (let i = 0; i < 20; i++) {
    try { const before = state(), out = read(); if (state() === before) return out; last = undefined; } catch (e) { last = e; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
  }
  throw new Error('The disk never held still long enough to be read as a whole', { cause: last });
}

/** The same words as they look written plainly or as base64, which looks different at each of three starting places. */
export function forms(words: string): [string, Buffer][] {
  const plain = Buffer.from(words), out: [string, Buffer][] = [['text', plain], ['text', Buffer.from(words, 'utf16le')], ['hex', Buffer.from(plain.toString('hex'))], ['hex', Buffer.from(plain.toString('hex').toUpperCase())]];
  for (const k of [0, 1, 2]) {
    const all = Buffer.concat([Buffer.alloc(k), plain]).toString('base64').slice([0, 2, 3][k], Math.floor(((k + plain.length) * 8) / 6));
    for (const b of new Set([all, all.replaceAll('+', '-').replaceAll('/', '_')])) out.push(['base64', Buffer.from(b)]);
  }
  return out;
}
/** Every value in every row of every database. Each is read from a copy, with its journal, so that nothing is disturbed. */
export function rows(dir: string): { table: string; value: Buffer }[] {
  const out: { table: string; value: Buffer }[] = [], to = mkdtempSync(path.join(tmpdir(), 'vidura-look-'));
  try {
    for (const [i, f] of files(dir).filter((x) => x.endsWith('.sqlite')).entries()) {
      const at = path.join(to, `${i}.sqlite`); copyFileSync(f, at); if (existsSync(`${f}-wal`)) copyFileSync(`${f}-wal`, `${at}-wal`);
      const db = new DatabaseSync(at);
      for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]) {
        const all = db.prepare(`SELECT * FROM "${name}"`); all.setReadBigInts(true);          // a time in microseconds is larger than a number here can be
        for (const row of all.all()) for (const v of Object.values(row)) if (v instanceof Uint8Array || typeof v === 'string') out.push({ table: name, value: Buffer.from(v as string) });
      }
      db.close();
    }
  } finally { rmSync(to, { recursive: true, force: true }); }
  return out;
}
/** What is squeezed and not locked opens again for anyone. Where it begins is not known, so every place is tried. */
function* opened(b: Buffer): Generator<Buffer> {
  for (let i = 0; i < b.length - 8; i++) {
    let out: Buffer; try { out = inflateRawSync(b.subarray(i), { finishFlush: constants.Z_SYNC_FLUSH, maxOutputLength: 4_000_000 }); } catch { continue; }
    if (out.length > 8) yield out;
  }
}
/** In which forms these words lie there. Empty: in none that we know. `read`: called after each file, for the test of a disk that changes meanwhile. */
export function search(dir: string, words: string, read: () => void = () => {}): string[] {
  const all = forms(words), found = new Set<string>(), look = (b: Buffer, how = '') => { for (const [form, f] of all) if (b.includes(f)) found.add(how || form); };
  const disk = still(dir, () => ({ whole: files(dir).map((f) => { const b = readFileSync(f); read(); return b; }), rows: rows(dir) }));
  for (const b of disk.whole) look(b);
  for (const { value } of disk.rows) { look(value); for (const o of opened(value)) look(o, 'squeezed'); }
  return [...found].sort();
}
/** Is there a row in this table whose value begins so? */
export const lies = (dir: string, table: string, start: Buffer): boolean => still(dir, () => rows(dir)).some((r) => r.table === table && r.value.subarray(0, start.length).equals(start));
