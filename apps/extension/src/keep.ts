// What lies on this computer until Vidura has fetched it, and what a page may ask. Nothing is counted before somebody taps Connect in Vidura, and it belongs to the records they had open then.
import type { Pulled } from './pull.ts';
import { focusing, puller } from './pull.ts';
import { AWAY, type Look, type Open, put, step, type Stretch } from './count.ts';

export interface Store { get(...names: string[]): Promise<Record<string, unknown>>; all(): Promise<Record<string, unknown>>; put(o: object): Promise<void>; drop(names: string[]): Promise<void> }
export const DAYS = 14, DAY = 86_400_000, HOUR = 3_600_000;
export type Word = 'takes' | 'useful' | 'none';
/** The first yes: whose it is, and a name for this computer that says nothing about it. off: they turned it off in Vidura. */
interface Whose { who: string; computer: string; off?: true }
/** What the small window needs of the records: the person's words for sites that were counted here, and the hours of work of today. */
export interface Told { words: Record<string, Word>; work: [from: number, to: number][] }
export type Asks = { v: 1; who: string } & ({ ask: 'there' } | { ask: 'begin' } | { ask: 'stop' } | { ask: 'days'; until: number } | { ask: 'forget'; until: number } | ({ ask: 'tell' } & Told) | { ask: 'focus'; focus: unknown } | { ask: 'pulls' } | { ask: 'took'; ids: string[] });
export type Says = { v: 1; is: 'ask' | 'on'; computer?: string; all?: Stretch[]; /** Before this nobody counted, so nothing is known. */ since?: number; /** Every site that lies here, also those of today. */ sites?: string[]; /** What pulled them, during a focus. */ pulls?: Pulled[] };
export interface Seen { on: boolean; all: Stretch[]; told: Told; paused?: number }

const slot = (t: number): string => `d:${new Date(t).toISOString().slice(0, 10)}`, isDay = (k: string) => k.startsWith('d:'), starts = (k: string) => Date.parse(`${k.slice(2)}T00:00:00Z`);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), dict = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Only what is understood whole. Everything else is no question. */
function asks(q: unknown): Asks | undefined {
  if (!dict(q) || q.v !== 1 || typeof q.who !== 'string' || !/^[\w-]{16,64}$/.test(q.who)) return undefined; const who = q.who;
  if (q.ask === 'there' || q.ask === 'begin' || q.ask === 'stop' || q.ask === 'pulls') return { v: 1, who, ask: q.ask };
  if ((q.ask === 'days' || q.ask === 'forget') && num(q.until)) return { v: 1, who, ask: q.ask, until: q.until };
  if (q.ask === 'focus' && (q.focus === null || focusing(q.focus))) return { v: 1, who, ask: 'focus', focus: q.focus };
  if (q.ask === 'took' && Array.isArray(q.ids) && q.ids.every((x) => typeof x === 'string')) return { v: 1, who, ask: 'took', ids: q.ids as string[] };
  if (q.ask !== 'tell' || !dict(q.words) || !Array.isArray(q.work)) return undefined;
  const words = Object.fromEntries(Object.entries(q.words).filter(([s, w]) => s.length <= 80 && ['takes', 'useful', 'none'].includes(w as string)).slice(0, 5000)) as Told['words'];
  return { v: 1, who, ask: 'tell', words, work: q.work.filter((x): x is [number, number] => Array.isArray(x) && x.length === 2 && x.every(num)).slice(0, 20) };
}

export function keeper(store: Store, look: (away: number) => Promise<Look>, clock: () => number, id: () => string, asking: () => Promise<number[]> = async () => []) {
  let line: Promise<unknown> = Promise.resolve();
  /** One after the other: two things that happen in one moment would else write over each other. */
  const inLine = <T>(work: () => Promise<T>): Promise<T> => { const mine = line.then(work); line = mine.catch(() => {}); return mine; };
  const one = async <T>(name: string): Promise<T | undefined> => (await store.get(name))[name] as T | undefined;
  const pull = puller(store, clock);
  const none: Look = { there: false, sound: false, shut: true };
  /** Looks, and writes down at once what changed: this script may be gone a moment later. */
  const now = async (cut = false, beat = false): Promise<void> => {
    const whose = await one<Whose>('whose'), open = await one<Open>('open'), paused = await one<number>('paused') ?? 0, t = clock(); if (!whose) return;
    const seen = whose.off || t < paused ? none : await look(AWAY), next = step(open, cut ? none : seen, t, beat), at = next.done && slot(next.done[1]);
    if (at) await store.put({ [at]: put(await one<Stretch[]>(at) ?? [], next.done!) });
    const on = cut ? step(undefined, seen, t).open : next.open; if (on) await store.put({ open: on }); else if (open) await store.drop(['open']);
    await store.drop(Object.keys(await store.all()).filter((k) => isDay(k) && starts(k) <= t - DAYS * DAY));
  };
  const lies = async (): Promise<[string, Stretch[]][]> => Object.entries(await store.all()).filter(([k]) => isDay(k)).sort(([a], [b]) => (a < b ? -1 : 1)) as [string, Stretch[]][];
  /** Everything goes but whose it was. */
  const clear = async (whose: Whose): Promise<void> => { await store.drop(Object.keys(await store.all()).filter((k) => k !== 'whose')); await store.put({ whose, since: clock() }); };
  return {
    /** For the page before a site, in the same queue. */
    pull: <T>(work: (p: typeof pull) => Promise<T>): Promise<T> => inLine(() => work(pull)),
    now: (beat = false): Promise<void> => inLine(() => now(false, beat)),
    /** To a page. Undefined to whoever asks something else. */
    answer: (q: unknown): Promise<Says | undefined> => inLine(async () => {
      const a = asks(q); if (!a) return undefined; const whose = await one<Whose>('whose'), theirs = whose?.who === a.who;
      if (a.ask === 'begin') {
        // Other records are open now, and somebody tapped. What waits for the ones before is not theirs to have, so it goes.
        if (!theirs) await clear({ who: a.who, computer: id() }); else if (whose.off) await clear({ who: whose.who, computer: whose.computer });
        await now(); return { v: 1, is: 'on' };
      }
      if (!whose || !theirs || whose.off) return { v: 1, is: 'ask' };
      if (a.ask === 'stop') { await clear({ ...whose, off: true }); return { v: 1, is: 'ask' }; }
      if (a.ask === 'there') return { v: 1, is: 'on' };
      if (a.ask === 'tell') { await store.put({ told: { words: a.words, work: a.work } }); return { v: 1, is: 'on' }; }
      if (a.ask === 'focus') { await pull.set(a.focus); return { v: 1, is: 'on' }; }
      if (a.ask === 'pulls') return { v: 1, is: 'on', pulls: await pull.settled(await asking()) };
      if (a.ask === 'took') { await pull.took(a.ids); return { v: 1, is: 'on' }; }
      const until = Math.min(a.until, clock()); await now(((await one<Open>('open'))?.from ?? until) < until);      // one that has gone on since before then is cut here
      const all = await lies(), since = Math.max(await one<number>('since') ?? 0, clock() - DAYS * DAY);
      if (a.ask === 'days') { const flat = all.flatMap(([, x]) => x), open = await one<Open>('open'); return { v: 1, is: 'on', computer: whose.computer, since, all: flat.filter((x) => x[1] < until), sites: [...new Set([...flat.map((x) => x[0]), ...(open ? [open.site] : [])])] }; }
      for (const [k, x] of all) { const left = x.filter((s) => s[2] > until).map((s): Stretch => [s[0], Math.max(s[1], until), s[2]]); if (left.length) await store.put({ [k]: left }); else await store.drop([k]); }
      await store.put({ since: Math.max(until, since) }); return { v: 1, is: 'on' };
    }),
    /** For the small window. */
    seen: (): Promise<Seen> => inLine(async () => {
      await now(); const whose = await one<Whose>('whose'), open = await one<Open>('open'), paused = await one<number>('paused') ?? 0, all = (await lies()).flatMap(([, x]) => x);
      return { on: !!whose && !whose.off, all: open ? [...all, [open.site, open.from, open.seen]] : all, told: await one<Told>('told') ?? { words: {}, work: [] }, ...(paused > clock() ? { paused } : {}) };
    }),
    /** For an hour nothing is counted, or it goes on again. The hour is a gap and no zero. */
    pause: (yes: boolean): Promise<void> => inLine(async () => { if (yes) await store.put({ paused: clock() + HOUR }); else await store.drop(['paused']); await now(); }),
  };
}
