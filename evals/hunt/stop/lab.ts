import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '../../../packages/core/src/index.ts';
import { createEngine } from '../../../packages/engine/src/host.ts';
import { medicine } from '../../../packages/engine/test/medicines.ts';
const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`);
export const A = (d: string, m: any = {}): any => ({ do: d, what: 'Metformin', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
export const ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], BOTH = () => [...ONE(), ...medicine('Thyronorm', '07:00')];
export function life(at: string, ...recs: any[]) {
  let acts: any[] | undefined; const t = { now: ms('05:00', '2026-12-22') }, e: any = createEngine({ rules: true, clock: () => (t.now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job: string) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) } as any); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at); e.tick();
  const left = (): string[] => e.store.between(DAY, '2027-02-15').filter((h: any) => h.act === 'do' && h.state === 'planned' && isDose(e.store, h)).map((h: any) => h.when.start.slice(5));
  const online = async (by?: any[]) => { acts = by; if (by) await e.run({ do: 'connect', source: 'model', on: true }); };
  const say = async (words: string, by?: any[]) => { await online(by); const was = left(), a = await e.say(words); await e.idle(); const v = await e.once('turn', { id: a.id }), now = left(); return { ...v, id: a.id, was, now, eff: effect(was, now), how: how(was, now) }; };
  const how = (was: string[], now: string[]) => was.filter((x) => !now.includes(x)).slice(0, 2).map((x) => { const h: any = [...e.store.between(DAY, '2027-02-15')].find((y: any) => y.act === 'do' && y.when.start?.slice(5) === x); return `${x.slice(6)}:${h ? h.state : 'gone'}`; }).join(',');
  const tap = async (id: string, key: string) => { const was = left(), r = await e.run({ do: 'choose', turn: id, key }); await e.idle(); const now = left(); return { ...(await e.once('turn', { id })), r, was, now, eff: effect(was, now) }; };
  return { e, t, left, say, tap, online, at: (s: string, d = DAY) => { t.now = ms(s, d); e.tick(); } };
}
/** What fell silent: nothing, tonight, some later days, or all of it. */
export function effect(was: string[], now: string[]): string {
  const gone = was.filter((x) => !now.includes(x)), came = now.filter((x) => !was.includes(x)); if (!gone.length && !came.length) return 'rings'; if (!now.length) return 'ALL';
  const tonight = gone.filter((x) => x.startsWith('12-23')).length, later = gone.length - tonight; return `${tonight ? 'TONIGHT ' : ''}${later > 5 ? `LATER(${later})` : later ? `days(${gone.filter((x) => !x.startsWith('12-23')).map((x) => x.slice(0, 5))})` : ''}${came.length ? ` new(${came.length})` : ''}`.trim();
}
