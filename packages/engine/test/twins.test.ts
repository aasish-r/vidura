// One sentence that two devices worked on before they had met (issue 58). When they meet there is one answer, and only what that answer made.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds, type Transport } from '@vidura/sync';
import * as fc from 'fast-check';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { type Says, signed } from './hears.ts';
import { meeting } from './meeting.ts';

const A = (d: Says['do'], m: Says = {}): Says => ({ do: d, ...m }), PILL = { name: 'Thyronorm', every: 'day' as const };
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
interface Dev { e: Host; acts: Says[] | undefined; asks?: string; cut: boolean; dead?: boolean; asked: number; skew: number; gate: Promise<void> | undefined; go(): Promise<void> }
/** `dead`: the server is there and never answers. */
const slow = (d: Dev, t: Transport): Transport => new Proxy(t, { get: (x, k) => { const f = (x as never)[k] as unknown; return typeof f !== 'function' ? f : (...a: unknown[]) => (d.dead ? new Promise(() => {}) : (f as (...a: unknown[]) => unknown).apply(x, a)); }, apply: (x, self, a) => (d.dead ? new Promise(() => {}) : Reflect.apply(x as never, self, a)) });
/** Two devices of one person with a server between them. `acts`: how this one's model reads the next sentence; none: it does not answer. `asks`: what it asks beside them. `cut`: no way to the server. */
async function pair(): Promise<{ a: Dev; b: Dev; meet(): Promise<void>; t: { time: number } }> {
  const t = { time: Date.UTC(2026, 11, 17, 11, 12) }, server = new MemoryServer(() => t.time), m = meeting();
  const make = async () => {
    const d = { acts: undefined, cut: false } as unknown as Dev, relay: Relay = async (job, input) => { const { acts } = d; d.asked = (d.asked ?? 0) + 1; if (d.gate) await d.gate; return job === 'act' && acts ? { ok: true, out: { acts: signed(acts, input), sure: !d.asks, ...(d.asks ? { ask: d.asks, options: ['400', '40'] } : {}) } } : { ok: false, why: 'offline' }; };
    d.e = createEngine({ clock: () => { t.time += 1000; return t.time + (d.skew ?? 0); }, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay });
    const v = await d.e.vault({ seeds: wallet(), host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: slow(d, server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); })) });
    d.go = async () => { await v.go(); await d.e.idle(); }; return { d, v };
  };
  const a = await make(), b = await make(); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown();
  const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), b.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]);
  const meet = async () => { a.d.cut = b.d.cut = false; for (let i = 0; i < 3; i++) for (const x of [a.d, b.d]) await x.go(); assert.equal(a.d.e.store.face(), b.d.e.store.face(), 'the same records on both'); };
  await a.d.e.run({ do: 'connect', source: 'model', on: true }); await meet(); return { a: a.d, b: b.d, meet, t };
}
type Pair = Awaited<ReturnType<typeof pair>>;
const made = (d: Dev, id = 'one') => d.e.store.witnessedBy(id).filter((r) => r.id !== id && !r.gone), kinds = (d: Dev, id?: string) => made(d, id).map((r) => (isThing(r) ? r.role : r.act)).sort();
const paid = (d: Dev, id?: string) => made(d, id).flatMap((r) => (isThing(r) ? [] : [r.effects.reduce((n, e) => (e.kind === 'moves' && e.n! > 0 ? n + e.n! : n), 0) / 100])).filter((n) => n > 0).sort((x, y) => x - y);
/** When it rings for the medicines, every day of a week. */
const rings = (d: Dev) => { const c = d.e.ctx(), days = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 18 + i)).toISOString().slice(0, 10)); return days.map((x) => d.e.store.between(x, x).filter((h) => h.slot && h.state === 'planned' && h.when.start && h.effects.some((e) => e.unit === 'dose') && c).map((h) => h.when.start!.slice(11)).sort().join()); };
const reply = (d: Dev, id = 'one') => replyOf(d.e.store.get(id) as never)!;
let n = 0;
/** Said on A while nobody can read it, known to both, and then read by each without the other. The later one's answer is B's unless `first`. */
async function apart(p: Pair, text: string, a: Says[], b: Says[], first: 'a' | 'b' = 'a'): Promise<string> {
  const id = `said${++n}`; p.a.acts = p.b.acts = undefined; await p.a.e.say(text, undefined, undefined, id); await p.meet(); p.a.cut = p.b.cut = true; p.t.time += 90 * 60_000;
  for (const [d, acts] of first === 'a' ? [[p.a, a], [p.b, b]] as const : [[p.b, b], [p.a, a]] as const) { d.acts = acts; d.e.tick(); await d.e.idle(); d.acts = undefined; assert.equal(reply(d, id).waits, undefined, 'each has read it by itself'); }
  return id;
}

test('the same sentence, read the same on both: every record once, and one Undo takes all of it back on both', async () => {
  const p = await pair();
  const rows: [string, Says[]][] = [
    ['Gave the plumber 400 for fixing the tap', [A('spend', { what: 'plumber for fixing the tap', sum: '400' })]], ['Lent Kiran 2,000 till payday', [A('lend', { who: 'Kiran', sum: '2000' })]], ['Buy milk tomorrow', [A('task', { what: 'buy milk', day: '2026-12-18' })]],
    ['Dinner with Asha on Saturday at 8', [A('event', { what: 'dinner with Asha', who: 'Asha', day: '2026-12-19', time: '20:00' })]], ['400 for milk and 90 for bread', [A('spend', { what: 'milk', sum: '400' }), A('spend', { what: 'bread', sum: '90' })]], ['two times fifty for tea', [A('spend', { what: 'tea', sum: '50' }), A('spend', { what: 'tea', sum: '50' })]], ['Amma is allergic to nuts', [A('remember', { what: 'Amma is allergic to nuts', who: 'Amma' })]], ['Save 5,000 a month for Goa', [A('goal', { what: 'Goa', sum: '5000', every: 'month' })]],
  ];
  for (const [text, acts] of rows) {
    const id = await apart(p, text, acts, acts), alone = kinds(p.a, id), before = [p.a, p.b].map((d) => made(d, id).map((r) => r.id).sort().join()); assert.ok(alone.length, text); assert.equal(before[0], before[1], `${text}: the same ids`); await p.meet();
    for (const d of [p.a, p.b]) { assert.deepEqual(kinds(d, id), alone, text); assert.equal(reply(d, id).state, 'done', text); for (const r of made(d, id)) assert.deepEqual([...d.e.store.versions(r.id, 'name'), ...d.e.store.versions(r.id, 'text')].filter((v) => v.v !== (r as { name?: string; text?: string }).name && v.v !== r.text), [], text); }
    const u = await p.a.e.run({ do: 'undo', change: reply(p.a, id).change! }); assert.ok(u.ok, text); await p.meet(); for (const d of [p.a, p.b]) assert.deepEqual(kinds(d, id), [], `${text}: taken back`);
  }
});
const tap = (d: Dev, id: string, key: string) => d.e.run({ do: 'choose', turn: id, key });
/** A tablet of Sundays at six in the evening, and "every day", with milk in the same sentence. The milk is filed at once; whether it is every day is asked, on both. */
async function asked(p: Pair, alone = false): Promise<string> {
  const id = `pill${++n}`; p.b.acts = undefined; p.a.acts = [A('task', { medicine: 'yes', name: 'Thyronorm', every: 'week', on: [0], times: ['18:00'] })]; await p.a.e.say('Thyronorm on Sundays at six in the evening', undefined, undefined, `week${n}`);
  p.a.acts = [...(alone ? [] : [A('task', { what: 'Buy milk' })]), A('task', { medicine: 'yes', ...PILL, times: ['18:00'] })]; await p.a.e.say('Buy milk, and Thyronorm every day at six in the evening', undefined, undefined, id); p.a.acts = undefined; assert.deepEqual(reply(p.a, id).question?.options.map((o) => o.key), ['daily', 'leave']); await p.meet(); p.a.cut = p.b.cut = true; return id;
}
/** On how many days of the week it rings: one or seven, and never twice on one. */
const often = (d: Dev) => { const all = rings(d).filter(Boolean); assert.ok(all.every((x) => x === '18:00'), all.join()); return all.length; }, milk = (d: Dev) => [...d.e.store.things('task')].filter((t) => t.state === 'open').map((t) => t.name);
test('one question about a tablet is tapped on two devices: the later tap stands on both, it never rings twice, and the milk of that sentence stays', async () => {
  for (const [first, then] of [['daily', 'daily'], ['daily', 'leave'], ['leave', 'daily']] as const) for (const who of ['a', 'b'] as const) {
    const p = await pair(), id = await asked(p), one = p[who], two = p[who === 'a' ? 'b' : 'a'], why = `${first}, then ${then}, ${who}`; assert.ok((await tap(one, id, first)).ok, why); p.t.time += 60_000; assert.ok((await tap(two, id, then)).ok, why); assert.equal(often(two), then === 'daily' ? 7 : 1, why);
    await p.meet(); for (const d of [p.a, p.b]) { assert.equal(often(d), then === 'daily' ? 7 : 1, why); assert.deepEqual(milk(d), ['Buy milk'], why); }
  }
});
test('the question is tapped and taken back on one device, and later it is tapped on the other: it rings as the later one says, on both (#190)', async () => {
  for (const who of ['a', 'b'] as const) for (const last of ['tap', 'undo'] as const) for (const alone of [false, true]) {
    const p = await pair(), id = await asked(p, alone), one = p[who], two = p[who === 'a' ? 'b' : 'a'], why = `taken back on ${who}, the ${last} comes last`; assert.ok((await tap(one, id, 'daily')).ok);
    const undo = async () => { assert.ok((await one.e.run({ do: 'undo', change: reply(one, id).change! })).ok, why); assert.equal(often(one), 1, why); }, taps = async () => { assert.ok((await tap(two, id, 'daily')).ok, why); };
    for (const x of last === 'tap' ? [undo, taps] : [taps, undo]) { p.t.time += 60_000; await x(); } await p.meet();
    for (const d of [p.a, p.b]) { if (last === 'tap') assert.equal(often(d), 7, why); assert.deepEqual(milk(d), alone ? [] : ['Buy milk'], why); } assert.equal(often(p.a), often(p.b), why);
  }
});
test('an answer is tapped and taken back on one device, and later another answer is tapped on the other: that one stands, on both (#190)', async () => {
  for (const [first, then] of [['part', 'apart'], ['apart', 'part']] as const) for (const who of ['a', 'b'] as const) {
    const p = await pair(), id = `bill${++n}`, one = p[who], two = p[who === 'a' ? 'b' : 'a'], why = `${first}, then ${then}, ${who}`, owed = (d: Dev) => JSON.stringify([...d.e.store.haps()].filter((h) => h.act !== 'said' && h.state === 'done').map((h) => h.effects.map((x) => [x.kind, x.unit, x.n])).sort());
    p.a.acts = [A('spend', { what: 'Lunch', sum: '600' }), A('lend', { who: 'Kiran', sum: '200' })]; await p.a.e.say('Lunch 600, Kiran owes me 200', undefined, undefined, id); p.a.acts = undefined; assert.deepEqual(reply(p.a, id).question?.options.map((o) => o.key), ['part', 'apart']); await p.meet(); p.a.cut = p.b.cut = true;
    assert.ok((await tap(one, id, first)).ok, why); p.t.time += 60_000; assert.ok((await one.e.run({ do: 'undo', change: reply(one, id).change! })).ok, why); p.t.time += 60_000; assert.ok((await tap(two, id, then)).ok, why); const want = owed(two); await p.meet(); for (const d of [p.a, p.b]) assert.equal(owed(d), want, why);
  }
});
test('a tap that is taken back and put back again rings as it says, on both, and the milk is not touched', async () => {
  const p = await pair(), id = await asked(p), { a, b } = p; await p.meet(); assert.ok((await tap(a, id, 'daily')).ok); await p.meet(); const u = await b.e.run({ do: 'undo', change: reply(b, id).change! }); assert.ok(u.ok); await p.meet(); for (const d of [a, b]) assert.equal(often(d), 1);
  assert.ok((await a.e.run({ do: 'undo', change: u.change! })).ok); await p.meet(); for (const d of [a, b]) { assert.equal(often(d), 7); assert.deepEqual(milk(d), ['Buy milk']); }
});
test('dice for the question: taps on two devices, whenever they meet, and both ring alike, never twice, and every day where "Every day" was tapped last', async () => {
  const step = fc.constantFrom('a daily', 'b daily', 'a leave', 'b leave', 'a syncs', 'b syncs', 'a undoes', 'b undoes');
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 2, maxLength: 9 }), fc.constantFrom(0, 3_600_000, -3_600_000), async (steps, skew) => {
    const p = await pair(), id = await asked(p); p.b.skew = skew; let daily = false;
    for (const s of steps) {
      const d = s.startsWith('a') ? p.a : p.b, what = s.slice(2); p.t.time += 30_000; if (what === 'syncs') { d.cut = false; await d.go(); d.cut = true; } else if (what === 'undoes') { const { change } = reply(d, id); if (change && !d.e.store.undone(change) && (await d.e.run({ do: 'undo', change })).ok) daily = false; }
      else if ((await tap(d, id, what)).ok) daily = what === 'daily';
    }
    await p.meet(); p.b.skew = 0; const why = JSON.stringify({ steps, skew, reply: reply(p.a, id) }); assert.equal(often(p.a), often(p.b), why); assert.ok([1, 7].includes(often(p.a)), why); if (daily && !skew) assert.equal(often(p.a), 7, `"Every day" was tapped last: ${why}`);
  }), { numRuns: Number(process.env.RUNS ?? 25) });
});
test('two devices read another sum: one stands, and the other is asked about with one tap for each way', async () => {
  const spend = (what: string, sum: string) => A('spend', { what, sum }), p = await pair(), CASES: [Says[], Says[], string[], Record<string, number[]>][] = [
    [[spend('rent', '400')], [spend('rent', '4000')], ['stands', 'other', 'both'], { stands: [4000], other: [400], both: [400, 4000] }],
    [[spend('milk', '400'), spend('bread', '90')], [spend('bread', '90')], ['stands', 'other'], { stands: [90], other: [90, 400] }],
    [[spend('rent', '400')], [A('task', { what: 'pay the rent' })], ['other', 'stands'], { stands: [], other: [400] }],
  ];
  for (const [a, b, keys, ends] of CASES) for (const key of keys) {
    const id = await apart(p, 'the things of today, 400 and 90 and 4,000 it was', a, b), stood = paid(p.b, id); await p.meet();
    for (const d of [p.a, p.b]) { assert.deepEqual(paid(d, id), stood, 'only one of the two counts'); const t = await d.e.once('turn', { id }); assert.equal(t.state, 'asking'); assert.deepEqual(t.question!.options.map((o) => o.key), keys); assert.match(t.question!.text, /₹/); }
    assert.ok((await p.a.e.run({ do: 'choose', turn: id, key })).ok); await p.meet(); for (const d of [p.a, p.b]) { assert.deepEqual(paid(d, id), ends[key], `${key}`); assert.equal(reply(d, id).state, 'done', 'and it is not asked again'); }
  }
});
test('taken back on one before it had heard of the other: nothing of the sentence is left on either', async () => {
  const p = await pair(); for (const who of ['a', 'b'] as const) { const pay = [A('spend', { what: 'rent', sum: '400' })], id = await apart(p, 'the rent thing, 400 it was', pay, pay); assert.ok((await p[who].e.run({ do: 'undo', change: reply(p[who], id).change! })).ok); await p.meet(); for (const d of [p.a, p.b]) { assert.deepEqual(paid(d, id), []); assert.notEqual(reply(d, id).state, 'asking'); } }
});
test('an answer gives way to nothing: one device has read it, and the other, later, still waits or asks', async () => {
  const p = await pair(), pay = [A('spend', { what: 'rent', sum: '400' })]; p.b.asks = 'Was it 400 or 40?';
  const id = await apart(p, 'the rent thing, 400 it was', pay, []); assert.equal(reply(p.b, id).state, 'asking'); await p.meet(); for (const d of [p.a, p.b]) { assert.equal(reply(d, id).state, 'done'); assert.deepEqual(paid(d, id), [400]); }
});
test('one device takes off what was filed for the time being, and the other, later, confirms it: it is on record on both', async () => {
  for (const first of ['a', 'b'] as const) { const p = await pair(), words = [A('words', { what: 'the day' })], pay = [A('spend', { what: 'lunch', sum: '400' })], id = await apart(p, ALREADY, first === 'a' ? words : pay, first === 'a' ? pay : words, first); assert.deepEqual([paid(p[first], id), paid(p[first === 'a' ? 'b' : 'a'], id)], [[], [400]]); await p.meet(); for (const d of [p.a, p.b]) assert.deepEqual(paid(d, id), [400]); }
});
test('somebody has worked on what the other device made: that is not taken from them', async () => {
  const p = await pair(), id = await apart(p, 'the bank thing', [A('task', { what: 'call the bank' })], [A('note', { what: 'the bank thing' })]), t = made(p.a, id).find((r) => isThing(r) && r.role === 'task')!; assert.ok((await p.a.e.run({ do: 'tick', id: t.id, done: true })).ok); await p.meet(); for (const d of [p.a, p.b]) assert.ok(d.e.store.get(t.id));
});
test('what is forgotten leaves an id that says nothing about it, and the other device cannot bring it back', async () => {
  const p = await pair(), pay = [A('spend', { what: 'rent', sum: '400' })], id = await apart(p, 'the rent thing, 400 it was', pay, pay), one = made(p.a, id)[0]; assert.match(one.id, /^[0-9a-v]{16}$/); assert.ok((await p.a.e.run({ do: 'forget', id: one.id })).ok); await p.meet(); for (const d of [p.a, p.b]) assert.equal(d.e.store.get(one.id), undefined);
});
test('a question answered with a tap on both, each another way: the later tap stands, whole', async () => {
  for (const [one, two, want] of [['stands', 'other', [400]], ['other', 'stands', [90]], ['both', 'both', [90, 400]]] as const) {
    const p = await pair(), id = await apart(p, 'the things, 400 and 90 it was', [A('spend', { what: 'rent', sum: '400' })], [A('spend', { what: 'tea', sum: '90' })]); await p.meet(); p.a.cut = p.b.cut = true;
    assert.ok((await p.a.e.run({ do: 'choose', turn: id, key: one })).ok); p.t.time += 60_000; assert.ok((await p.b.e.run({ do: 'choose', turn: id, key: two })).ok); await p.meet(); for (const d of [p.a, p.b]) assert.deepEqual(paid(d, id), want, `${one}, then ${two}`);
  }
});
test('a choice taken on both: one plan, and the price once', async () => {
  const p = await pair(), film = A('choice', { what: 'film with Asha', who: 'Asha', day: '2026-12-17', time: '19:30', sum: '600' }), SAID = 'Should I go to the film with Asha tonight at 7:30? 600'; p.a.acts = [film]; const c = await p.a.e.say(SAID, undefined, undefined, 'film'); assert.equal(c.state, 'choosing'); await p.meet(); p.a.cut = p.b.cut = true;
  for (const d of [p.a, p.b]) assert.ok((await d.e.run({ do: 'choose', turn: 'film', key: 'yes' })).ok); await p.meet(); for (const d of [p.a, p.b]) { assert.deepEqual(paid(d, 'film'), [600]); assert.equal(kinds(d, 'film').filter((k) => k === 'do').length, 1); }
  assert.ok((await p.a.e.run({ do: 'undo', change: reply(p.a, 'film').change! })).ok); await p.meet(); for (const d of [p.a, p.b]) assert.deepEqual(kinds(d, 'film'), []);
  // One of them says yes and the other, later, no: the later one stands, and nothing is asked, because both were a person's own word.
  p.a.acts = [film]; await p.a.e.say(SAID, undefined, undefined, 'again'); await p.meet(); p.a.cut = p.b.cut = true; assert.ok((await p.a.e.run({ do: 'choose', turn: 'again', key: 'yes' })).ok); assert.ok((await p.b.e.run({ do: 'choose', turn: 'again', key: 'no' })).ok); await p.meet();
  for (const d of [p.a, p.b]) { assert.deepEqual(paid(d, 'again'), []); assert.equal(reply(d, 'again').state, 'done'); }
});
test('a device that wakes up hears what the other has done before it reads: no second reading, and nothing leaves twice', async () => {
  const p = await pair(), pay = [A('spend', { what: 'rent', sum: '400' })]; await p.a.e.say('the rent thing, 400 it was', undefined, undefined, 'one'); await p.meet(); p.b.cut = true; p.t.time += 90 * 60_000; p.a.acts = pay; p.a.e.tick(); await p.a.e.idle(); await p.a.go(); assert.deepEqual(paid(p.a), [400]);
  p.b.cut = false; p.b.acts = pay; const before = p.b.asked; p.b.e.tick(); await p.b.e.idle(); assert.equal(p.b.asked, before, 'it did not ask a model again'); assert.deepEqual(paid(p.b), [400]);
});
test('a server that never answers holds nobody up for longer than three seconds', async () => {
  // waits: for a server that never answers, three seconds
  const p = await pair(); await p.b.e.say('the rent thing, 400 it was', undefined, undefined, 'one'); await p.meet(); p.t.time += 90 * 60_000; p.b.dead = true; p.b.acts = [A('spend', { what: 'rent', sum: '400' })]; const from = performance.now(); p.b.e.tick(); await p.b.e.idle(); const took = performance.now() - from; assert.deepEqual(paid(p.b), [400]); assert.ok(took > 2500 && took < 8000, `${took} ms`); p.b.dead = false;
});
test('the answer to "which is right" is taken back, and the device looks at the sentence once more: nothing of it is on record, on either (#87)', async () => {
  const bread = [A('spend', { what: 'bread', sum: '90' })], rent = [A('spend', { what: 'rent', sum: '400' })], milk = [A('task', { what: 'buy milk' })];
  for (const [mine, theirs, keys] of [[rent, bread, ['stands', 'other', 'both']], [milk, rent, ['stands', 'other']]] as const) for (const key of keys) for (const who of ['a', 'b'] as const) {
    const p = await pair(), { a, b } = p, id = `once${++n}`, why = `${mine[0].what}, ${key}, taken back on ${who}`; a.acts = b.acts = undefined; await a.e.say(LATER, undefined, undefined, id); await p.meet(); a.cut = b.cut = true; p.t.time += 90 * 60_000;
    const reads = async (d: Dev, acts: Says[]) => { d.acts = acts; d.e.tick(); await d.e.idle(); d.acts = undefined; }, syncs = async (d: Dev) => { d.cut = false; await d.go(); d.cut = true; };
    await reads(b, theirs); await syncs(b); await reads(a, mine); await syncs(a); assert.ok((await tap(a, id, key)).ok, why); if (who === 'b') await p.meet(); const d = p[who], { change } = reply(d, id), done = await d.e.run({ do: 'undo', change: change! }); assert.ok(done.ok, why);
    assert.deepEqual(kinds(d, id), [], why); await reads(a, mine); await p.meet(); for (const x of [a, b]) { assert.deepEqual(kinds(x, id), [], why); assert.equal(reply(x, id).state, 'done', why); }
  }
});
test('taken back on one device, and later its rent is chosen with a tap on the other, which had not heard of it: the later word stands, on both', async () => {
  // The dice took it for a sentence that came back by itself (seed -191751431). It is the person's own tap, after the Undo.
  const rent = [A('spend', { what: 'rent', sum: '400' })], milk = [A('task', { what: 'buy milk' })], p = await pair(), { a, b } = p, id = `later${++n}`; a.acts = b.acts = undefined; await a.e.say(LATER, undefined, undefined, id); await p.meet(); a.cut = b.cut = true; p.t.time += 90 * 60_000;
  const reads = async (d: Dev, acts: Says[]) => { d.acts = acts; d.e.tick(); await d.e.idle(); d.acts = undefined; }, syncs = async (d: Dev) => { d.cut = false; await d.go(); d.cut = true; };
  await reads(b, rent); await reads(a, milk); await syncs(a); await syncs(b); const { change } = reply(a, id); assert.ok((await a.e.run({ do: 'undo', change: change! })).ok); assert.deepEqual(kinds(a, id), []);
  p.t.time += 60_000; const q = reply(b, id), o = q.question!.options.find((x) => !x.stands)!; assert.equal(q.state, 'asking'); assert.ok((await b.e.run({ do: 'choose', turn: id, key: o.key })).ok); assert.deepEqual(paid(b, id), [400]); await p.meet(); for (const d of [a, b]) assert.deepEqual(paid(d, id), [400]);
});
test('taken back on one device, and later its tablet is chosen with a tap on the other, which had not heard of it: it rings, on both (#190)', async () => {
  const rent = [A('spend', { what: 'rent', sum: '400' })], pill = [A('task', { medicine: 'yes', ...PILL, times: ['18:00'] })];
  for (const [last, when] of [['tap', 60_000], ['undo', 60_000]] as const) {
    const p = await pair(), { a, b } = p, id = `later${++n}`, why = `the ${last} comes last`; a.acts = b.acts = undefined; await a.e.say(LATER, undefined, undefined, id); await p.meet(); a.cut = b.cut = true; p.t.time += 90 * 60_000;
    const reads = async (d: Dev, acts: Says[]) => { d.acts = acts; d.e.tick(); await d.e.idle(); d.acts = undefined; }, syncs = async (d: Dev) => { d.cut = false; await d.go(); d.cut = true; };
    await reads(b, rent); await reads(a, pill); await syncs(a); await syncs(b); const q = reply(b, id); assert.equal(q.state, 'asking', why); assert.ok(q.question!.options.some((o) => o.key === 'stands'), why); assert.ok(rings(b).some(Boolean), why);
    const undo = async () => { assert.ok((await a.e.run({ do: 'undo', change: reply(a, id).change! })).ok, why); assert.ok(!rings(a).some(Boolean), why); }, taps = async () => { assert.ok((await tap(b, id, 'stands')).ok, why); };
    for (const x of last === 'tap' ? [undo, taps] : [taps, undo]) { p.t.time += when; await x(); } await p.meet();
    for (const d of [a, b]) assert.deepEqual([rings(d).every((x) => x === '18:00'), rings(d).some(Boolean)], [last === 'tap', last === 'tap'], why);
    if (last !== 'tap') continue;
    // And it can be taken back like any other, for good.
    p.t.time += 60_000; assert.ok((await b.e.run({ do: 'undo', change: reply(b, id).change! })).ok); await p.meet(); await p.meet(); for (const d of [a, b]) assert.ok(!rings(d).some(Boolean), 'taken back after it was chosen');
  }
});
test('dice: whatever two devices read, whenever they meet, one reading is on record and no more, and it rings at the hours of one', async () => {
  const pay = (sum: string, what = 'rent') => A('spend', { what, sum }), pill = (...times: string[]) => A('task', { medicine: 'yes', ...PILL, times: times as never });
  const POOL: Says[][] = [[pay('400')], [pay('90')], [pay('400'), pay('90', 'bread')], [pay('90', 'bread')], [A('lend', { who: 'Kiran', sum: '400' })], [pill('06:00')], [pill('18:00')], [pill('09:00', '18:00')], [A('task', { what: 'buy milk', day: '2026-12-18' })], [A('task', { what: 'buy milk' }), pay('90')], [A('note', { what: 'the day' })], [A('words', { what: 'the day' })], [pay('400'), pill('06:00')]];
  const step = fc.constantFrom('a reads', 'b reads', 'a reads while b arrives', 'b reads while a arrives', 'a syncs', 'b syncs', 'a undoes', 'b undoes', 'a taps', 'b taps'), what = fc.constantFrom(...POOL), shape = (d: Dev, id: string) => JSON.stringify([kinds(d, id).filter((k) => k !== 'line' && k !== 'person'), paid(d, id), rings(d)]);
  await fc.assert(fc.asyncProperty(what, what, fc.array(step, { minLength: 3, maxLength: 9 }), fc.constantFrom(0, 3_600_000, -3_600_000), fc.boolean(), fc.nat(2), async (one, two, steps, skew, alone, which) => {
    const p = await pair(), { a, b } = p, id = `dice${++n}`; b.skew = skew; a.acts = b.acts = undefined; await a.e.say(alone ? ALREADY : LATER, undefined, undefined, id); await p.meet(); a.cut = b.cut = true; p.t.time += 90 * 60_000;
    const empty = shape(a, id), shapes = new Set<string>(), sums: number[][] = []; let undone = false, tapped = false;
    const reads = async (d: Dev, acts: Says[], other?: Dev) => {
      if (!reply(d, id).waits) return; let go = () => {}; d.acts = acts; if (other) d.gate = new Promise((yes) => { go = yes; });
      d.e.tick(); if (other) { await new Promise((x) => { setImmediate(x); }); for (const x of [other, d]) { x.cut = false; const g = x === d ? d.e.wake() : other.go(); await (x === d ? Promise.race([g, new Promise((y) => { setTimeout(y, 30); })]) : g); x.cut = true; } d.gate = undefined; go(); }
      await d.e.idle(); d.acts = undefined; if (!reply(d, id).waits) { const own = await shapeAlone(acts, alone); shapes.add(own[0]); sums.push(own[1]); }
    };
    for (const s of steps) {
      if (s === 'a reads') await reads(a, one); else if (s === 'b reads') await reads(b, two); else if (s === 'a reads while b arrives') await reads(a, one, b); else if (s === 'b reads while a arrives') await reads(b, two, a);
      else if (s === 'a syncs' || s === 'b syncs') { const d = s[0] === 'a' ? a : b; d.cut = false; await d.go(); d.cut = true; } else if (s.endsWith('taps')) { const d = s[0] === 'a' ? a : b, q = reply(d, id), o = q.asked?.length && q.state === 'asking' ? q.question!.options : []; if (o.length && (await d.e.run({ do: 'choose', turn: id, key: o[which % o.length].key })).ok) { tapped = true; undone = false; } } else if (!alone) { const d = s[0] === 'a' ? a : b, { change } = reply(d, id); if (change && !d.e.store.undone(change) && (await d.e.run({ do: 'undo', change })).ok) undone = true; }
    }
    await p.meet(); b.skew = 0; const now = shape(a, id), why = JSON.stringify({ alone, which, steps, one: one.map((x) => [x.do, x.what, x.sum, x.times]), two: two.map((x) => [x.do, x.what, x.sum, x.times]), now, shapes: [...shapes], reply: reply(a, id) });
    assert.equal(shape(b, id), now, why); if (undone) assert.equal(now, empty, `taken back, and it is still there: ${why}`); else if (tapped) assert.ok([...sums, sums.flat(), [], [...new Set(sums.flat())]].some((x) => String([...x].sort((m, k) => m - k)) === String(paid(a, id))), `no answer to the question: ${why}`); else if (shapes.size) assert.ok(shapes.has(now), `no reading of either: ${why}`); else assert.equal(now, empty, why);
    if (!undone && !tapped && paid(a, id).length < Math.max(0, ...sums.map((x) => x.length))) assert.ok(reply(a, id).asked?.length, `a sum went without a word: ${why}`);
  }), { numRuns: Number(process.env.RUNS ?? 30) });
  /** What this reading makes on a device of its own. */
  async function shapeAlone(acts: Says[], already: boolean): Promise<[string, number[]]> { const k = JSON.stringify([acts, already]), had = ALONE.get(k); if (had) return had; const x = await pair(), i = 'alone'; x.a.acts = undefined; await x.a.e.say(already ? ALREADY : LATER, undefined, undefined, i); x.t.time += 90 * 60_000; x.a.acts = acts; x.a.e.tick(); await x.a.e.idle(); const out: [string, number[]] = [shape(x.a, i), paid(x.a, i)]; ALONE.set(k, out); return out; }
});
const ALONE = new Map<string, [string, number[]]>();
/** One that only a model can read, and one that the phone files for the time being and has read again. */
const LATER = 'the things: 400, 90, a tablet at 6 am, 9 or 6 pm', ALREADY = 'Lunch 400';
