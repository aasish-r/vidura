// One small object for the whole service. It remembers which tickets were used today and what the day has cost. A ticket
// names nobody, so neither does this. The tickets and the sum go at midnight UTC. What stays is about three jobs and not about a person: when anybody last asked for
// each, when its instructions were last kept warm, and how often running they had gone.
import { DurableObject } from 'cloudflare:workers';
import { due } from '@vidura/assistant/relay';
import { log, today } from '@vidura/server';

/** Here and not in index.ts: the runtime starts no Worker whose first file exports anything but handlers and classes. */
export const COLD = 'the instructions were cold three times running';

export class Till extends DurableObject {
  sql = this.ctx.storage.sql;
  private day = 0;
  private total = 0;
  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.sql.exec('CREATE TABLE IF NOT EXISTS spent(id INTEGER PRIMARY KEY, units INTEGER NOT NULL) STRICT');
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
    });
    if (this.sql.exec('SELECT 1 FROM spent WHERE id = ?', ticket).toArray().length) return 'spent';
    if (this.total + worst > cap) return 'resting';        // the ticket is not used up
    this.sql.exec('INSERT INTO spent(id, units) VALUES(?, ?)', ticket, worst);
    if (this.total < cap / 2 && this.total + worst >= cap / 2) log({ event: 'half', route: 'day', code: 0, ms: 0, version: 1 });
    this.total += worst;
    return 'ok';
  }
  /** The real price, once it is known. `job`: its instructions were just read, so they stay warm by themselves for a while. */
  settle(ticket: number, units: number, job?: string): void {
    if (job) this.note('asked', job);
    const row = this.sql.exec<{ units: number }>('SELECT units FROM spent WHERE id = ?', ticket).toArray()[0];
    if (!row || row.units === units) return;               // no row: midnight passed while the model was writing
    this.sql.exec('UPDATE spent SET units = ? WHERE id = ?', units, ticket);
    this.total += units - row.units;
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
