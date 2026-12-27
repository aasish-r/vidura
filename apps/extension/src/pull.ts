// "What pulled you here?" (#191): asked only while a focus runs that the person started, and only of sites that take their time. No browser in here.
// It locks nobody out. Where anything is missing or over, there is no question, and then the site simply opens.
import type { Focusing } from '@vidura/phone';
import { appOfSite } from '@vidura/phone/site-apps';
import { guessOf } from '../../../packages/engine/src/app-words.ts';
import type { Store, Told } from './keep.ts';

export const FIVE = 300_000, WORDS = 300, KEPT = 14 * 86_400_000;
type App = Focusing['apps'][number];
/** One question. tab: where it stands. It is open as long as nobody has gone a way from it. */
interface Pull { id: string; at: number; focus: string; app: string; tab: number; open?: true; why?: string; own?: string; way?: 'back' | 'open' }
export type Pulled = Pick<Pull, 'id' | 'at' | 'focus' | 'app' | 'why' | 'own' | 'way'>;
export interface Question { id: string; about: string; left: string; until?: number; why: Focusing['why']; own: string; back: string; ask: string; open: string; free: string }
export type Answer = { id: string; why?: string; own?: string; way: 'back' | 'open' };
/** Until when nothing is asked of an app, in one focus. */
interface Quiet { focus: string; apps: Record<string, number> }

const text = (x: unknown, most: number): x is string => typeof x === 'string' && x.length <= most, time = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), bare = (id: string) => id.replace(/^app:/, '');
const end = (f: Focusing) => Math.min(f.last, f.until ?? f.last);
/** What a page hands over, or undefined where it is not understood whole. */
export function focusing(x: unknown): Focusing | undefined {
  const f = x as Focusing | null; if (!f || typeof f !== 'object' || !time(f.from) || !time(f.last) || (f.until !== undefined && !time(f.until)) || !Array.isArray(f.apps) || !Array.isArray(f.why)) return undefined;
  if (![f.id, f.about, f.left, f.own, f.back].every((t) => text(t, 300)) || !f.apps.every((a) => a && [a.id, a.name, a.ask, a.open, a.free].every((t) => text(t, 300))) || !f.why.every((w) => w && text(w.key, 300) && text(w.label, 300))) return undefined;
  const { id, from, until, last, about, left, own, back, running, locked, done } = f; return { id, from, ...(until === undefined ? {} : { until }), last, about, left, own, back, running, locked, done, apps: f.apps.slice(0, 2000), why: f.why.slice(0, 12) };
}

/** Everything here runs in the one queue of keep.ts, so nothing in it waits for another. */
export function puller(store: Store, clock: () => number) {
  const one = async <T>(name: string): Promise<T | undefined> => (await store.get(name))[name] as T | undefined;
  const runs = async (): Promise<Focusing | undefined> => { const f = await one<Focusing>('focus'), t = clock(); return f && t >= f.from && t < end(f) ? f : undefined; };
  const all = async (): Promise<Pull[]> => (await one<Pull[]>('pulls') ?? []).filter((p) => p.at > clock() - KEPT);
  const appOf = async (f: Focusing, site: string): Promise<App | undefined> => {
    const a = appOfSite(site), there = f.apps.find((x) => bare(x.id) === a.id); if (there) return there;
    // A site that nobody has been to yet is in no record. Then our first guess counts, unless they have said another word for it.
    const word = (await one<Told>('told'))?.words[site] ?? guessOf(a.id, a.kind); return word === 'takes' ? { id: a.id, name: a.name, ask: f.apps[0]?.ask ?? 'What pulled you here?', open: `Open ${a.name} for 5 min`, free: `Open ${a.name}` } : undefined;
  };
  /** Is it to be asked about this site now? */
  const wants = async (site: string | undefined): Promise<{ f: Focusing; app: App } | undefined> => {
    const f = site ? await runs() : undefined, app = f && await appOf(f, site!); if (!f || !app) return undefined;
    const q = await one<Quiet>('quiet'); return q && q.focus === f.id && (q.apps[bare(app.id)] ?? 0) > clock() ? undefined : { f, app };
  };
  return {
    runs, wants,
    /** The focus as it is now, or null. What was answered in it holds on when only its end has moved. */
    async set(x: unknown): Promise<boolean> { if (x === null) { await store.drop(['focus', 'quiet']); return true; } const f = focusing(x); if (!f) return false; await store.put({ focus: f }); if ((await one<Quiet>('quiet'))?.focus !== f.id) await store.drop(['quiet']); return true; },
    /** The page is there and asks what to say. The same page loaded again is the same question. */
    async question(site: string | undefined, tab: number): Promise<Question | undefined> {
      const w = await wants(site); if (!w) return undefined; const { f, app } = w, list = await all(), had = list.find((p) => p.open && p.tab === tab && p.app === bare(app.id) && p.focus === f.id), p: Pull = had ?? { id: `${f.id}:${clock()}`, at: clock(), focus: f.id, app: bare(app.id), tab, open: true };
      if (!had) await store.put({ pulls: [...list.map((x) => { if (x.tab !== tab) return x; const { open: _, ...rest } = x; return rest; }), p] });
      return { id: p.id, about: f.about, left: f.left, ...(f.until === undefined ? {} : { until: f.until }), why: f.why, own: f.own, back: f.back, ask: app.ask, open: app.open, free: app.free };
    },
    /** Which way they went. An answer is needed for neither. */
    async answered(a: Answer): Promise<void> {
      const list = await all(), p = list.find((x) => x.id === a.id), f = await one<Focusing>('focus'); if (!p) return; const own = a.own?.trim().slice(0, WORDS), { open: _, ...rest } = p, needs = !!f?.why.some((w) => w.key === a.why && w.needs);
      await store.put({ pulls: list.map((x) => (x === p ? { ...rest, ...(a.why ? { why: a.why } : {}), ...(own ? { own } : {}), way: a.way } : x)) });
      if (f && f.id === p.focus && a.way === 'open') { const q = await one<Quiet>('quiet'); await store.put({ quiet: { focus: f.id, apps: { ...(q && q.focus === f.id ? q.apps : {}), [p.app]: needs ? f.last : clock() + FIVE } } satisfies Quiet }); }
    },
    /** Those that nobody stands before any more. `tabs`: where a question is to be seen now. */
    async settled(tabs: number[]): Promise<Pulled[]> { return (await all()).filter((p) => !p.open || !tabs.includes(p.tab)).map(({ id, at, focus, app, why, own, way }) => ({ id, at, focus, app: `app:${app}`, ...(why ? { why } : {}), ...(own ? { own } : {}), ...(way ? { way } : {}) })); },
    async took(ids: string[]): Promise<void> { const left = (await all()).filter((p) => !ids.includes(p.id)); if (left.length) await store.put({ pulls: left }); else await store.drop(['pulls']); },
  };
}
