// One small object for the whole service. It remembers which tickets were used today and what the day has cost. A ticket
// names nobody, so neither does this. The tickets go at midnight UTC. What stays is sums: how many calls of each kind an hour
// had, what they cost and how long they took. A call is added and is then gone. Beside them, about three jobs and not about a person: when anybody last asked for
// each, when its instructions were last kept warm, and how often running they had gone.
import { DurableObject } from 'cloudflare:workers';
import { due } from '@vidura/assistant/relay';
import { TIME_STEPS, log, timeStep, today } from '@vidura/server';

/** How a call ended. `refused` and `garbled` were paid for; `busy` and `broken` were not. `kept`: a call of our own that keeps the instructions warm, and nobody's question. */
export type How = 'kept' | 'ok' | 'refused' | 'garbled' | 'late' | 'busy' | 'broken';
export interface Call { job: string; version: number; model: string; how: How; ms: number; nanos: number; input: number; written: number; cached: number; output: number }
/** `at`: hours since 1970, UTC. `span`: 1 for an hour, 24 for a day. `ms`: how many took how long, by TIME_STEPS. */
export interface Sum { at: number; span: number; job: string; version: number; model: string; how: How; calls: number; nanos: number; input: number; written: number; cached: number; output: number; slowest: number; ms: number[] }

const HOUR = 3_600_000, HOURS_KEPT = 8, DAYS_KEPT = 400;          // days
const T = [...TIME_STEPS, 0].map((_, i) => `t${i}`), ADDED = ['calls', 'nanos', 'input', 'written', 'cached', 'output', ...T];
const KEY = 'at, span, job, version, model, how', ADD = `ON CONFLICT DO UPDATE SET ${ADDED.map((c) => `${c} = ${c} + excluded.${c}`).join(', ')}, slowest = max(slowest, excluded.slowest)`;

/** Here and not in index.ts: the runtime starts no Worker whose first file exports anything but handlers and classes. */
export const COLD = 'the instructions were cold three times running';

export class Till extends DurableObject {
  sql = this.ctx.storage.sql;
  private day = 0;
  private total = 0;
  /** Turned away since the last call that was written. A row for each would let one ticket fill the database. */
  private away = { spent: 0, resting: 0 };
  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spent(id INTEGER PRIMARY KEY, units INTEGER NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS sum(at INTEGER NOT NULL, span INTEGER NOT NULL, job TEXT NOT NULL, version INTEGER NOT NULL, model TEXT NOT NULL, how TEXT NOT NULL,
        ${ADDED.map((c) => `${c} INTEGER NOT NULL`).join(', ')}, slowest INTEGER NOT NULL, PRIMARY KEY(${KEY})) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS away(day INTEGER PRIMARY KEY, spent INTEGER NOT NULL, resting INTEGER NOT NULL) STRICT;`);
    this.day = ctx.storage.kv.get<number>('day') ?? 0;
    this.total = this.sql.exec<{ t: number | null }>('SELECT sum(units) AS t FROM spent').one().t ?? 0;
  }

  /** Takes a ticket, and the most its call can cost, before the call is made. Two calls at once cannot both take the last of the day. */
  take(ticket: number, worst: number, cap: number): 'ok' | 'spent' | 'resting' {
    const day = today(Date.now());
    if (day !== this.day) this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM spent');
      this.ctx.storage.kv.put('day', day);
      this.day = day; this.total = 0;
      this.fold(day);
    });
    if (this.sql.exec('SELECT 1 FROM spent WHERE id = ?', ticket).toArray().length) { this.away.spent++; return 'spent'; }
    if (this.total + worst > cap) { this.away.resting++; return 'resting'; }        // the ticket is not used up
    this.sql.exec('INSERT INTO spent(id, units) VALUES(?, ?)', ticket, worst);
    if (this.total < cap / 2 && this.total + worst >= cap / 2) log({ event: 'half', route: 'day', code: 0, ms: 0, version: 1 });
    this.total += worst;
    return 'ok';
  }
  /** The real price, once it is known, and the call added to its hour. `job`: its instructions were just read, so they stay warm by themselves for a while. */
  settle(ticket: number, units: number, call?: Call, job?: string): void {
    if (job) this.note('asked', job);
    this.ctx.storage.transactionSync(() => {
      if (call) this.add(call);
      const row = this.sql.exec<{ units: number }>('SELECT units FROM spent WHERE id = ?', ticket).toArray()[0];
      if (!row || row.units === units) return;             // no row: midnight passed while the model was writing
      this.sql.exec('UPDATE spent SET units = ? WHERE id = ?', units, ticket);
      this.total += units - row.units;
    });
  }

  private add(c: Call): void {
    const now = Date.now(), step = timeStep(c.ms);
    if (!this.ctx.storage.kv.get('since')) this.ctx.storage.kv.put('since', now);
    this.sql.exec(`INSERT INTO sum(${KEY}, ${ADDED.join(', ')}, slowest) VALUES(${Array(6 + ADDED.length + 1).fill('?').join(', ')}) ${ADD}`,
      Math.floor(now / HOUR), 1, c.job, c.version, c.model, c.how, 1, c.nanos, c.input, c.written, c.cached, c.output, ...T.map((_, i) => (i === step ? 1 : 0)), Math.round(c.ms));
    const { spent, resting } = this.away;
    if (spent || resting) { this.sql.exec('INSERT INTO away(day, spent, resting) VALUES(?, ?, ?) ON CONFLICT DO UPDATE SET spent = spent + excluded.spent, resting = resting + excluded.resting', today(now), spent, resting); this.away = { spent: 0, resting: 0 }; }
  }
  /** Hours older than eight days become days. With a few people an hour is almost a person. */
  private fold(day: number): void {
    const upto = (day - HOURS_KEPT) * 24;
    this.sql.exec(`INSERT INTO sum(${KEY}, ${ADDED.join(', ')}, slowest) SELECT at / 24 * 24, 24, job, version, model, how, ${ADDED.map((c) => `sum(${c})`).join(', ')}, max(slowest) FROM sum WHERE span = 1 AND at < ? GROUP BY at / 24, job, version, model, how ${ADD}`, upto);
    this.sql.exec('DELETE FROM sum WHERE (span = 1 AND at < ?) OR at < ?', upto, (day - DAYS_KEPT) * 24);
    this.sql.exec('DELETE FROM away WHERE day < ?', day - DAYS_KEPT);
  }
  /** For the owner's page. `since`: when counting began. An hour that is not in the list had no call, or nobody was counting: the page tells the two apart by `since`. */
  sums(): { since: number | null; sums: Sum[]; away: { day: number; spent: number; resting: number }[] } {
    const day = today(Date.now()); this.ctx.storage.transactionSync(() => { this.fold(day); });
    const sums = this.sql.exec<Record<string, number>>(`SELECT * FROM sum ORDER BY ${KEY}`).toArray().map((r) => { const out: Record<string, unknown> = {}, ms: number[] = []; for (const [k, v] of Object.entries(r)) if (/^t\d+$/.test(k)) ms.push(v); else out[k] = v; return { ...out, ms } as unknown as Sum; });
    return { since: this.ctx.storage.kv.get<number>('since') ?? null, sums, away: this.sql.exec<{ day: number; spent: number; resting: number }>('SELECT * FROM away ORDER BY day').toArray() };
  }

  /** When a job was last asked, and last kept warm. The hour of the last call of the whole service, and nothing of whose it was. Written down every ten minutes at most: it costs a row. */
  private note(what: 'asked' | 'kept', job: string): void { const k = `${what}:${job}`, now = Date.now(); if (now - (this.ctx.storage.kv.get<number>(k) ?? 0) >= 600_000) this.ctx.storage.kv.put(k, now); }
  /** Which of these jobs want a keeping call now. */
  cooling(names: string[]): string[] { const at = (k: string) => this.ctx.storage.kv.get<number>(k) ?? 0; return names.filter((n) => due(Date.now(), at(`asked:${n}`), at(`kept:${n}`))); }
  /** A keeping call was made. `warm`: did it find them? Not said when it had no answer. Gives back how often running it did not. */
  kept(job: string, warm?: boolean): number {
    this.note('kept', job); const k = `cold:${job}`, was = this.ctx.storage.kv.get<number>(k) ?? 0, n = warm === undefined ? was : warm ? 0 : was + 1;
    if (n !== was) this.ctx.storage.kv.put(k, n); return n;
  }
}
