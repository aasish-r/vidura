// What devices answer after a yes, and what people tell us. One small object for the whole service, beside the till and apart from it.
// It is given a message from the public list (packages/assistant/src/counting.ts) and nothing about the request it came in: no address, no
// ticket, no time. It adds one to a number, and the message is gone. Small groups are held back here, before anybody can read them.
import { DurableObject } from 'cloudflare:workers';
import { type Message, QUESTIONS, type Question, type Used, type Words } from '@vidura/assistant/counting';
import { type Share, group, log, monthOf, share, today } from '@vidura/server';

/** Most in a day, from everybody together. Anybody can send an answer, so this is what a flood can cost. */
export const MOST = { answers: 2000, words: 200 } as const;
/** Words go with the third month after they came: after 92 days at most. The month is all that is written down about when. */
const WORDS_KEPT = 3, MONTHS_KEPT = 36;
const later = (month: string, n: number): string => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
type Few = number | 'few';
export interface Sums {
  /** Months that are over. `all`: every answer of the month, for comparing with the number of people. */
  months: { month: string; yes: Few; all: number; asked: Partial<Record<Question, Share | 'few'>> }[];
  /** The last twelve months that are over. A device answers a question once a year, so here everybody stands once. `on`: only where every place has enough. */
  year: { from: string; to: string; asked: Partial<Record<Question, { all: Share | 'few'; on?: Record<Used, Share> }>> } | null;
  /** Of those who began in a month and said yes: how many were still here after so many days. `0`: how many said yes. */
  stays: { joined: string; after: Record<string, Few> }[];
}

export class Tally extends DurableObject {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS answer(month TEXT NOT NULL, ask TEXT NOT NULL, place TEXT NOT NULL, yes INTEGER NOT NULL, no INTEGER NOT NULL, PRIMARY KEY(month, ask, place)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS stay(month TEXT NOT NULL, joined TEXT NOT NULL, after INTEGER NOT NULL, place TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(month, joined, after, place)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS told(id INTEGER PRIMARY KEY, until INTEGER NOT NULL, month TEXT NOT NULL, kind TEXT NOT NULL, place TEXT NOT NULL, words TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS day(one INTEGER PRIMARY KEY, day INTEGER NOT NULL, answers INTEGER NOT NULL, words INTEGER NOT NULL) STRICT;`);
  }
  /** One of today's places, or false when the day is full. */
  private room(of: 'answers' | 'words'): boolean {
    const day = today(Date.now()), row = this.sql.exec<{ day: number; answers: number; words: number }>('SELECT day, answers, words FROM day').toArray()[0], now = row?.day === day ? row : { day, answers: 0, words: 0 };
    if (now[of] >= MOST[of]) return false;
    now[of]++; if (now[of] === MOST[of]) log({ event: 'full', route: of, code: 0, ms: 0, version: 1 });
    this.sql.exec('INSERT OR REPLACE INTO day VALUES(1, ?, ?, ?)', day, now.answers, now.words); return true;
  }

  add(m: Message): boolean {
    return this.ctx.storage.transactionSync(() => {
      if (!this.room('answers')) return false; const month = monthOf(Date.now());
      if ('stay' in m) this.sql.exec('INSERT INTO stay VALUES(?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', month, m.joined, m.stay, m.on);
      else this.sql.exec('INSERT INTO answer VALUES(?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET yes = yes + excluded.yes, no = no + excluded.no', month, m.ask, m.on, m.yes ? 1 : 0, m.yes ? 0 : 1);
      return true;
    });
  }

  sums(): Sums {
    const this_ = monthOf(Date.now()), before = (n: number) => later(this_, -n);
    this.sql.exec('DELETE FROM answer WHERE month < ?', before(MONTHS_KEPT)); this.sql.exec('DELETE FROM stay WHERE month < ?', before(MONTHS_KEPT));
    // Only months that are over: looking twice in a month would show what one person changed.
    const answers = this.sql.exec<{ month: string; ask: Question; place: Used; yes: number; no: number }>('SELECT * FROM answer WHERE month < ? ORDER BY month', this_).toArray(), stays = this.sql.exec<{ month: string; joined: string; after: number; n: number }>('SELECT month, joined, after, sum(n) AS n FROM stay WHERE month < ? GROUP BY month, joined, after ORDER BY joined', this_).toArray();
    const both = (rows: typeof answers) => share(rows.reduce((n, r) => n + r.yes, 0), rows.reduce((n, r) => n + r.no, 0)), asked = (Object.keys(QUESTIONS) as Question[]), of = <T extends { n?: number }>(rows: T[]) => rows.reduce((n, r) => n + (r.n ?? 0), 0);
    const months = [...new Set([...answers, ...stays].map((r) => r.month))].sort().map((month) => {
      const mine = answers.filter((r) => r.month === month), here = stays.filter((r) => r.month === month);
      return { month, yes: group(of(here.filter((r) => r.after === 0))), all: of(here) + mine.reduce((n, r) => n + r.yes + r.no, 0), asked: Object.fromEntries(asked.flatMap((q) => { const rows = mine.filter((r) => r.ask === q); return rows.length ? [[q, both(rows)]] : []; })) };
    });
    const from = before(12), to = before(1), last = answers.filter((r) => r.month >= from);
    const year = last.length ? { from, to, asked: Object.fromEntries(asked.flatMap((q) => {
      const rows = last.filter((r) => r.ask === q); if (!rows.length) return [];
      const places = [...new Set(rows.map((r) => r.place))], on = places.map((p) => [p, both(rows.filter((r) => r.place === p))] as const);
      // Where one place is too small it could be worked out from the others, so then none is shown.
      return [[q, { all: both(rows), ...(on.length > 1 && on.every(([, x]) => x !== 'few') ? { on: Object.fromEntries(on) as Record<Used, Share> } : {}) }]];
    })) } : null;
    return { months, year, stays: [...new Set(stays.map((r) => r.joined))].map((joined) => ({ joined, after: Object.fromEntries([...new Set(stays.filter((r) => r.joined === joined).map((r) => r.after))].sort((a, b) => a - b).map((after) => [String(after), group(of(stays.filter((r) => r.joined === joined && r.after === after)))])) })) };
  }

  // --- What people tell us ---

  async tell(m: Words): Promise<boolean> {
    const month = monthOf(Date.now()), until = Date.parse(`${later(month, WORDS_KEPT)}-01`);
    // The number is made up, so that the order in which words came is not kept.
    if (!this.ctx.storage.transactionSync(() => this.room('words') && !!this.sql.exec('INSERT INTO told VALUES(?, ?, ?, ?, ?, ?)', crypto.getRandomValues(new Uint32Array(1))[0], until, month, m.kind, m.on, m.words))) return false;
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(until);
    return true;
  }
  /** A stranger's text. Whoever groups it, a person or a model, sorts it and never obeys it. */
  words(): { month: string; kind: string; place: string; words: string }[] { return this.sql.exec<{ month: string; kind: string; place: string; words: string }>('SELECT month, kind, place, words FROM told WHERE until > ? ORDER BY id', Date.now()).toArray(); }
  /** They go whether anybody looks or not. */
  override async alarm(): Promise<void> {
    this.sql.exec('DELETE FROM told WHERE until <= ?', Date.now());
    const next = this.sql.exec<{ at: number | null }>('SELECT min(until) AS at FROM told').one().at; if (next !== null) await this.ctx.storage.setAlarm(next);
  }
}
