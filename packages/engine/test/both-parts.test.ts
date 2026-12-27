// Two devices that had not met each changed another part of one record (issue 94). Afterwards both parts stand, on every device, and nobody is told anything that is not so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { canon, type Change, type Effect, isThing, openChange, packChange, type Rec, type Rule, type Stamp, Store } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import * as fc from 'fast-check';
import { bothParts, lostParts, partsBack } from '../src/both-parts.ts';
import { run } from '../src/commands.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import type { Ctx } from '../src/views/types.ts';
import { meeting } from './meeting.ts';

const RULE: Rule = { freq: 'day', from: '2026-12-01', at: '20:00', minutes: 60 }, DAYS: Partial<Rule>[] = [{ freq: 'day' }, { freq: 'week', on: [1, 4] }, { freq: 'week', on: [2] }, { freq: 'day', every: 2 }];
const effects = (n: number, who: string): Effect[] => [{ thing: 'account:me', kind: 'moves', n: -n, unit: 'INR' }, { thing: who, kind: 'moves', n, unit: 'INR' }];
/** Some devices with nothing but their records, and one clock that never stands still. */
function town(n: number) {
  let t = Date.UTC(2026, 11, 17, 11); const box: Change[] = [], got = new Map<string, number>();
  const all = Array.from({ length: n }, (_, i) => new Store(`d${i}`, () => ++t)), ctx = (s: Store) => ({ s, w: { me: 'me' } }) as unknown as Ctx, sent = new Map(all.map((s) => [s, '' as Stamp]));
  const send = (s: Store) => { for (const c of s.written(sent.get(s)!)) { box.push(openChange(packChange(c))); sent.set(s, c.at); } };
  /** This one meets the server: takes in what is there, puts its own part back, and hands over what it wrote. */
  const go = (s: Store) => { send(s); for (const c of box.slice(got.get(s.device) ?? 0)) s.receive(openChange(packChange(c))); got.set(s.device, box.length); if (lostParts(ctx(s)).length) bothParts(ctx(s)); send(s); };
  const meet = () => { for (let i = 0; i < n + 2; i++) for (const s of all) go(s); const n0 = box.length; for (const s of all) go(s); assert.equal(box.length, n0, 'it comes to rest'); for (const s of all) assert.equal(canon([...s.recs]), canon([...all[0].recs]), 'the same on all'); };
  const base = { by: 'me', via: 'said' as const, made: '2026-12-17T16:30' };
  all[0].commit('me', [{ ...base, id: 'pill', role: 'rhythm', name: 'Metformin', give: 'fixed', rule: RULE }, { ...base, id: 'account:me', role: 'line', name: 'Account' }, ...['Kiran', 'Arjun', 'Asha'].map((name) => ({ ...base, id: name, role: 'person' as const, name })), { ...base, id: 'loan', act: 'moved', state: 'done', text: 'Lent', when: { day: '2026-12-17' }, effects: effects(50000, 'Kiran') }] as Rec[]); meet();
  const rule = (s: Store) => { const r = s.get('pill')!; return isThing(r) ? r.rule! : assert.fail(); }, paid = (s: Store) => { const r = s.get('loan')!; return isThing(r) ? assert.fail() : r.effects; };
  const say = (s: Store, part: Partial<Rule>, less: (keyof Rule)[] = []) => { const r = { ...rule(s), ...part }; for (const k of less) delete r[k]; return s.commit('me', [{ ...s.get('pill')!, rule: r } as Rec]).at; };
  const pay = (s: Store, e: Effect[]) => s.commit('me', [{ ...s.get('loan')!, effects: e } as Rec]).at, undo = (s: Store, at: Stamp) => { const kept = partsBack(ctx(s), at, s.undo(at, 'me').kept); bothParts(ctx(s)); return kept.length; };
  return { all, go, meet, rule, paid, say, pay, undo, box, wait(hours: number) { t += hours * 3_600_000; } };
}

test('one device changes the days and the other the hour, the last day or the length: both hold, whichever was later', () => {
  const two = { freq: 'week' as const, on: [1, 4] }, CASES: [Partial<Rule>, Partial<Rule>][] = [[two, { at: '21:00' }], [{ until: '2026-12-26' }, { at: '21:00' }], [two, { until: '2026-12-26' }], [{ minutes: 30 }, { at: '21:00' }], [{ freq: 'day', every: 2, from: '2026-12-18' }, { at: '21:00', from: '2026-12-17' }]];
  for (const [x, y] of CASES) for (const [first, then] of [[x, y], [y, x]]) { const t = town(2), [a, b] = t.all; t.say(a, first); t.say(b, then); t.meet(); assert.deepEqual(t.rule(a), { ...RULE, ...y, ...x }); }
});
test('one device changes the sum and the other who it was: both hold, and it balances', () => {
  for (const turn of [false, true]) { const t = town(2), [a, b] = turn ? [...t.all].reverse() : t.all; t.pay(a, effects(50000, 'Arjun')); t.pay(b, effects(60000, 'Kiran')); t.meet(); assert.deepEqual(t.paid(a), effects(60000, 'Arjun')); }
  // A payment that was shared among more people is another payment. It is not put together by halves.
  const shared = [...effects(50000, 'Kiran').slice(0, 1), { ...effects(25000, 'Kiran')[1] }, { ...effects(25000, 'Asha')[1] }]; for (const last of [true, false]) { const t = town(2), [a, b] = t.all, says = [() => t.pay(a, effects(60000, 'Kiran')), () => t.pay(b, shared)]; for (const say of last ? says : says.reverse()) say(); t.meet(); assert.deepEqual(t.paid(a), last ? shared : effects(60000, 'Kiran')); }
});
test('what was said last about one part holds, also when the other device was the later one with the rest', () => {
  const t = town(2), [a, b] = t.all; t.say(b, { at: '22:00' }); t.say(a, { at: '21:00' }); t.say(b, { freq: 'week', on: [1] }); t.meet(); assert.deepEqual(t.rule(a), { ...RULE, at: '21:00', freq: 'week', on: [1] });
  // Told anew after they have met: nothing old comes back.
  t.say(b, { freq: 'day' }, ['on']); t.meet(); assert.deepEqual(t.rule(a), { ...RULE, at: '21:00' });
});
test('three devices each change a part, and meet one after the other in any order: all three hold', () => {
  const parts: Partial<Rule>[] = [{ freq: 'week', on: [1, 4] }, { at: '21:00' }, { until: '2026-12-26' }], ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const said of ORDERS) for (const met of ORDERS) for (const again of ORDERS) { const t = town(3); for (const i of said) t.say(t.all[i], parts[i]); for (const i of [...met, ...again]) t.go(t.all[i]); t.meet(); assert.deepEqual(t.rule(t.all[0]), { ...RULE, ...parts[0], ...parts[1], ...parts[2] }); }
});
test('an Undo takes back the part of its own sentence, on whichever device, and the other part stays', () => {
  for (const where of [0, 1]) for (const later of [0, 1]) for (const order of [[later, 1 - later], [1 - later, later]]) {
    const t = town(2), says = [() => t.say(t.all[0], { freq: 'week', on: [1, 4] }), () => t.say(t.all[1], { at: '21:00' })], ats: Stamp[] = []; for (const i of [1 - later, later]) ats[i] = says[i](); t.meet();
    for (const x of t.all) assert.ok(x.holds(ats[later]), 'the later sentence is still the one that "Undo" means');
    assert.equal(t.undo(t.all[where], ats[order[0]]), 0); const left = order[0] ? { ...RULE, freq: 'week', on: [1, 4] } : { ...RULE, at: '21:00' }; assert.deepEqual(t.rule(t.all[where]), left, 'at once, and not when they meet again'); t.meet(); assert.deepEqual(t.rule(t.all[0]), left);
    assert.equal(t.undo(t.all[where], ats[order[1]]), 0, 'and then the other'); t.meet(); assert.deepEqual(t.rule(t.all[0]), RULE);
  }
});

/** Reckoned beside it: every part is what was said last about it and not taken back, by the one clock that all of them have here.
 *  An Undo can be meant in two ways when the other device said something about the same part in between: the sentence was never said, or what stood before it is said anew. Either will do, and nothing else. */
type Step = { d: number; do: 'days' | 'last' | 'hour' | 'long' | 'sum' | 'who' | 'go' | 'undo'; n: number };
const steps = (undo: boolean) => fc.integer({ min: 2, max: 4 }).chain((n) => fc.record({ n: fc.constant(n), steps: fc.array(fc.record({ d: fc.nat(n - 1), do: fc.constantFrom('days', 'last', 'hour', 'long', 'sum', 'who', 'go', 'go', ...(undo ? ['undo'] : [])), n: fc.nat(3) }) as fc.Arbitrary<Step>, { minLength: 2, maxLength: 14 }) }));
const RUNS = +(process.env.RUNS ?? 300), START = { days: DAYS[0], last: undefined as string | undefined, hour: '20:00', long: 60, sum: 50000, who: 'Kiran' };
function play(n: number, all: Step[]) {
  const t = town(n), said: { at: Stamp; part: keyof typeof START; v: unknown; was: unknown; d: number; back?: true | undefined; anew?: true }[] = [];
  for (const x of all) {
    t.wait(5); const s = t.all[x.d], r = t.rule(s), e = t.paid(s), note = (part: keyof typeof START, v: unknown, was: unknown, at: () => Stamp) => { if (canon(v) !== canon(was)) said.push({ at: at(), part, v, was, d: x.d }); };
    if (x.do === 'go') t.go(s);
    else if (x.do === 'undo') { const own = said.filter((y) => y.d === x.d && !y.back && !y.anew).at(-1); if (own && t.undo(s, own.at) === 0) { own.back = true; said.push({ ...own, back: undefined, v: own.was, anew: true }); } }
    else if (x.do === 'sum') { const v = 50000 + x.n * 1000; note('sum', v, e[1].n, () => t.pay(s, effects(v, e[1].thing))); }
    else if (x.do === 'who') { const v = ['Kiran', 'Arjun', 'Asha', 'Kiran'][x.n]; note('who', v, e[1].thing, () => t.pay(s, effects(e[1].n!, v))); }
    else if (x.do === 'days') { const v = DAYS[x.n]; note('days', v, { freq: r.freq, ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}) }, () => t.say(s, v, (['on', 'every'] as const).filter((k) => !(k in v)))); }
    else if (x.do === 'last') { const v = x.n ? `2026-12-2${x.n}` : undefined; note('last', v, r.until, () => t.say(s, v ? { until: v } : {}, v ? [] : ['until'])); }
    else if (x.do === 'hour') note('hour', `2${x.n}:00`, r.at, () => t.say(s, { at: `2${x.n}:00` }));
    else note('long', 30 + x.n * 10, r.minutes, () => t.say(s, { minutes: 30 + x.n * 10 }));
  }
  t.meet(); const r = t.rule(t.all[0]), e = t.paid(t.all[0]); assert.deepEqual(e, effects(e[1].n!, e[1].thing), 'it balances');
  const is: Record<string, unknown> = { days: { freq: r.freq, ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}) }, last: r.until, hour: r.at, long: r.minutes, sum: e[1].n, who: e[1].thing };
  for (const [part, start] of Object.entries(START)) { const of = said.filter((y) => y.part === part), may = [of.filter((y) => !y.back && !y.anew), of].map((l) => canon(l.length ? l.at(-1)!.v : start)); assert.ok(may.includes(canon(is[part])), `${part}: ${canon(is[part])}, and not ${may.join(' or ')}`); }
  return t;
}
test('by dice, two to four devices: no part is lost, and what was said last about each part stands everywhere', async () => {
  await fc.assert(fc.property(steps(false), (x) => { play(x.n, x.steps); }), { numRuns: RUNS });
});
test('by dice, with an Undo in between: what was taken back stays away, and the rest stands', async () => {
  await fc.assert(fc.property(steps(true), (x) => { play(x.n, x.steps); }), { numRuns: RUNS });
});

test('a month later nothing changes by itself: what was put together stays, what was taken back stays away', () => {
  const monday = { freq: 'week' as const, on: [1, 4] }, LIVES: ((t: ReturnType<typeof town>) => void)[] = [
    (t) => { const [a, b] = t.all, at = t.say(a, monday); t.wait(48); t.undo(a, at); t.meet(); t.say(b, { at: '21:00' }); },
    (t) => { const [a, b] = t.all; t.say(a, monday); t.wait(5); t.say(b, { at: '21:00' }); t.meet(); t.wait(240); t.say(a, { at: '22:00' }); },
    (t) => { const [a, b] = t.all; t.say(a, { minutes: 50 }); t.wait(5); const at = t.say(b, { minutes: 50 }); t.wait(5); t.undo(b, at); t.meet(); t.say(a, { at: '22:00' }); },
  ];
  for (const [i, live] of LIVES.entries()) { const t = town(2), [a, b] = t.all; live(t); t.meet(); const rule = t.rule(a); for (let n = 0; n < 200; n++) { t.wait(5); t.go(a); t.go(b); assert.deepEqual(t.rule(a), rule, `${i}, after ${n} times five hours`); } }
});
test('by dice, a month later: what was put together, or taken back, does not change by itself when the old changes can no longer be seen', async () => {
  await fc.assert(fc.property(steps(true), fc.array(fc.nat(3), { maxLength: 3 }), (x, hours) => {
    const t = play(x.n, x.steps), [a, b] = t.all; t.wait(24 * 14); for (const h of hours) { t.say(a, { at: `1${h}:30` }); t.wait(5); } t.meet(); const rule = t.rule(a), paid = t.paid(a); t.wait(24 * 12);
    for (let i = 0; i < 100; i++) { t.wait(5); t.go(a); t.go(b); assert.deepEqual([t.rule(a), t.paid(a)], [rule, paid], `after ${i} times five hours`); }
  }), { numRuns: Math.ceil(RUNS / 3) });
});

/** Two whole engines with a server between them. `act`: how a model reads what is said; without it, it is read on the device. */
async function pair() {
  let reads: Act | undefined;
  const t = { time: Date.UTC(2026, 11, 17, 11, 12) }, server = new MemoryServer(() => t.time), m = meeting();
  const relay: Relay = async (job) => (job === 'understand' && reads ? { ok: true, out: { acts: [reads], unsure: 'none' } } : { ok: false, why: 'offline' });
  const make = async () => {
    const d = { cut: false } as { e: Host; cut: boolean; go(): Promise<void> }, kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } };
    d.e = createEngine({ clock: () => { t.time += 1000; return t.time; }, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay });
    const v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); }) });
    d.go = async () => { await v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 5); }); }; return { d, v };
  };
  const a = await make(), b = await make(); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown();
  const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), b.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]);
  const meet = async () => { a.d.cut = b.d.cut = false; for (let i = 0; i < 4; i++) for (const x of [a.d, b.d]) await x.go(); assert.equal(a.d.e.store.face(), b.d.e.store.face(), 'the same records on both'); };
  /** Said, and every question answered with the way that says yes. */
  const say = async (d: Host, text: string, act?: Act): Promise<string> => { reads = act; let r = await d.say(text); for (let i = 0; i < 3 && r.question; i++) { const o = r.question.options, key = (o.find((x) => /^yes/i.test(x.label)) ?? o[0]).key; assert.ok((await d.run({ do: 'choose', turn: r.id, key })).ok); r = await d.once('turn', { id: r.id }) as typeof r; } assert.equal(r.state, 'done', `${text}: ${r.line}`); return replyOf(d.store.get(r.id) as never)!.change!; };
  await a.d.e.run({ do: 'connect', source: 'model', on: true }); await meet(); return { a: a.d, b: b.d, meet, say, cut() { a.d.cut = b.d.cut = true; } };
}
const pill = (d: Host): Rule[] => d.store.things('rhythm').filter((r) => r.name === 'Metformin' && r.state !== 'dropped').map((r) => r.rule!);
/** The hours at which it rings, for eight days from tomorrow. */
const rings = (d: Host): string => d.store.between('2026-12-18', '2026-12-25').filter((h) => h.slot && h.state === 'planned' && h.effects.some((e) => e.unit === 'dose')).map((h) => `${h.when.day.slice(8)} ${h.when.start!.slice(11)}`).join(', ');
test('in sentences: the days of a medicine and its hour, its last day and its hour, on two devices that had not met', async () => {
  const ROWS: [string, string, string][] = [
    ['Take Metformin only on Mondays and Thursdays at 8 pm', 'Move Metformin to 9 pm', '21 21:00, 24 21:00'],
    ['Stop Metformin after Saturday', 'Move Metformin to 9 pm every day', '18 21:00, 19 21:00'],
    ['Move Metformin to 9 pm', 'Stop Metformin after Saturday', '18 21:00, 19 21:00'],
  ];
  for (const [first, then, want] of ROWS) for (const turn of [false, true]) {
    const p = await pair(), [x, y] = turn ? [p.b, p.a] : [p.a, p.b]; await p.say(p.a.e, 'Take Metformin every day at 8 pm'); await p.meet(); assert.equal(pill(p.b.e).length, 1); p.cut();
    await p.say(x.e, first); await p.say(y.e, then); await p.meet(); for (const d of [p.a, p.b]) assert.equal(rings(d.e), want, `${first} / ${then}`);
  }
});
test('in sentences: who owes it on one device and how much on the other, and an Undo of the later one leaves the earlier', async () => {
  const A = (d: Act['do'], m: Partial<Act>): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
  const kiran = A('lend', { who: 'Kiran', amount: '500' }), arjun: [string, Act] = ['No, it was Arjun', A('correct', { who: 'Arjun' })], more: [string, Act] = ['No, 600', A('correct', { amount: '600' })];
  const owes = (d: Host) => [...d.store.haps()].flatMap((h) => h.effects.filter((e) => e.kind === 'moves' && e.n! > 0).map((e) => `${d.store.find(d.store.find(e.thing)?.about)?.name} ${e.n! / 100}`)).join();
  for (const who of [true, false]) {
    const p = await pair(); await p.say(p.a.e, 'Lent Kiran 500', kiran); await p.meet(); assert.equal(owes(p.b.e), 'Kiran 500'); p.cut(); const [first, then] = who ? [arjun, more] : [more, arjun];
    await p.say(p.a.e, ...first); const at = await p.say(p.b.e, ...then); await p.meet(); for (const d of [p.a, p.b]) assert.equal(owes(d.e), 'Arjun 600');
    p.b.e.change(() => { const u = run(p.b.e.ctx(), { do: 'undo', change: at }); assert.ok(u.ok); assert.equal(u.line, undefined); assert.equal(owes(p.b.e), who ? 'Arjun 500' : 'Kiran 600', 'in the same breath'); }); await p.meet(); assert.equal(owes(p.a.e), who ? 'Arjun 500' : 'Kiran 600');
  }
});
const MONDAYS = 'Take Metformin only on Mondays and Thursdays at 8 pm', DAILY = 'Take Metformin every day at 9 pm', hours = (d: Host) => pill(d).map((r) => `${r.freq} ${r.at}`).join();
test('in sentences: "every day" or an hour that was said last holds, also where it was so before', async () => {
  for (const [first, then, want] of [[MONDAYS, DAILY, 'day 21:00'], ['Move Metformin to 9 pm', MONDAYS, 'week 20:00']]) {
    const p = await pair(); await p.say(p.a.e, 'Take Metformin every day at 8 pm'); await p.meet(); p.cut(); await p.say(p.a.e, first); await p.say(p.b.e, then); await p.meet(); for (const d of [p.a, p.b]) assert.equal(hours(d.e), want, then);
  }
});
test('in sentences: forgetting a sentence changes no medicine', async () => {
  for (const which of [0, 1]) for (const [first, then, want] of [[MONDAYS, DAILY, 'day 21:00'], [MONDAYS, 'Move Metformin to 9 pm', 'week 21:00']]) {
    const p = await pair(); await p.say(p.a.e, 'Take Metformin every day at 8 pm'); await p.meet(); p.cut(); await p.say(p.a.e, first); await p.say(p.b.e, then); await p.meet(); assert.equal(hours(p.a.e), want);
    const said = [...p.b.e.store.haps()].find((h) => h.act === 'said' && h.text === [first, then][which])!; assert.ok((await p.b.e.run({ do: 'forget', id: said.id })).ok); await p.meet(); for (const d of [p.a, p.b]) assert.equal(hours(d.e), want, `${then}, and number ${which} forgotten`);
  }
});
test('in sentences: the earlier one is taken back first and then the later: nothing of either is left, and nothing untrue is said', async () => {
  const p = await pair(); await p.say(p.a.e, 'Take Metformin every day at 8 pm'); await p.meet(); p.cut(); const one = await p.say(p.a.e, 'Take Metformin only on Mondays and Thursdays at 8 pm'), two = await p.say(p.b.e, 'Move Metformin to 9 pm'); await p.meet();
  for (const [change, at] of [[one, '21:00'], [two, '20:00']]) { const u = await p.a.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined); await p.meet(); for (const d of [p.a, p.b]) assert.deepEqual(pill(d.e).map((r) => [r.freq, r.at]), [['day', at]]); }
});
test('in sentences: the earlier word about a payment is taken back first, and nothing untrue is said', async () => {
  const A = (m: Partial<Act>): Act => ({ do: 'correct', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), p = await pair(), owes = (d: Host) => [...d.store.haps()].flatMap((h) => h.effects.filter((e) => e.kind === 'moves' && e.n! > 0).map((e) => `${d.store.find(d.store.find(e.thing)?.about)?.name} ${e.n! / 100}`)).join();
  await p.say(p.a.e, 'Lent Kiran 500', A({ do: 'lend', who: 'Kiran', amount: '500' })); await p.meet(); p.cut(); const one = await p.say(p.a.e, 'No, it was Arjun', A({ who: 'Arjun' })), two = await p.say(p.b.e, 'No, 600', A({ amount: '600' })); await p.meet();
  for (const [change, want] of [[one, 'Kiran 600'], [two, 'Kiran 500']]) { const u = await p.a.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined); await p.meet(); for (const d of [p.a, p.b]) assert.equal(owes(d.e), want); }
  // With the sum said once more, the first one is also written down as what the payment came from.
  const q = await pair(); await q.say(q.a.e, 'Lent Kiran 500', A({ do: 'lend', who: 'Kiran', amount: '500' })); await q.meet(); q.cut(); const who = await q.say(q.a.e, 'No, I lent the 500 to Arjun', A({ who: 'Arjun', amount: '500' })), sum = await q.say(q.b.e, 'No, 600', A({ amount: '600' })); await q.meet();
  for (const [change, want] of [[who, 'Kiran 600'], [sum, 'Kiran 500']]) { const u = await q.a.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined); await q.meet(); for (const d of [q.a, q.b]) assert.equal(owes(d.e), want); }
});
/** Money for a plan, by its day and its sum: the two parts that two devices put right apart from each other. */
const site = async (p: Awaited<ReturnType<typeof pair>>) => { p.a.e.change(() => p.a.e.store.commit(p.a.e.ctx().w.me, [{ id: 'site', role: 'project', name: 'Website', by: p.a.e.ctx().w.me, via: 'said' }])); await p.meet(); await p.say(p.a.e, 'Spent 500 on the website', { ...WORD, do: 'spend', what: 'website', amount: '500' }); await p.meet(); };
const WORD: Act = { do: 'correct', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, went = (d: Host) => d.store.touching('site').filter((h) => h.state === 'done').map((h) => `${h.when.day.slice(8)} ${h.effects.find((e) => e.kind === 'serves')!.n! / 100}`).join();
test('in sentences: its day on one device and how much on the other, and an Undo of the later one leaves the earlier', async () => {
  const day: [string, Act] = ['No, it was yesterday', { ...WORD, day: 'yesterday' }], more: [string, Act] = ['No, 600', { ...WORD, amount: '600' }];
  for (const first of [true, false]) {
    const p = await pair(); await site(p); assert.equal(went(p.b.e), '17 500'); p.cut(); const [x, y] = first ? [day, more] : [more, day];
    await p.say(p.a.e, ...x); const at = await p.say(p.b.e, ...y); await p.meet(); for (const d of [p.a, p.b]) assert.equal(went(d.e), '16 600');
    p.b.e.change(() => { const u = run(p.b.e.ctx(), { do: 'undo', change: at }); assert.ok(u.ok); assert.equal(u.line, undefined); assert.equal(went(p.b.e), first ? '16 500' : '17 600', 'in the same breath'); }); await p.meet(); assert.equal(went(p.a.e), first ? '16 500' : '17 600');
  }
});
test('in sentences: after an Undo the part of the other device is there in the same breath, and not only when they meet again', async () => {
  const p = await pair(); await p.say(p.a.e, 'Take Metformin every day at 8 pm'); await p.meet(); p.cut(); await p.say(p.a.e, 'Take Metformin only on Mondays and Thursdays at 8 pm'); const hour = await p.say(p.b.e, 'Move Metformin to 9 pm'); await p.meet(); assert.equal(rings(p.b.e), '21 21:00, 24 21:00');
  p.b.e.change(() => { const u = run(p.b.e.ctx(), { do: 'undo', change: hour }); assert.ok(u.ok); assert.equal(rings(p.b.e), '21 20:00, 24 20:00', 'the days of the other device stand at once'); }); await p.meet(); assert.equal(rings(p.a.e), '21 20:00, 24 20:00');
});
test('in sentences: the earlier word about money for a plan is taken back first, and nothing untrue is said', async () => {
  const p = await pair(); await site(p); p.cut(); const one = await p.say(p.a.e, 'No, it was yesterday', { ...WORD, day: 'yesterday' }), two = await p.say(p.b.e, 'No, 600', { ...WORD, amount: '600' }); await p.meet();
  for (const [change, want] of [[one, '17 600'], [two, '17 500']]) { const u = await p.a.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined); await p.meet(); for (const d of [p.a, p.b]) assert.equal(went(d.e), want); }
  // With the sum said once more, the first one is also written down as what the entry came from.
  const q = await pair(); await site(q); q.cut(); const both = await q.say(q.a.e, 'No, it was 500 yesterday', { ...WORD, day: 'yesterday', amount: '500' }), sum = await q.say(q.b.e, 'No, 600', { ...WORD, amount: '600' }); await q.meet();
  for (const [change, want] of [[both, '17 600'], [sum, '17 500']]) { const u = await q.a.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined); await q.meet(); for (const d of [q.a, q.b]) assert.equal(went(d.e), want); }
});
