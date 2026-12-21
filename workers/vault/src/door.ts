// One small object for the whole service. It holds the three things that exist before anyone is signed in: invites,
// the names recovery keys are found by, and the mailboxes two devices meet in. Reading it never writes a row.
import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env.ts';

type Bytes = Uint8Array<ArrayBuffer>;
const MINUTE = 60_000, OPEN_FOR = 10 * MINUTE;
const buf = (b: Uint8Array): ArrayBuffer => b.slice().buffer;

export class Door extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS invite(code BLOB PRIMARY KEY, until INTEGER NOT NULL, by BLOB, vault BLOB) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS name(name BLOB PRIMARY KEY, vault BLOB NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS box(name BLOB NOT NULL, slot INTEGER NOT NULL, until INTEGER NOT NULL, body BLOB NOT NULL, PRIMARY KEY(name, slot)) STRICT, WITHOUT ROWID;`);
  }

  async invite(codes: Bytes[], until: number): Promise<void> {
    for (const c of codes) this.sql.exec('INSERT OR IGNORE INTO invite(code, until) VALUES(?, ?)', buf(c), until);
    await this.wake(until);
  }
  /** One invite, one vault. The same caller may ask again for ten minutes, because an answer can get lost on the way back.
   *  After that the row goes, and with it any trace of which code made which vault. */
  async redeem(code: Bytes, by: Bytes, vault: Bytes): Promise<Bytes | null> {
    const now = Date.now();
    const row = this.sql.exec<{ by: ArrayBuffer | null; vault: ArrayBuffer | null }>('SELECT by, vault FROM invite WHERE code = ? AND until > ?', buf(code), now).toArray()[0];
    if (!row) return null;
    if (row.by && row.vault) return new Uint8Array(row.by).every((x, i) => x === by[i]) ? new Uint8Array(row.vault) : null;
    this.sql.exec('UPDATE invite SET by = ?, vault = ?, until = ? WHERE code = ?', buf(by), buf(vault), now + OPEN_FOR, buf(code));
    await this.wake(now + OPEN_FOR);
    return vault;
  }

  find(name: Bytes): Bytes | null {
    const row = this.sql.exec<{ vault: ArrayBuffer }>('SELECT vault FROM name WHERE name = ?', buf(name)).toArray()[0];
    return row ? new Uint8Array(row.vault) : null;
  }
  keepName(name: Bytes, vault: Bytes): boolean {
    const there = this.find(name);
    if (there) return there.every((x, i) => x === vault[i]);
    this.sql.exec('INSERT INTO name VALUES(?, ?)', buf(name), buf(vault));
    return true;
  }
  dropNames(names: Bytes[]): void { for (const n of names) this.sql.exec('DELETE FROM name WHERE name = ?', buf(n)); }

  /** Slot 0 opens the mailbox and starts its ten minutes. The caller has already checked that a signed-in device is asking. */
  async open(name: Bytes, body: Bytes): Promise<boolean> {
    const now = Date.now();
    if (this.live(name, now)) return false;
    this.sql.exec('DELETE FROM box WHERE name = ?', buf(name));
    this.sql.exec('INSERT INTO box VALUES(?, 0, ?, ?)', buf(name), now + OPEN_FOR, buf(body));
    await this.wake(now + OPEN_FOR);
    return true;
  }
  /** The first to write a slot has it. A second newcomer who copied the code finds it taken. */
  put(name: Bytes, slot: number, body: Bytes): 'ok' | 'gone' | 'taken' {
    const until = this.live(name, Date.now());
    if (!until) return 'gone';
    return this.sql.exec('INSERT OR IGNORE INTO box VALUES(?, ?, ?, ?)', buf(name), slot, until, buf(body)).rowsWritten ? 'ok' : 'taken';
  }
  take(name: Bytes, slot: number): Bytes | null {
    if (!this.live(name, Date.now())) return null;
    const row = this.sql.exec<{ body: ArrayBuffer }>('SELECT body FROM box WHERE name = ? AND slot = ?', buf(name), slot).toArray()[0];
    return row ? new Uint8Array(row.body) : null;
  }
  close(name: Bytes): void { this.sql.exec('DELETE FROM box WHERE name = ?', buf(name)); }

  private live(name: Bytes, now: number): number {
    return this.sql.exec<{ until: number }>('SELECT until FROM box WHERE name = ? AND slot = 0 AND until > ?', buf(name), now).toArray()[0]?.until ?? 0;
  }
  private async wake(at: number): Promise<void> {
    const set = await this.ctx.storage.getAlarm();
    if (set === null || set > at) await this.ctx.storage.setAlarm(at);
  }
  async alarm(): Promise<void> {
    const now = Date.now();
    this.sql.exec('DELETE FROM invite WHERE until <= ?', now);
    this.sql.exec('DELETE FROM box WHERE until <= ?', now);
    const next = this.sql.exec<{ at: number | null }>('SELECT min(until) AS at FROM (SELECT until FROM invite UNION ALL SELECT until FROM box)').one().at;
    if (next !== null) await this.ctx.storage.setAlarm(next);
  }
}
