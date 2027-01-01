// Some devices of one person, each used alone until it is linked, and what the tests about them ask: what rings, what stands, a mark.
import assert from 'node:assert/strict';
import type { Act } from './old-act.ts';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine } from './ai.ts';
import { type Says, signed } from './hears.ts';
import type { Host, Options } from '../src/host.ts';
import { idsFrom } from '../src/made-of.ts';
import type { Agenda } from '../src/phone.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { meeting } from './meeting.ts';

export const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** Some devices, each used alone until it is linked. */
export async function town(n = 2, has: (i: number) => Partial<Options> = () => ({})) {
  const t = { time: Date.parse('2026-12-17T10:00:00+05:30') }, server = new MemoryServer(() => t.time), m = meeting(); let reads: Act[] | undefined, says: Says[] | undefined;
  const relay: Relay = async (job, input) => (job === 'act' && says ? { ok: true, out: { acts: signed(says, input), sure: true } } : (job as string) === 'understand' && reads ? { ok: true, out: { acts: reads, unsure: 'none' } } : { ok: false, why: 'offline' });
  const all = await Promise.all(Array.from({ length: n }, async (_, i) => {
    const d = { cut: false } as { e: Host; cut: boolean; seed?: string; linked?: true; away?: boolean; v: Awaited<ReturnType<Host['vault']>> }, kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } };
    d.e = createEngine({ clock: () => ++t.time, random: (x) => { const s = x === 16 ? d.seed : undefined; if (!s) return crypto.getRandomValues(new Uint8Array(x)); d.seed = undefined; return Uint8Array.from(s, (c) => parseInt(c, 32)); }, zone: 'Asia/Kolkata', locale: 'en-IN', relay, ...has(i) }); await d.e.run({ do: 'connect', source: 'model', on: true });
    d.v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); }) }); return d;
  }));
  const go = async (d: (typeof all)[number]) => { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 1); }); };       // what the engine has put off with a timer of nothing is done by then. Five here made half of every test with two devices
  const meet = async () => { const on = all.filter((d) => d.linked && !d.away); for (const d of on) d.cut = false; for (let i = 0; i < 5; i++) for (const d of on) await go(d); for (const d of on) assert.equal(d.e.store.face(), on[0].e.store.face(), 'the same on all'); };
  const link = async (i = 1) => {
    if (!all[0].linked) { await all[0].v.account.begin(server.invite()); await go(all[0]); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); all[0].linked = true; }
    const secret = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(secret), all[i].v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); all[i].linked = true; await meet();
  };
  const at = (s: string) => { t.time = Math.max(t.time, Date.parse(`${s}:00+05:30`)); for (const d of all) d.e.tick(); };
  // `act`: as the reader of before gave it, with every field, or as the one reader does.
  const say = async (i: number, text: string, act?: Act | Act[] | Says | Says[], id?: string, open = false) => { const acts = act && [act].flat(); reads = acts && 'gloss' in acts[0] ? acts as Act[] : undefined; says = reads ? undefined : acts as Says[] | undefined; if (id?.length === 16) all[i].seed = id; let r = await all[i].e.say(text, undefined, undefined, id); await all[i].e.idle(); if (open) return { line: '', change: undefined }; for (let k = 0; k < 3 && r.question; k++) { const o = r.question.options; assert.ok((await all[i].e.run({ do: 'choose', turn: r.id, key: (o.find((x) => /^(?:yes|end)/i.test(x.label)) ?? o[0]).key })).ok); r = await all[i].e.once('turn', { id: r.id }) as typeof r; } assert.ok(r.state === 'done' || (r.state === 'kept' && /stands already/.test(r.line ?? '')), `${text}: ${r.state}, ${r.line} ${r.question?.text ?? ''}`); return { line: r.line ?? '', change: replyOf(all[i].e.store.get(r.id) as never)?.change }; };
  return { all, e: all.map((d) => d.e), go, meet, link, at, say, cut() { for (const d of all) d.cut = true; }, stop() { for (const d of all) d.e.stop(); } };
}
export type Town = Awaited<ReturnType<typeof town>>;
export const agenda = (e: Host) => new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); });
/** The minutes at which a medicine rings on this day, each ring once. */
export const rings = async (e: Host, day: string) => (await agenda(e)).entries.filter((x) => x.about?.startsWith(`dose@${day}`)).map((x) => x.id.slice(5).replace(/#[^/]+/, ''));
export const D = '2026-12-17', DAILY = 'Take Metformin every day at 8 pm', hours = (e: Host) => e.store.things('rhythm').filter((t) => t.state !== 'dropped' && t.rule), doses = (e: Host, d: string) => e.store.between(d, d).filter((h) => h.slot).map((h) => `${h.when.start?.slice(11)} ${h.state}`);
export const bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.id.startsWith('both:'));
export const tick = async (e: Host, d: string) => { const h = e.store.between(d, d).find((x) => x.slot && x.state === 'planned')!; const d2 = await e.run({ do: 'tick', id: h.id, done: true }); assert.ok(d2.ok); return d2.change!; };
/** Names for the sentences of two devices, which are their seeds as well, so that the medicine of `first` has the lower id and is the one that stays. Chance would try only one of the two. */
export function names(t: Town, first: number): string[] { const of = (x: string) => idsFrom(t.e[0].ctx(), x)('rhythm'); for (let i = 0; ; i++) { const [a, b] = ['f', 'o'].map((k) => `${k}${i}`.padEnd(16, '0')); if (of(a) < of(b)) return first ? [b, a] : [a, b]; } }
export async function linked(first: number): Promise<Town> { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); await t.link(); return t; }
