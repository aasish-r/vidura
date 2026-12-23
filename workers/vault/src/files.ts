// Where the locked bytes of attachments sit. FILES = "object" keeps them in the person's own object. FILES = "r2" puts them into a bucket, which has
// more room. The list of parts stays in the object either way, so the two can be mixed: a part is found where it was put, before and after a switch.
//
// The bucket and the list are not written in one step, so three rules hold here.
//   Before the first part of a file goes out, a row in `half` says that it is on its way. The row goes when the file is whole. So nothing lies in the
//   bucket that no list knows of, and what never became whole is taken away after some days.
//   What this vault asks of the bucket stands in one line (`next`). A delete never overtakes a part, nor a part a delete.
//   "Forget everything" asks the bucket itself what lies there under this vault's name, and not the list, which may be an older one.
import { TIMES } from '@vidura/sync/protocol';
import { Status } from './answer.ts';
import type { Env } from './env.ts';

type Part = { parts: number; box: ArrayBuffer | null };
const DAY = 86_400_000;
export class Files {
  private env: Env; private sql: () => SqlStorage; private vault: string;
  private open: () => boolean; private last: Promise<unknown> = Promise.resolve();
  /** `open`: is the vault still there? A part may arrive while everything is being forgotten. */
  constructor(env: Env, sql: () => SqlStorage, vault: string, open: () => boolean) { this.env = env; this.sql = sql; this.vault = vault; this.open = open; }

  private bucket(): R2Bucket { if (!this.env.BUCKET) throw new Error('no BUCKET'); return this.env.BUCKET; }
  /** The object's own id, the file's random one and a number: nothing in it was chosen by a person. */
  private at(file: ArrayBuffer, i: number): string { return `${this.vault}/${[...new Uint8Array(file)].map((x) => x.toString(16).padStart(2, '0')).join('')}/${i}`; }
  /** One after the other, whatever became of the one before. */
  private next<T>(work: () => Promise<T>): Promise<T> { const mine = this.last.then(work); this.last = mine.catch(() => {}); return mine; }

  /** How many parts this file was started with, or undefined. */
  parts(file: ArrayBuffer): number | undefined { return this.sql().exec<{ parts: number }>('SELECT parts FROM file WHERE file = ?1 UNION ALL SELECT parts FROM half WHERE file = ?1 LIMIT 1', file).toArray()[0]?.parts; }
  has(file: ArrayBuffer, i: number): boolean { return this.sql().exec('SELECT 1 FROM file WHERE file = ? AND i = ?', file, i).toArray().length > 0; }
  /** `may`: asked when it is this part's turn, because much may have happened while it waited. false: it is here already. `wake`: sets the alarm for unfinished files. */
  put(file: ArrayBuffer, i: number, parts: number, box: ArrayBuffer, may: () => boolean, wake: () => Promise<void>): Promise<void> {
    return this.next(async () => {
      if (!this.open()) throw new Status(401);
      if (!may()) return;
      const away = this.env.FILES === 'r2', half = away || parts > 1;
      if (half) { this.begun(file, parts); await wake(); }      // both before a byte goes out: whatever stops this part, what it left is taken away
      if (!this.open()) throw new Status(401);
      if (away) await this.bucket().put(this.at(file, i), box);
      if (!this.open()) throw new Status(401);                 // everything is being forgotten. That waits in line behind this part, and takes it along
      this.sql().exec('INSERT OR IGNORE INTO file(file, i, parts, bytes, box) VALUES(?, ?, ?, ?, ?)', file, i, parts, box.byteLength, away ? null : box);
      if (half && this.sql().exec<{ c: number }>('SELECT count(*) AS c FROM file WHERE file = ?', file).one().c === parts) this.sql().exec('DELETE FROM half WHERE file = ?', file);
    });
  }
  /** It is on its way, and has some days from today. A date and no time, so that a file that takes long costs one row a day. */
  private begun(file: ArrayBuffer, parts: number): void {
    const until = Math.floor(Date.now() / DAY) * DAY + DAY + TIMES.halfFile, had = this.sql().exec<{ until: number }>('SELECT until FROM half WHERE file = ?', file).toArray()[0]?.until;
    if (had !== until) this.sql().exec('INSERT OR REPLACE INTO half(file, parts, until) VALUES(?, ?, ?)', file, parts, until);
  }
  async get(file: ArrayBuffer, i: number): Promise<{ parts: number; box: ArrayBuffer } | null> {
    const p = this.sql().exec<Part>('SELECT parts, box FROM file WHERE file = ? AND i = ?', file, i).toArray()[0];
    if (!p) return null;
    const box = p.box ?? await (await this.bucket().get(this.at(file, i)))?.arrayBuffer();
    return box ? { parts: p.parts, box } : null;
  }
  /** Before anything is said to be gone: throws when the list names parts in a bucket, and none is bound. `file`: only this one. */
  reach(file?: ArrayBuffer): void { if (!this.env.BUCKET && this.sql().exec(`SELECT 1 FROM file WHERE box IS NULL${file ? ' AND file = ?' : ''} LIMIT 1`, ...(file ? [file] : [])).toArray().length) this.bucket(); }
  /** One file, whole or not. The bucket first and the list after: stopped between the two, asking again does the rest. `still`: asked when it is its turn. */
  drop(file: ArrayBuffer, still: () => boolean = () => true): Promise<void> {
    return this.next(async () => {
      if (!this.open() || !still()) return;
      this.reach(file);
      const parts = this.parts(file), away = this.sql().exec('SELECT 1 FROM half WHERE file = ?1 UNION ALL SELECT 1 FROM file WHERE file = ?1 AND box IS NULL LIMIT 1', file).toArray().length > 0;
      if (parts !== undefined && away && this.env.BUCKET) await this.bucket().delete(Array.from({ length: parts }, (_, i) => this.at(file, i)));
      if (this.open()) for (const t of ['file', 'half']) this.sql().exec(`DELETE FROM ${t} WHERE file = ?`, file);
    });
  }
  /** Everything of this vault. The caller empties the object after it. */
  forget(): Promise<void> {
    return this.next(async () => {
      if (!this.env.BUCKET) return;
      for (;;) {
        const { objects } = await this.bucket().list({ prefix: `${this.vault}/` }); if (!objects.length) return;
        await this.bucket().delete(objects.map((o) => o.key));
      }
    });
  }
  /** When the next unfinished file is to go, in milliseconds. */
  due(): number | null { return this.sql().exec<{ at: number | null }>('SELECT min(until) AS at FROM half').one().at; }
  /** Those whose time is over go now. false: the bucket did not answer. */
  async sweep(now: number): Promise<boolean> {
    const late = (file: ArrayBuffer) => this.sql().exec('SELECT 1 FROM half WHERE file = ? AND until <= ?', file, now).toArray().length > 0;
    try { for (const { file } of this.sql().exec<{ file: ArrayBuffer }>('SELECT file FROM half WHERE until <= ? LIMIT 40', now).toArray()) await this.drop(file, () => late(file)); return true; } catch { return false; }
  }
  /** Bytes that the object's own database does not hold. */
  away(): number { return this.sql().exec<{ b: number | null }>('SELECT sum(bytes) AS b FROM file WHERE box IS NULL').one().b ?? 0; }
}
