// One small object for the whole service. It holds the three things that exist before anyone is signed in: invites, the
// locked notes that lead a paper key to its vault, and the mailboxes two devices meet in. Asking it for something it does
// not have never writes a row.
import { DurableObject } from 'cloudflare:workers';
import { TIMES } from '@vidura/sync/protocol';
import type { Env } from './env.ts';

const buf = (b: Uint8Array): ArrayBuffer => b.slice().buffer as ArrayBuffer;
const same = (a: ArrayBuffer, b: Uint8Array): boolean => { const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };

export class Door extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS invite(code BLOB PRIMARY KEY, until INTEGER NOT NULL, ring BLOB) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS note(name BLOB PRIMARY KEY, note BLOB NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS box(name BLOB NOT NULL, slot TEXT NOT NULL, until INTEGER NOT NULL, body BLOB, PRIMARY KEY(name, slot)) STRICT, WITHOUT ROWID;`);
  }

  async invite(codes: Uint8Array[], until: number): Promise<void> {
    for (const c of codes) this.sql.exec('INSERT OR IGNORE INTO invite(code, until, ring) VALUES(?, ?, NULL)', buf(c), until);
    await this.wake(until);
  }
  /** One invite, one ring. The same ring may ask again for a day, because an answer can get lost on the way back. Then the
   *  row goes, and with it any trace of which code made which vault. */
  async redeem(code: Uint8Array, ring: Uint8Array): Promise<boolean> {
    const now = Date.now();
    const row = this.sql.exec<{ ring: ArrayBuffer | null }>('SELECT ring FROM invite WHERE code = ? AND until > ?', buf(code), now).toArray()[0];
    if (!row) return false;
    if (row.ring) return same(row.ring, ring);
    this.sql.exec('UPDATE invite SET ring = ?, until = ? WHERE code = ?', buf(ring), now + TIMES.spentCode, buf(code));
    await this.wake(now + TIMES.spentCode);
    return true;
  }

  find(name: Uint8Array): Uint8Array | null {
    const row = this.sql.exec<{ note: ArrayBuffer }>('SELECT note FROM note WHERE name = ?', buf(name)).toArray()[0];
    return row ? new Uint8Array(row.note) : null;
  }
  /** `mine`: the vault has used this name before, so it may write over it. */
  keep(name: Uint8Array, note: Uint8Array, mine: boolean): boolean {
    if (this.sql.exec(`INSERT OR ${mine ? 'REPLACE' : 'IGNORE'} INTO note(name, note) VALUES(?, ?)`, buf(name), buf(note)).rowsWritten) return true;
    return same(this.sql.exec<{ note: ArrayBuffer }>('SELECT note FROM note WHERE name = ?', buf(name)).one().note, note);     // its answer was lost
  }
  drop(names: Uint8Array[]): void { for (const n of names) this.sql.exec('DELETE FROM note WHERE name = ?', buf(n)); }
  /** A vault is forgotten: its notes go, and its invite, or the same code would open a new one with a new day's allowance. */
  forget(names: Uint8Array[], ring: Uint8Array): void { this.drop(names); this.sql.exec('DELETE FROM invite WHERE ring = ?', buf(ring)); }

  /** The caller has checked that a signed-in device is asking. The slot '' marks a mailbox as open. */
  async open(name: Uint8Array): Promise<void> {
    const now = Date.now();
    if (this.live(name, now)) return;
    this.sql.exec('DELETE FROM box WHERE name = ?', buf(name));
    this.sql.exec("INSERT INTO box(name, slot, until, body) VALUES(?, '', ?, NULL)", buf(name), now + TIMES.mailbox);
    await this.wake(now + TIMES.mailbox);
  }
  /** The first to write a slot has it. Someone who copied the code and comes second finds it taken. */
  put(name: Uint8Array, slot: string, body: Uint8Array): 'ok' | 'unknown' | 'taken' {
    const until = this.live(name, Date.now());
    if (!until) return 'unknown';
    if (this.sql.exec('INSERT OR IGNORE INTO box(name, slot, until, body) VALUES(?, ?, ?, ?)', buf(name), slot, until, buf(body)).rowsWritten) return 'ok';
    const there = this.sql.exec<{ body: ArrayBuffer }>('SELECT body FROM box WHERE name = ? AND slot = ?', buf(name), slot).one().body;
    return same(there, body) ? 'ok' : 'taken';       // the same note again: its answer was lost
  }
  get(name: Uint8Array, slot: string): Uint8Array | 'unknown' | 'wait' {
    if (!this.live(name, Date.now())) return 'unknown';
    const row = this.sql.exec<{ body: ArrayBuffer }>('SELECT body FROM box WHERE name = ? AND slot = ?', buf(name), slot).toArray()[0];
    return row ? new Uint8Array(row.body) : 'wait';
  }

  private live(name: Uint8Array, now: number): number {
    return this.sql.exec<{ until: number }>("SELECT until FROM box WHERE name = ? AND slot = '' AND until > ?", buf(name), now).toArray()[0]?.until ?? 0;
  }
  private async wake(at: number): Promise<void> {
    const set = await this.ctx.storage.getAlarm();
    if (set === null || set > at) await this.ctx.storage.setAlarm(at);
  }
  override async alarm(): Promise<void> {
    const now = Date.now();
    this.sql.exec('DELETE FROM invite WHERE until <= ?', now);
    this.sql.exec('DELETE FROM box WHERE until <= ?', now);
    const next = this.sql.exec<{ at: number | null }>('SELECT min(until) AS at FROM (SELECT until FROM invite UNION ALL SELECT until FROM box)').one().at;
    if (next !== null) await this.ctx.storage.setAlarm(next);
  }
}
