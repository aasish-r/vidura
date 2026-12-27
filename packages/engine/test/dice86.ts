import assert from 'node:assert/strict';
import type { Act } from '@vidura/assistant';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { idsFrom } from '../src/made-of.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { meeting } from './meeting.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** Some devices, each used alone until it is linked. */
async function town(n = 2) {
  const t = { time: Date.parse('2026-12-17T10:00:00+05:30') }, server = new MemoryServer(() => t.time), m = meeting(); let reads: Act[] | undefined;
  const relay: Relay = async (job: string) => (job === 'understand' && reads ? { ok: true, out: { acts: reads, unsure: 'none' } } : { ok: false, why: 'offline' });
  const all = await Promise.all(Array.from({ length: n }, async () => {
    const d = { cut: false } as { e: Host; cut: boolean; seed?: string; linked?: true; away?: boolean; v: Awaited<ReturnType<Host['vault']>> }, kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } };
    d.e = createEngine({ clock: () => ++t.time, random: (x) => { const s = x === 16 ? d.seed : undefined; if (!s) return crypto.getRandomValues(new Uint8Array(x)); d.seed = undefined; return Uint8Array.from(s, (c) => parseInt(c, 32)); }, zone: 'Asia/Kolkata', locale: 'en-IN', relay }); await d.e.run({ do: 'connect', source: 'model', on: true });
    d.v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); }) }); return d;
  }));
  const go = async (d: (typeof all)[number]) => { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 5); }); };
  const meet = async () => { const on = all.filter((d) => d.linked && !d.away); for (const d of on) d.cut = false; for (let i = 0; i < 5; i++) for (const d of on) await go(d); for (const d of on) assert.equal(d.e.store.face(), on[0].e.store.face(), 'the same on all'); };
  const link = async (i = 1) => {
    if (!all[0].linked) { await all[0].v.account.begin(server.invite()); await go(all[0]); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); all[0].linked = true; }
    const secret = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(secret), all[i].v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); all[i].linked = true; await meet();
  };
  const at = (s: string) => { t.time = Math.max(t.time, Date.parse(`${s}:00+05:30`)); for (const d of all) d.e.tick(); };
  const say = async (i: number, text: string, act?: Act | Act[], id?: string, open = false) => { reads = act && [act].flat(); if (id?.length === 16) all[i].seed = id; let r = await all[i].e.say(text, undefined, undefined, id); await all[i].e.idle(); if (open) return { line: '', change: undefined }; for (let k = 0; k < 3 && r.question; k++) { const o = r.question.options; assert.ok((await all[i].e.run({ do: 'choose', turn: r.id, key: (o.find((x) => /^(?:yes|end)/i.test(x.label)) ?? o[0]).key })).ok); r = await all[i].e.once('turn', { id: r.id }) as typeof r; } assert.equal(r.state, 'done', `${text}: ${r.line} ${r.question?.text ?? ''}`); return { line: r.line ?? '', change: replyOf(all[i].e.store.get(r.id) as never)?.change }; };
  return { all, e: all.map((d) => d.e), go, meet, link, at, say, cut() { for (const d of all) d.cut = true; }, stop() { for (const d of all) d.e.stop(); } };
}
type Town = Awaited<ReturnType<typeof town>>;
const agenda = (e: Host) => new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); });
/** The minutes at which a medicine rings on this day, each ring once. */
const rings = async (e: Host, day: string) => (await agenda(e)).entries.filter((x) => x.about?.startsWith(`dose@${day}`)).map((x) => x.id.slice(5).replace(/#[^/]+/, ''));
const D = '2026-12-17', DAILY = 'Take Metformin every day at 8 pm', hours = (e: Host) => e.store.things('rhythm').filter((t) => t.state !== 'dropped' && t.rule), doses = (e: Host, d: string) => e.store.between(d, d).filter((h) => h.slot).map((h) => `${h.when.start?.slice(11)} ${h.state}`);
const bell = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.id.startsWith('both:'));
const tick = async (e: Host, d: string) => { const h = e.store.between(d, d).find((x) => x.slot && x.state === 'planned')!; const d2 = await e.run({ do: 'tick', id: h.id, done: true }); assert.ok(d2.ok); return d2.change!; };
/** Names for the sentences of two devices, which are their seeds as well, so that the medicine of `first` has the lower id and is the one that stays. Chance would try only one of the two. */
function names(t: Town, first: number): string[] { const of = (x: string) => idsFrom(t.e[0].ctx(), x)('rhythm'); for (let i = 0; ; i++) { const [a, b] = ['f', 'o'].map((k) => `${k}${i}`.padEnd(16, '0')); if (of(a) < of(b)) return first ? [b, a] : [a, b]; } }
async function linked(first: number): Promise<Town> { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); await t.link(); return t; }

export const rnd = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const Z = { w: 'Remind me to take Zorbix every day at 9 pm and buy milk, paid 500 for lunch', acts: [A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), A('task', { what: 'Buy milk' }), A('spend', { what: 'lunch', amount: '500' })] };
const M = { w: 'Take Metformin every day at 22:00 and Move Metformin to 22:00 and buy milk, paid 500 for lunch', acts: [A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' }), A('move', { what: 'Metformin', time: '22:00' }), A('task', { what: 'Buy milk' }), A('spend', { what: 'lunch', amount: '500' })] };
/** One sentence with a medicine, milk and lunch on n devices that are linked. Answers, Undo, ticks and other names while apart. */
export async function play(kind: 'Z' | 'M', steps: [string, number][], log = false, late = false): Promise<string | undefined> {
  const s = kind === 'Z' ? Z : M, t = await town(2), n = 2; let bad: string | undefined;
  const fail = (x: string) => { bad ??= x; if (log) console.log('   BAD', x); };
  try {
    if (!late) await t.link(); if (kind === 'M') await t.say(0, DAILY); await t.say(0, s.w, s.acts, undefined, true);
    const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === s.w)!.id;
    if (kind === 'M') for (const label of ['22:00, every day', 'Metformin']) { const o = (await t.e[0].once('turn', { id })).question!.options.find((x) => x.label === label); assert.ok(o, label); await t.e[0].run({ do: 'choose', turn: id, key: o.key }); await t.e[0].idle(); }
    if (late) await t.link(); else await t.meet(); t.cut(); const first = [...t.e[0].store.causedBy(id)].find((c) => c.ops.some((o) => o.v === 'Buy milk'))!.at;
    const ch: { d: number; change: string; back?: string; of: string }[] = [{ d: 0, change: first, of: 'told' }]; let name = 'Buy milk', done = false, min = 0, touchedMilk = false, touchedLunch = false, moved = false;
    const know = [new Set([0]), new Set([0])];
    const look = async (l: string) => { for (const [i, e] of t.e.entries()) {
      const milk = e.store.things('task').filter((x) => /milk/i.test(x.name)), lunch = e.store.between(D, D).filter((h) => h.text === 'Lunch'), r = replyOf(e.store.get(id) as never)!, rh = hours(e).map((x) => `${x.name} ${x.rule!.at}${x.rule!.until ? `..${x.rule!.until}` : ''}`), one = e.store.between(D, '2026-12-18').filter((h) => h.act === 'do' && h.when.start && !/milk/i.test(h.text ?? '')).map((h) => `${h.when.start!.slice(8)} ${h.state} ${h.slot ? 's' : ''}`);
      if (log) console.log('  ', l, i, 'milk', milk.map((x) => `${x.name}/${x.state}`).join(), '| lunch', lunch.length, '| rhythms', rh.join(), '| doses', one.join(), '| reply', r.state, r.line, '| q', r.question?.options.map((o) => o.key).join(), '| counts', r.counts?.length, 'less', r.less?.length ?? 0);
      const gone = !!ch[0].back; if (gone !== !milk.length && !(gone && touchedMilk)) fail(`${l}: milk ${milk.length ? 'there' : 'lost'}, told ${gone ? 'undone' : 'stands'}`); if (milk.length > 1) fail(`${l}: milk twice`);
      if (gone !== !lunch.length && !(gone && touchedLunch)) fail(`${l}: lunch ${lunch.length ? 'there' : 'lost'}, told ${gone ? 'undone' : 'stands'}`); if (lunch.length > 1) fail(`${l}: lunch twice`);
      if (milk[0] && !gone && (milk[0].name !== name || (milk[0].state === 'done') !== done)) fail(`${l}: milk is ${milk[0].name} ${milk[0].state}, should ${name} ${done}`);
      if (kind === 'M' && !gone && /this once/.test(r.line ?? '')) { if (rh.join() !== 'Metformin 20:00') fail(`${l}: once, and every day is ${rh}`); const last = ch.find((x) => x.change === r.change), today = e.store.between(D, D).filter((h) => h.slot).map((h) => h.when.start!.slice(11)).join(); if (last && !moved && today !== (last.back ? '20:00' : '22:00')) fail(`${l}: ${last.back ? 'taken back' : 'once'}, and today is ${today}`); }
      if (kind === 'M' && !gone && !/this once/.test(r.line ?? '') && !ch.some((x) => x.of !== 'told') && rh.join() !== 'Metformin 22:00') fail(`${l}: every day, and it is ${rh}`);
      if (kind === 'Z' && !moved && !gone && r.state === 'done' && !ch.some((x) => x.back) && rh.join() !== (/^Take Zorbix/.test(r.line ?? '') ? 'Take Zorbix 21:00' : 'Zorbix 21:00')) fail(`${l}: ${r.line} and it is ${rh}`);
      if (new Set(one.map((x) => x.slice(0, 2))).size < one.length) fail(`${l}: two on one day, ${one}`);
      if (rh.length > 1) fail(`${l}: ${rh.length} rhythms ${rh}`);
      if (!gone && !ch.some((x) => x.back) && r.state === 'done' && !rh.length && !one.some((x) => x.includes('planned') || x.includes('done'))) fail(`${l}: said "${r.line}" and nothing rings`);
      if (!gone && !ch.some((x) => x.back) && !rh.length && !one.length) fail(`${l}: medicine lost`);
    } };
    for (const [k, d] of steps) {
      const e = t.e[d]; t.at(`${D}T10:${String(10 + ++min).padStart(2, '0')}`);
      if (k === 'meet') { await t.meet(); for (const x of know) for (const y of know) for (const z of y) x.add(z); if (log) console.log('meet'); await look('meet'); t.cut(); continue; }
      const u = await e.once('turn', { id }), milk = e.store.things('task').find((x) => /milk/i.test(x.name)), lunch = e.store.between(D, D).find((h) => h.text === 'Lunch'); if (log) console.log(k, d);
      if (k.startsWith('ans')) { const o = u.question?.options; if (!o?.length) continue; const x = o[+k.slice(3) % o.length]; const was = u.change; const g = await e.run({ do: 'choose', turn: id, key: x.key }); await e.idle(); const now = (await e.once('turn', { id })); if (log) console.log('   ', x.key, x.label, g.ok, now.line); if (now.change && now.change !== was) { know[d].add(ch.length); ch.push({ d, change: now.change, of: x.key }); } }
      // What a person does to the medicine itself between the question and its answer (rows 55 to 57).
      else if (k === 'hour') { const x = hours(e)[0]; if (x) { e.change(() => e.store.commit('me', [{ ...x, rule: { ...x.rule!, at: '21:30' } }])); moved = true; } }
      else if (k === 'days') { const x = hours(e)[0]; if (x) e.change(() => e.store.commit('me', [{ ...x, rule: { ...x.rule!, freq: 'week', on: [1, 4] } }])); }
      else if (k === 'dose' || k === 'shift') { const x = e.store.between(D, D).find((h) => h.slot && h.state === 'planned'); if (x) moved = true; if (x) await e.run(k === 'dose' ? { do: 'tick', id: x.id, done: true } : { do: 'move', id: x.id, day: D, at: '21:45' }); }
      else if (k === 'tick' && milk) { await e.run({ do: 'tick', id: milk.id, done: true }); done = true; touchedMilk = true; }
      else if (k === 'name' && milk && !touchedMilk) { e.change(() => e.store.commit('me', [{ ...milk, name: 'Buy oat milk' }])); name = 'Buy oat milk'; touchedMilk = true; }
      else if (k === 'sum' && lunch) { e.change(() => e.store.commit('me', [{ ...lunch, effects: lunch.effects.map((x) => (x.n ? { ...x, n: x.n * 1.2 } : x)) }])); touchedLunch = true; }
      else if (k === 'undo') { const x = ch.findLast((y, i) => know[d].has(i) && !y.back && y.of !== 'told'); if (!x) continue; const g = await e.run({ do: 'undo', change: x.change }); if (log) console.log('    undo', x.of, g.ok, g.line ?? ''); if (g.ok) x.back = g.change; }
      else if (k === 'untell') { if (ch[0].back) continue; const g = await e.run({ do: 'undo', change: ch[0].change }); if (log) console.log('    untell', g.ok, g.line ?? ''); if (g.ok) ch[0].back = g.change; }
    }
    await t.meet(); await look('end'); const a = t.e.map((e) => e.store.log.size); await t.meet(); if (t.e.some((e, i) => e.store.log.size !== a[i])) fail('does not end');
    t.at('2026-12-18T09:00'); await t.meet();
  } catch (e) { fail(`threw ${(e as Error).message.split('\n')[0]}`); if (log) console.log(e); } finally { t.stop(); }
  return bad;
}
