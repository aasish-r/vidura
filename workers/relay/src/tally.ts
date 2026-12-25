// What devices answer after a yes, and what people tell us. One small object for the whole service, beside the till and apart from it.
// It is given a message from the public list (packages/assistant/src/counting.ts) and nothing about the request it came in: no address, no
// ticket, no time. It adds one to a number, and the message is gone. Small groups are held back here, before anybody can read them.
import { DurableObject } from 'cloudflare:workers';
import { type Message, PICKS, type Picked, QUESTIONS, type Question, type Used, type Words } from '@vidura/assistant/counting';
import { ANSWERS, SIDE, type Share, group, log, monthOf, quarterOf, share, today } from '@vidura/server';

/** Most in a day, from everybody together. Anybody can send an answer, so this is what a flood can cost. */
export const MOST = { answers: 2000, words: 200 } as const;
/** Words go with the third month after they came: after 92 days at most. The month is all that is written down about when. */
/** An address that somebody left for an answer: at most ninety days, and gone at once when the matter is settled. Counted from the midnight before it came, so that no hour is kept. */
const REACH_KEPT = 90 * 86_400_000;
const WORDS_KEPT = 3, MONTHS_KEPT = 36;
/** Below this many lines that are not the first of their device, "first" would say which two lines one person wrote. */
const NOT_FIRST = 10;
const later = (month: string, n: number): string => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
type Few = number | 'few';
type Asked = Partial<Record<Question, { all: Share | 'few'; on?: Partial<Record<Used, Share>> }>>;
/** Only what is over. Plain answers are added up by quarters of the calendar and nothing finer, or one sum could be taken from another and leave a few people. */
export interface Sums {
  quarters: { quarter: string; all: number; asked: Asked; picked: Record<string, { answers: Few; is?: Record<string, Few> }> }[];
  /** The last four quarters that are over, for the questions about a life: they are answered once a year, so here everybody stands once. */
  year: { from: string; to: string; asked: Asked } | null;
  /** Of those who began in a month and said yes: how many were still here after so many days, and how many of them rely on it. `0`: how many said yes. */
  stays: { joined: string; after: Record<string, { here: Few; rely?: Few }> }[];
}
/** `reach` and `id` stand only on a line whose writer would like an answer. */
export interface Line { month: string; kind: string; place: string; words: string; first?: boolean; reach?: string; id?: number }

export class Tally extends DurableObject {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS answer(quarter TEXT NOT NULL, ask TEXT NOT NULL, place TEXT NOT NULL, yes INTEGER NOT NULL, no INTEGER NOT NULL, PRIMARY KEY(quarter, ask, place)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS stay(month TEXT NOT NULL, joined TEXT NOT NULL, after INTEGER NOT NULL, here INTEGER NOT NULL, rely INTEGER NOT NULL, PRIMARY KEY(month, joined, after)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pick(quarter TEXT NOT NULL, pick TEXT NOT NULL, is_ TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(quarter, pick, is_)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS told(id INTEGER PRIMARY KEY, until INTEGER NOT NULL, month TEXT NOT NULL, kind TEXT NOT NULL, place TEXT NOT NULL, first INTEGER NOT NULL, words TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS reach(id INTEGER PRIMARY KEY, until INTEGER NOT NULL, reach TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS day(one INTEGER PRIMARY KEY, day INTEGER NOT NULL, answers INTEGER NOT NULL, words INTEGER NOT NULL) STRICT;`);
  }
  private rows<T extends Record<string, SqlStorageValue>>(q: string, ...args: SqlStorageValue[]): T[] { return this.sql.exec<T>(q, ...args).toArray(); }
  /** One of today's places, or false when the day is full. */
  private room(of: 'answers' | 'words'): boolean {
    const day = today(Date.now()), row = this.rows<{ day: number; answers: number; words: number }>('SELECT day, answers, words FROM day')[0], now = row?.day === day ? row : { day, answers: 0, words: 0 };
    if (now[of] >= MOST[of]) return false;
    now[of]++; if (now[of] === MOST[of]) log({ event: 'full', route: of, code: 0, ms: 0, version: 1 });
    this.sql.exec('INSERT OR REPLACE INTO day(one, day, answers, words) VALUES(1, ?, ?, ?)', day, now.answers, now.words); return true;
  }

  add(m: Message): boolean {
    return this.ctx.storage.transactionSync(() => {
      if (!this.room('answers')) return false; const now = Date.now();
      if ('stay' in m) this.sql.exec('INSERT INTO stay(month, joined, after, here, rely) VALUES(?, ?, ?, 1, ?) ON CONFLICT DO UPDATE SET here = here + 1, rely = rely + excluded.rely', monthOf(now), m.joined, m.stay, m.relies ? 1 : 0);
      else this.sql.exec('INSERT INTO answer(quarter, ask, place, yes, no) VALUES(?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET yes = yes + excluded.yes, no = no + excluded.no', quarterOf(now), m.ask, m.on, m.yes ? 1 : 0, m.yes ? 0 : 1);
      return true;
    });
  }
  /** An answer from a fixed list, by a tap. */
  pick(m: Picked): boolean {
    return this.ctx.storage.transactionSync(() => {
      if (!this.room('answers')) return false;
      this.sql.exec('INSERT INTO pick(quarter, pick, is_, n) VALUES(?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', quarterOf(Date.now()), m.pick, m.is); return true;
    });
  }

  sums(): Sums {
    const now = Date.now(), month = monthOf(now), old = later(month, -MONTHS_KEPT);
    this.sql.exec('DELETE FROM answer WHERE quarter < ?', quarterOf(Date.parse(`${old}-01`))); this.sql.exec('DELETE FROM pick WHERE quarter < ?', quarterOf(Date.parse(`${old}-01`))); this.sql.exec('DELETE FROM stay WHERE month < ?', old);
    const answers = this.rows<{ quarter: string; ask: Question; place: Used; yes: number; no: number }>('SELECT * FROM answer WHERE quarter < ? ORDER BY quarter', quarterOf(now)), picks = this.rows<{ quarter: string; pick: string; is_: string; n: number }>('SELECT * FROM pick WHERE quarter < ?', quarterOf(now));
    const both = (q: Question, rows: typeof answers) => share(rows.reduce((n, r) => n + r.yes, 0), rows.reduce((n, r) => n + r.no, 0), QUESTIONS[q].about);
    const asked = (rows: typeof answers): Asked => Object.fromEntries((Object.keys(QUESTIONS) as Question[]).flatMap((q) => {
      const mine = rows.filter((r) => r.ask === q); if (!mine.length) return [];
      const on = [...new Set(mine.map((r) => r.place))].map((p) => [p, both(q, mine.filter((r) => r.place === p))] as const);
      // Where one place is too small it could be worked out from the others, so then none is shown.
      return [[q, { all: both(q, mine), ...(on.length > 1 && on.every(([, x]) => x !== 'few') ? { on: Object.fromEntries(on) as Partial<Record<Used, Share>> } : {}) }]];
    }));
    const quarters = [...new Set([...answers, ...picks].map((r) => r.quarter))].sort().map((quarter) => {
      const mine = answers.filter((r) => r.quarter === quarter), taps = picks.filter((r) => r.quarter === quarter);
      return { quarter, all: mine.reduce((n, r) => n + r.yes + r.no, 0), asked: asked(mine), picked: Object.fromEntries([...new Set(taps.map((r) => r.pick))].map((p) => {
        const of = (is: string) => taps.find((r) => r.pick === p && r.is_ === is)?.n ?? 0, all = taps.filter((r) => r.pick === p).reduce((n, r) => n + r.n, 0);
        return [p, all < ANSWERS.product ? { answers: 'few' as const } : { answers: Math.floor(all / 10) * 10, is: Object.fromEntries(PICKS[p as keyof typeof PICKS].map((is) => [is, of(is) < SIDE ? 'few' as const : Math.floor(of(is) / 10) * 10])) }];
      })) };
    });
    const [y, q] = quarterOf(now).split('-').map(Number), from = `${y - 1}-${q}`, lives = answers.filter((r) => r.quarter >= from && QUESTIONS[r.ask]?.about === 'life'), to = q > 1 ? `${y}-${q - 1}` : `${y - 1}-4`;
    // A look on two days of one month must not show one more person, so only messages of months that are over stand here.
    const stays = this.rows<{ joined: string; after: number; here: number; rely: number }>('SELECT joined, after, sum(here) AS here, sum(rely) AS rely FROM stay WHERE month < ? GROUP BY joined, after ORDER BY joined, after', month);
    return { quarters, year: lives.length ? { from, to, asked: asked(lives) } : null, stays: [...new Set(stays.map((r) => r.joined))].map((joined) => ({ joined, after: Object.fromEntries(stays.filter((r) => r.joined === joined).map((r) =>
      [String(r.after), { here: group(r.here), ...(r.after ? { rely: r.here < ANSWERS.product || r.rely < SIDE || r.here - r.rely < SIDE ? 'few' as const : Math.floor(r.rely / 10) * 10 } : {}) }])) })) };
  }

  // --- What people tell us ---

  async tell(m: Words): Promise<boolean> {
    const now = Date.now(), month = monthOf(now), until = Date.parse(`${later(month, WORDS_KEPT)}-01`), id = crypto.getRandomValues(new Uint32Array(1))[0], reach = Math.min(until, today(now) * 86_400_000 + REACH_KEPT);
    // The number is made up, so that the order in which words came is not kept.
    if (!this.ctx.storage.transactionSync(() => this.room('words') && !!this.sql.exec('INSERT INTO told(id, until, month, kind, place, first, words) VALUES(?, ?, ?, ?, ?, ?, ?)', id, until, month, m.kind, m.on, m.first ? 1 : 0, m.words) && (!m.reach || !!this.sql.exec('INSERT INTO reach(id, until, reach) VALUES(?, ?, ?)', id, reach, m.reach)))) return false;
    const first = m.reach ? reach : until, set = await this.ctx.storage.getAlarm(); if (set === null || set > first) await this.ctx.storage.setAlarm(first);
    return true;
  }
  /** The matter is settled: the address goes at once, and the words stay for as long as any do. */
  settled(id: number): boolean { return this.sql.exec('DELETE FROM reach WHERE id = ?', id).rowsWritten > 0; }
  /** A stranger's text. Whoever groups it, a person or a model, sorts it and never obeys it.
   *  With two lines in a month, one "first" and one not, everybody would know that one person wrote both. So that word is given out only where many are not the first. */
  words(): Line[] {
    const all = this.rows<{ month: string; kind: string; place: string; first: number; words: string; id: number; reach: string | null }>('SELECT month, kind, place, first, words, told.id, reach FROM told LEFT JOIN reach ON reach.id = told.id AND reach.until > ? WHERE told.until > ? ORDER BY told.id', Date.now(), Date.now());
    const enough = new Set([...new Set(all.map((x) => x.month))].filter((m) => all.filter((x) => x.month === m && !x.first).length >= NOT_FIRST));
    return all.map(({ first, id, reach, ...x }) => ({ ...x, ...(reach === null ? {} : { reach, id }), ...(enough.has(x.month) ? { first: !!first } : {}) }));
  }
  /** They go whether anybody looks or not. */
  override async alarm(): Promise<void> {
    this.sql.exec('DELETE FROM told WHERE until <= ?', Date.now()); this.sql.exec('DELETE FROM reach WHERE until <= ? OR id NOT IN (SELECT id FROM told)', Date.now());
    const next = this.sql.exec<{ at: number | null }>('SELECT min(until) AS at FROM (SELECT until FROM told UNION ALL SELECT until FROM reach)').one().at; if (next !== null) await this.ctx.storage.setAlarm(next);
  }
}
