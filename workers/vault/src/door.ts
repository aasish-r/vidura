// One small object for the whole service. It holds the three things that exist before anyone is signed in: invites, the
// locked notes that lead a paper key to its vault, and the mailboxes two devices meet in. Asking it for something it does
// not have never writes a row. Beside them stand three sums of people (docs/measuring/how.md): the door is told that somebody moved, and not who.
import { DurableObject } from 'cloudflare:workers';
import { SHELF, TIMES } from '@vidura/sync/protocol';
import { dayNoteFits } from '@vidura/sync/server';
import { group, monthOf, stepsFrom, today } from '@vidura/server';
import type { Env } from './env.ts';
import { giveBack, take, type Taken } from './share.ts';

const DAY = 86_400_000;
const buf = (b: Uint8Array): ArrayBuffer => b.slice().buffer as ArrayBuffer;
const same = (a: ArrayBuffer, b: Uint8Array): boolean => { const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };

/** The word for invites of our own checks. Whoever comes with one is no person, and is counted nowhere. */
export const CHECK = 'check';
/** The word under which those are counted who came without an invite. */
export const LINK = 'link';
/** The word for an invite that makes a shelf, which several people share (docs/decisions/212). A shelf is no person either. */
export const NOBODY = new Set([CHECK, SHELF]);

export class Door extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS invite(code BLOB PRIMARY KEY, until INTEGER NOT NULL, ring BLOB) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS note(name BLOB PRIMARY KEY, note BLOB NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS box(name BLOB NOT NULL, slot TEXT NOT NULL, until INTEGER NOT NULL, body BLOB, PRIMARY KEY(name, slot)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS way(code BLOB PRIMARY KEY, how TEXT NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS opens(code BLOB PRIMARY KEY, what TEXT NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS newcomers(day INTEGER NOT NULL, place BLOB NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, place)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS people(month TEXT NOT NULL, step INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(month, step)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS moved(month TEXT NOT NULL, what TEXT NOT NULL, how TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(month, what, how)) STRICT, WITHOUT ROWID;`);
  }

  /** `how`: a word of the owner's for a whole batch, such as `friends`. It says which way people come, and goes with the invite. */
  async invite(codes: Uint8Array[], until: number, how = '', opens: string[] = []): Promise<void> {
    for (const c of codes) { this.sql.exec('INSERT OR IGNORE INTO invite(code, until, ring) VALUES(?, ?, NULL)', buf(c), until); if (how) this.sql.exec('INSERT OR IGNORE INTO way(code, how) VALUES(?, ?)', buf(c), how); if (opens.length) this.sql.exec('INSERT OR IGNORE INTO opens(code, what) VALUES(?, ?)', buf(c), opens.join(' ')); }
    if (!NOBODY.has(how)) this.count('invited', how, codes.length);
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

  /**
   * One more who begins without an invite. `places`: what is counted, and how many each may have in a day: all together (no name), the address, and the network it lies in. A name is a keyed hash of that and of the day, so nobody can read the
   * address from it or tell that two days had the same one. It goes at midnight UTC, with the day it is for. Asked and counted in one step without a pause, so many at once cannot all be the last one.
   */
  async newcomer(places: { name: Uint8Array; most: number }[]): Promise<boolean> {
    const day = today(Date.now()), had = (name: Uint8Array) => this.sql.exec<{ n: number }>('SELECT n FROM newcomers WHERE place = ?', buf(name)).toArray()[0]?.n ?? 0; this.sql.exec('DELETE FROM newcomers WHERE day <> ?', day);
    if (places.some((p) => had(p.name) >= p.most)) return false;
    for (const p of places) this.sql.exec('INSERT INTO newcomers(day, place, n) VALUES(?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', day, buf(p.name));
    await this.wake((day + 1) * DAY); return true;
  }
  /** One came without an invite. */
  cameByLink(): void { this.count('came', LINK); }
  /** What the vaults that are new take of the AI together. Which of them it was is not said here. */
  newTake(worst: number, most: number): boolean { const { kv } = this.ctx.storage, now = take(kv.get<Taken>('taken'), worst, most, Date.now()); if (now) kv.put('taken', now); return !!now; }
  newBack(day: number, units: number): void { const { kv } = this.ctx.storage, now = giveBack(kv.get<Taken>('taken'), day, units); if (now) kv.put('taken', now); }

  /** What this code opens for the vault that it makes. All its words stand in one row, or only the first would be kept. */
  opensOf(code: Uint8Array): string[] { return this.sql.exec<{ what: string }>('SELECT what FROM opens WHERE code = ?', buf(code)).toArray().flatMap((r) => r.what.split(' ')); }
  /** The same code for a vault that exists already. It is spent like any other, once and for one vault; one that opens nothing stays as it was. */
  async openFor(code: Uint8Array, ring: Uint8Array): Promise<string[] | null> { const what = this.opensOf(code); return what.length && !what.includes(SHELF) && await this.redeem(code, ring) ? what : null; }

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

  /** The caller has checked that a signed-in device is asking. The slot '' marks a mailbox as open, and a byte in it says that it waits for a day (docs/decisions/279). */
  async open(name: Uint8Array, day = false): Promise<void> {
    const now = Date.now(), until = now + (day ? TIMES.dayLink : TIMES.mailbox);
    if (this.live(name, now)) return;
    this.sql.exec('DELETE FROM box WHERE name = ?', buf(name));
    this.sql.exec("INSERT INTO box(name, slot, until, body) VALUES(?, '', ?, ?)", buf(name), until, day ? new Uint8Array([1]).buffer : null);
    await this.wake(until);
  }
  /** The first to write a slot has it. Someone who copied the code and comes second finds it taken. */
  put(name: Uint8Array, slot: string, body: Uint8Array): 'ok' | 'unknown' | 'taken' | 'bad' {
    const until = this.live(name, Date.now());
    if (!until) return 'unknown'; if (this.isDay(name) && !dayNoteFits(slot, body.length)) return 'bad';
    if (this.sql.exec('INSERT OR IGNORE INTO box(name, slot, until, body) VALUES(?, ?, ?, ?)', buf(name), slot, until, buf(body)).rowsWritten) return 'ok';
    const there = this.sql.exec<{ body: ArrayBuffer }>('SELECT body FROM box WHERE name = ? AND slot = ?', buf(name), slot).one().body;
    return same(there, body) ? 'ok' : 'taken';       // the same note again: its answer was lost
  }
  /** One that waits for a day goes at once, with its notes. */
  close(name: Uint8Array): void { if (this.isDay(name)) this.sql.exec('DELETE FROM box WHERE name = ?', buf(name)); }
  private isDay(name: Uint8Array): boolean { return this.sql.exec("SELECT 1 FROM box WHERE name = ? AND slot = '' AND body IS NOT NULL", buf(name)).toArray().length > 0; }
  get(name: Uint8Array, slot: string): Uint8Array | 'unknown' | 'wait' {
    if (!this.live(name, Date.now())) return 'unknown';
    const row = this.sql.exec<{ body: ArrayBuffer }>('SELECT body FROM box WHERE name = ? AND slot = ?', buf(name), slot).toArray()[0];
    return row ? new Uint8Array(row.body) : 'wait';
  }

  // --- Sums of people. Nothing here has an id, and nothing says when, beyond the month ---

  private count(what: 'invited' | 'came' | 'left' | 'last', how: string, n = 1): void { this.sql.exec('INSERT INTO moved(month, what, how, n) VALUES(?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n', monthOf(Date.now()), what, how, n); }
  /** Which way did the invite come that this code was? Its vault asks once, when it is made. False: a check of ours, and no person. */
  came(code: Uint8Array): boolean {
    const how = this.sql.exec<{ how: string }>('SELECT how FROM way WHERE code = ?', buf(code)).toArray()[0]?.how ?? '';
    if (NOBODY.has(how)) return false; this.count('came', how); return true;
  }
  left(): void { this.count('left', ''); }
  /** Somebody was given the last of a day's tickets of this kind. If that is ordinary use, the limit is wrong. */
  last(kind: string): void { this.count('last', kind); }
  /** Somebody stands on another step of use than before, or is here for the first time this month. */
  step(month: string, from: number | null, to: number): void {
    this.ctx.storage.transactionSync(() => {
      if (from !== null) this.sql.exec('UPDATE people SET n = n - 1 WHERE month = ? AND step = ? AND n > 0', month, from);
      this.sql.exec('INSERT INTO people(month, step, n) VALUES(?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', month, to);
    });
  }
  /** For the owner's page: months that are over. The number of people is a total and stands as it is; how they are spread is shown in groups of twenty and more. */
  sums(): { months: { month: string; people: number; steps: (number | 'few')[]; invited: Record<string, number>; came: Record<string, number>; left: number; last: Record<string, number>; cameInAll: number; leftInAll: number }[] } {
    const now = monthOf(Date.now()), [y, m] = now.split('-').map(Number), old = new Date(Date.UTC(y, m - 1 - 36, 1)).toISOString().slice(0, 7);
    this.sql.exec('DELETE FROM people WHERE month < ?', old); // Who came and who left is kept, or nobody could say how many there ever were.

    const people = this.sql.exec<{ month: string; step: number; n: number }>('SELECT * FROM people WHERE month < ?', now).toArray(), moved = this.sql.exec<{ month: string; what: string; how: string; n: number }>('SELECT * FROM moved WHERE month < ?', now).toArray();
    return { months: [...new Set([...people, ...moved].map((r) => r.month))].sort().map((month) => {
      const mine = people.filter((r) => r.month === month), of = (what: string) => Object.fromEntries(moved.filter((r) => r.month === month && r.what === what).map((r) => [r.how || 'no word', r.n])), upTo = (what: string) => moved.filter((r) => r.month <= month && r.what === what).reduce((n, r) => n + r.n, 0);
      return { month, people: mine.reduce((n, r) => n + r.n, 0), steps: Array.from({ length: stepsFrom(this.env.USE_STEPS).at.length + 1 }, (_, i) => group(mine.find((r) => r.step === i)?.n ?? 0)), invited: of('invited'), came: of('came'), left: moved.find((r) => r.month === month && r.what === 'left')?.n ?? 0, last: of('last'), cameInAll: upTo('came'), leftInAll: upTo('left') };
    }) };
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
    for (const t of ['way', 'opens']) this.sql.exec(`DELETE FROM ${t} WHERE code NOT IN (SELECT code FROM invite)`);
    this.sql.exec('DELETE FROM box WHERE until <= ?', now);
    this.sql.exec('DELETE FROM newcomers WHERE day < ?', today(now));
    const next = this.sql.exec<{ at: number | null }>(`SELECT min(until) AS at FROM (SELECT until FROM invite UNION ALL SELECT until FROM box UNION ALL SELECT (day + 1) * ${DAY} FROM newcomers)`).one().at;
    if (next !== null) await this.ctx.storage.setAlarm(next);
  }
}
