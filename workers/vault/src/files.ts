// Where the locked bytes of attachments sit. FILES = "object" keeps them in the person's own object, which is all the free
// plan offers. FILES = "r2" is eleven times cheaper per GB on the paid plan. The list of parts stays in the object either
// way, so the two can be mixed: a part written before the switch is still found where it was put.
import { Status } from './answer.ts';
import type { Env } from './env.ts';

type Part = { parts: number; box: ArrayBuffer | null };
export class Files {
  private env: Env; private sql: () => SqlStorage; private vault: string;
  private open: () => boolean;
  /** `open`: is the vault still there? A part may arrive while everything is being forgotten. */
  constructor(env: Env, sql: () => SqlStorage, vault: string, open: () => boolean) { this.env = env; this.sql = sql; this.vault = vault; this.open = open; }

  private bucket(): R2Bucket { if (!this.env.BUCKET) throw new Error('no BUCKET'); return this.env.BUCKET; }
  private at(file: ArrayBuffer, i: number): string { return `${this.vault}/${[...new Uint8Array(file)].map((x) => x.toString(16).padStart(2, '0')).join('')}/${i}`; }

  /** How many parts this file was started with, or undefined. */
  parts(file: ArrayBuffer): number | undefined { return this.sql().exec<{ parts: number }>('SELECT parts FROM file WHERE file = ? LIMIT 1', file).toArray()[0]?.parts; }
  has(file: ArrayBuffer, i: number): boolean { return this.sql().exec('SELECT 1 FROM file WHERE file = ? AND i = ?', file, i).toArray().length > 0; }
  async put(file: ArrayBuffer, i: number, parts: number, box: ArrayBuffer): Promise<void> {
    const away = this.env.FILES === 'r2';
    if (away) await this.bucket().put(this.at(file, i), box);
    try { if (!this.open()) throw new Status(401); this.sql().exec('INSERT OR IGNORE INTO file VALUES(?, ?, ?, ?, ?)', file, i, parts, box.byteLength, away ? null : box); } catch (e) {
      if (away) await this.bucket().delete(this.at(file, i));     // the vault was erased while the part was on its way
      throw e;
    }
  }
  async get(file: ArrayBuffer, i: number): Promise<{ parts: number; box: ArrayBuffer } | null> {
    const p = this.sql().exec<Part>('SELECT parts, box FROM file WHERE file = ? AND i = ?', file, i).toArray()[0];
    if (!p) return null;
    const box = p.box ?? await (await this.bucket().get(this.at(file, i)))?.arrayBuffer();
    return box ? { parts: p.parts, box } : null;
  }
  /** Those of one file, or of all. */
  async drop(file?: ArrayBuffer): Promise<void> {
    const where = file ? 'WHERE file = ?' : '', args = file ? [file] : [];
    const away = this.sql().exec<{ file: ArrayBuffer; i: number }>(`SELECT file, i FROM file ${where} ${file ? 'AND' : 'WHERE'} box IS NULL`, ...args).toArray();
    for (let k = 0; k < away.length; k += 1000) await this.bucket().delete(away.slice(k, k + 1000).map((p) => this.at(p.file, p.i)));
    this.sql().exec(`DELETE FROM file ${where}`, ...args);
  }
  /** Bytes the object's own database does not know about. */
  away(): number { return this.env.FILES === 'r2' ? this.sql().exec<{ b: number | null }>('SELECT sum(bytes) AS b FROM file WHERE box IS NULL').one().b ?? 0 : 0; }
}
