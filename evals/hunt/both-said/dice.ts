// The same medicine, salary or rent was said to two devices that were used alone and are linked later (#98). It stands once, and what rings is the judge.
import assert from 'node:assert/strict';
import type { Act } from '../../../packages/assistant/src/index.ts';
import { newLinkSecret } from '../../../packages/crypto/src/index.ts';
import { Offline, type Seeds } from '../../../packages/sync/src/index.ts';
import { MemoryServer } from '../../../packages/sync/src/memory.ts';
import { idsFrom } from '../../../packages/engine/src/made-of.ts';
import { createEngine, type Host } from '../../../packages/engine/src/host.ts';
import type { Agenda } from '../../../packages/engine/src/phone.ts';
import type { Relay } from '../../../packages/engine/src/relay.ts';
import { replyOf } from '../../../packages/engine/src/reply.ts';
import { meeting } from '../../../packages/engine/test/meeting.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** Some devices, each used alone until it is linked. */
async function town(n = 2) {
  const t = { time: Date.parse('2026-12-17T10:00:00+05:30') }, server = new MemoryServer(() => t.time), m = meeting(); let reads: Act | undefined;
  const relay: Relay = async (job) => (job === 'understand' && reads ? { ok: true, out: { acts: [reads], unsure: 'none' } } : { ok: false, why: 'offline' });
  const all = await Promise.all(Array.from({ length: n }, async () => {
    const d = { cut: false } as { e: Host; cut: boolean; linked?: true; away?: boolean; v: Awaited<ReturnType<Host['vault']>> }, kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } };
    d.e = createEngine({ rules: true, clock: () => ++t.time, random: (x) => crypto.getRandomValues(new Uint8Array(x)), zone: 'Asia/Kolkata', locale: 'en-IN', relay }); await d.e.run({ do: 'connect', source: 'model', on: true });
    d.v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); }) }); return d;
  }));
  const go = async (d: (typeof all)[number]) => { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setImmediate(yes); }); };
  const meet = async () => { const on = all.filter((d) => d.linked && !d.away); for (const d of on) d.cut = false; for (let i = 0; i < 4; i++) for (const d of on) await go(d); for (const d of on) assert.equal(d.e.store.face(), on[0].e.store.face(), 'the same on all'); };
  const link = async (i = 1) => {
    if (!all[0].linked) { await all[0].v.account.begin(server.invite()); await go(all[0]); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); all[0].linked = true; }
    const secret = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(secret), all[i].v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); all[i].linked = true; await meet();
  };
  const at = (s: string) => { t.time = Math.max(t.time, Date.parse(`${s}:00+05:30`)); for (const d of all) d.e.tick(); };
  const say = async (i: number, text: string, act?: Act, id?: string) => { reads = act; let r = await all[i].e.say(text, undefined, undefined, id); await all[i].e.idle(); for (let k = 0; k < 3 && r.question; k++) { const o = r.question.options; assert.ok((await all[i].e.run({ do: 'choose', turn: r.id, key: (o.find((x) => /^(?:yes|end)/i.test(x.label)) ?? o[0]).key })).ok); r = await all[i].e.once('turn', { id: r.id }) as typeof r; } assert.equal(r.state, 'done', `${text}: ${r.line} ${r.question?.text ?? ''}`); return { line: r.line ?? '', change: replyOf(all[i].e.store.get(r.id) as never)?.change }; };
  return { all, e: all.map((d) => d.e), go, meet, link, at, say, cut() { for (const d of all) d.cut = true; }, stop() { for (const d of all) d.e.stop(); } };
}
type Town = Awaited<ReturnType<typeof town>>;
const agenda = (e: Host) => new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); });
/** The minutes at which a medicine rings on this day, each ring once. */
const rings = async (e: Host, day: string) => (await agenda(e)).entries.filter((x) => x.about?.startsWith(`dose@${day}`)).map((x) => x.id.slice(5));
const D = '2026-12-17', DAILY = 'Take Metformin every day at 8 pm', hours = (e: Host) => e.store.things('rhythm').filter((t) => t.state !== 'dropped' && t.rule), doses = (e: Host, d: string) => e.store.between(d, d).filter((h) => h.slot).map((h) => `${h.when.start?.slice(11)} ${h.state}`);
const bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.id.startsWith('both:'));
const tick = async (e: Host, d: string) => { const h = e.store.between(d, d).find((x) => x.slot && x.state === 'planned')!; const d2 = await e.run({ do: 'tick', id: h.id, done: true }); assert.ok(d2.ok); return d2.change!; };
/** Names for the sentences of two devices, so that the medicine of `first` has the lower id and is the one that stays. Chance would try only one of the two. */
function names(t: Town, first: number): string[] { const of = (x: string) => idsFrom(t.e[0].ctx(), x)('rhythm'); for (let i = 0; ; i++) { const a = `first${i}`, b = `other${i}`; if (of(a) < of(b)) return first ? [b, a] : [a, b]; } }
async function linked(said = DAILY): Promise<Town> { const t = await town(); await t.say(0, said); await t.say(1, said); await t.link(); return t; }

export type St = [string, number];
const skip = A('drop', { what: 'Metformin', day: 'today' }), later = A('move', { what: 'Metformin', day: 'today', time: '22:00' });
type Deed = { d: number; k: string; day: string; change: string; seen: Set<number>; back: string[]; n: number };
/** order: rank of each device's medicine. twin: told once, on the one that stays; all linked from the start, and "not linked" is "away". */
export async function play(n: number, order: number[], steps: St[], twin = false, log = false): Promise<{ bad?: string; seen: string[]; twoed: boolean }> {
  const t = await town(n), of = (z: string) => idsFrom(t.e[0].ctx(), z)('rhythm'), sorted = Array.from({ length: n }, (_, i) => `p${i}`).sort((a, b) => (of(a) < of(b) ? -1 : 1)), who = order.indexOf(0);
  const deeds: Deed[] = [], known = t.e.map(() => new Set<number>()), linked = new Set([0]), away = new Set<number>(), out: string[] = []; let day = 17, D0 = `2026-12-17`, twoed = false, bad: string | undefined; const told: { change?: string; back?: string }[] = [], two: { d: number; change: string; back?: string }[] = [], failed: string[] = [];
  const names = (i: number) => sorted[order[i]];
  try {
    if (twin) { for (let i = 1; i < n; i++) await t.link(i); told[who] = await t.say(who, DAILY, undefined, names(who)); await t.meet(); t.cut(); }
    else for (let i = 0; i < n; i++) told[i] = await t.say(i, DAILY, undefined, names(i));
    t.at(`${D0}T19:00`);
    const on = () => [...linked].filter((i) => !away.has(i));
    const meet = async () => { for (let i = 0; i < n; i++) { const o = on().includes(i); t.all[i].away = !o; t.all[i].cut = !o; } await t.meet(); const all = new Set(on().flatMap((i) => [...known[i]])); for (const i of on()) known[i] = new Set(all); t.cut(); };
    const model = (day: string, i: number) => { const s = deeds.filter((x) => x.day === day && known[i].has(x.n)), live = s.filter((x) => x.back.length % 2 === 0), un = live.filter((x) => x.k === 'untick'); if (live.some((x) => (x.k === 'tick' || x.k === 'took') && !un.some((u) => u.seen.has(x.n)))) return 'done'; const l = live.filter((x) => x.k === 'skip' || x.k === 'move' || x.k === 'untick').at(-1); return l ? ({ skip: 'skipped', move: 'moved' } as Record<string, string>)[l.k] ?? 'planned' : 'planned'; };
    const face = (e: Host, d: string) => doses(e, d).map((x) => (x.startsWith('22:00 planned') ? 'moved' : x.slice(6))).join('+');
    const check = async (label: string) => { for (const i of on()) for (let d = 17; d <= day; d++) { const x = `2026-12-${d}`, f = face(t.e[i], x), m = model(x, i); if (i === on()[0]) out.push(`${label} ${d} ${f}`); let r = ''; if (d === day) { const rr = [...new Set((await rings(t.e[i], x)).map((z) => z.slice(11, 16)))].join(); r = rr; const w = f === 'planned' ? '20:00' : f === 'moved' ? '22:00' : ''; if (rr !== w && !twoed && !bad) bad = `rings ${rr || 'none'} for ${f}`; } if (twoed && label === 'end' && !bad && d === day && m === 'planned' && !r.includes('20:00')) bad = `silent: ${f}, rings ${r || 'none'}`; if (!twoed && !bad && f !== m) bad = `after ${label}, device ${i}, ${d}: is ${f}, should ${m}`; if (log) console.log('   ', label, 'dev', i, d, doses(t.e[i], x).join('+'), '| model', m, '| rings', r); } };
    for (const [k, d] of steps) {
      const e = t.e[d], today = `2026-12-${day}`; let change: string | undefined; const h = e.store.between(today, today).find((z) => z.slot);
      const add = (kind: string, c: string) => { const x: Deed = { d, k: kind, day: today, change: c, seen: new Set(known[d]), back: [], n: deeds.length }; deeds.push(x); known[d].add(x.n); };
      if (log) console.log(k, d);
      if (k === 'link') { if (linked.has(d)) continue; away.delete(0); away.delete(d); linked.add(d); if (twin) await meet(); else { for (let i = 0; i < n; i++) { const o = on().includes(i); t.all[i].away = !o; t.all[i].cut = !o; } await t.link(d); await meet(); } await check(`link${d}`); }
      else if (k === 'meet') { await meet(); await check('meet'); }
      else if (k === 'away') { away.add(d); } else if (k === 'back') { away.delete(d); }
      else if (k === 'day') { if (day < 20) t.at(`2026-12-${++day}T19:00`); }
      else if (k === 'min') t.at(`${today}T${d ? "19:50" : "19:40"}`);
      else if (k === 'tick') { if (h?.state === 'planned') { change = (await e.run({ do: 'tick', id: h.id, done: true })).change; if (change) add(k, change); } }
      else if (k === 'untick') { if (h?.state === 'done') { change = (await e.run({ do: 'tick', id: h.id, done: false })).change; if (change) add(k, change); } }
      else if (k === 'took') { if (h?.state === 'planned') { change = (await t.say(d, 'Took Metformin')).change; if (change) add(k, change); } }
      else if (k === 'skip') { if (h?.state === 'planned') { change = (await t.say(d, 'Skip Metformin today', skip)).change; if (change) add(k, change); } }
      else if (k === 'move') { if (h?.state === 'planned' && !h.when.start?.endsWith('22:00')) { change = (await e.run({ do: 'move', id: h.id, day: today, at: '22:00' })).change; if (change) add(k, change); } }
      else if (k === 'undo' || k === 'undoany') { const x = deeds.findLast((y) => (k === 'undoany' ? known[d].has(y.n) : y.d === d) && y.back.length % 2 === 0); if (x) { const u = await e.run({ do: 'undo', change: x.back.at(-1) ? x.change : x.change }); if (log) console.log('    undo', x.k, x.n, u.ok, u.line ?? ''); if (u.ok) x.back.push(u.change!); else failed.push('u'); } }
      else if (k === 'undofirst') { const x = deeds.find((y) => y.d === d && y.back.length % 2 === 0); if (x) { const u = await e.run({ do: 'undo', change: x.change }); if (log) console.log('    undo', x.k, x.n, u.ok, u.line ?? ''); if (u.ok) x.back.push(u.change!); } }
      else if (k === 'redo') { const x = deeds.findLast((y) => y.d === d && y.back.length % 2 === 1); if (x) { const u = await e.run({ do: 'undo', change: x.back.at(-1)! }); if (log) console.log('    redo', x.k, x.n, u.ok, u.line ?? ''); if (u.ok) x.back.push(u.change!); } }
      if (log && process.env.RAW) for (const [i, e2] of t.e.entries()) for (const [j] of t.e.entries()) { const id = `rhythm`; for (const [rid] of e2.store.regs) if (rid.includes('@')) { if (j) continue; const r = e2.store.asWritten(rid) as any, g = e2.store.regs.get(rid)!; console.log('      raw', i, rid.slice(-22), r?.state, r?.when?.start?.slice(11), 'did', r?.did ? 'yes' : '-', 'gone', r?.gone ? 'yes' : '-', Object.entries(g).filter(([f]) => ['state', 'when', 'did', 'gone'].includes(f)).map(([f, x]) => `${f}:${x.at.slice(6)}/${x.src.slice(6)}`).join(' ')); } }
      else if (k === 'two') { const [q] = await bell(e); if (q) { const x = await e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'two' }); if (x.change) { two.push({ d, change: x.change }); twoed = true; } if (log) console.log('    two', x.ok); } }
      else if (k === 'untwo') { const x = two.findLast((y) => y.d === d && !y.back); if (x) { const u = await e.run({ do: 'undo', change: x.change }); if (log) console.log('    untwo', u.ok); if (u.ok) x.back = u.change; } }
      else if (k === 'untell') { const x = told[d]; if (x?.change && !x.back && told.filter((y) => y?.change && !y.back).length > 1) { const u = await e.run({ do: 'undo', change: x.change }); if (log) console.log('    untell', u.ok, u.line ?? ''); if (u.ok) { x.back = u.change; twoed = true; } } }
      if (bad) break;
    }
    if (!bad) { away.clear(); for (let i = 1; i < n; i++) if (!linked.has(i)) { linked.add(i); if (!twin) { for (const [j, z] of t.all.entries()) z.away = z.cut = !linked.has(j); await t.link(i); } } await meet(); await check('end'); }
    if (!bad) { const a = t.e.map((e) => e.store.log.size); await meet(); if (t.e.some((e, i) => e.store.log.size !== a[i])) bad = 'does not end'; }
  } catch (e) { bad = `threw ${(e as Error).message.split('\n')[0]}`; } finally { t.stop(); }
  return { bad, seen: out, twoed };
}
export const rnd = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
