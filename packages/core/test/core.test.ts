import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { days, dayOf, dow, instant, offset, span, wallAt, addDays, nightOf } from '../src/time.ts';
import { Store, type Change } from '../src/store.ts';
import { T, H, pay, meera, at, IST } from '../src/meera.ts';
import { greedy, search, starts, type Item, type Task } from '../src/plan.ts';
import { history, path, strokes } from '../src/lines.ts';
import { chooseLine, ideas, sizeOf } from '../src/coach-next.ts';
import { judge, type StepDay } from '../src/coach.ts';
import { sound, wrong, type Happening, type Thing } from '../src/schema.ts';

const ZONES = ['Asia/Kolkata', 'Europe/London', 'America/New_York', 'Australia/Lord_Howe', 'Asia/Kathmandu', 'Pacific/Apia'];
test('an offset that was worked out for a whole day is the zone\'s own, on every quarter of an hour around each change of the clocks', () => {
  const own = (z: string) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); return (t: number) => { const p = Object.fromEntries(f.formatToParts(t * 6e4).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 6e4 - t; }; };
  const from = Date.UTC(2025, 0, 1) / 6e4, to = Date.UTC(2028, 0, 1) / 6e4, D = 1440; let changes = 0;
  for (const z of [...ZONES, 'Africa/Casablanca', 'America/St_Johns', 'Pacific/Chatham']) { const at = own(z); let last = at(from);
    for (let t = from + D; t < to; t += D) { const now = at(t); if (now === last) continue; last = now; changes++; for (let q = t - 2 * D; q <= t + D; q += 15) assert.equal(offset(z, q + 7), at(q + 7), `${z} ${new Date(q * 6e4).toISOString()}`); } }
  assert.ok(changes > 30, `${changes} changes`); let n = 0; for (const z of Intl.supportedValuesOf('timeZone')) { const at = own(z); for (let i = 0; i < 12; i++) { const t = from + ((++n * 7_919_993) % (to - from)); assert.equal(offset(z, t), at(t), z); } }
});
// ---------- time
test('time: clock > instant > clock comes back, unless the clocks skipped it', async () => {
  await fc.assert(fc.property(fc.constantFrom(...ZONES), fc.integer({ min: 28_500_000, max: 31_500_000 }), (z, t) => { const w = wallAt(t, z), u = instant(w, z); assert.equal(wallAt(u, z), w); assert.ok(u <= t && t - u <= 60); }), { numRuns: 2000 });
});
test('time: a skipped hour goes forward, a repeated hour is the first one', () => {
  assert.equal(wallAt(instant('2027-03-28T01:30', 'Europe/London'), 'Europe/London'), '2027-03-28T02:30');
  assert.equal(offset('Europe/London', instant('2026-10-25T01:30', 'Europe/London')), 60);
  const [a, b] = span({ day: '2027-03-27', start: '2027-03-27T23:15', minutes: 450 }, 'Europe/London')!; assert.equal(b - a, 450); assert.equal(wallAt(b, 'Europe/London'), '2027-03-28T07:45');
});
test('time: a weekly call set in London moves on an Indian clock when London changes', () => {
  const on = (d: string) => wallAt(instant(`${d}T18:00`, 'Europe/London'), IST).slice(11); assert.equal(on('2027-03-21'), '23:30'); assert.equal(on('2027-03-28'), '22:30');
});
test('time: a day ends when you sleep, not at midnight', () => {
  const wakes = [{ t: instant('2026-12-17T06:30', IST), day: '2026-12-17' }];
  assert.equal(dayOf(instant('2026-12-18T01:40', IST), IST, wakes), '2026-12-17'); assert.equal(dayOf(instant('2026-12-18T01:40', IST), IST), '2026-12-17'); assert.equal(dayOf(instant('2026-12-18T04:10', IST), IST), '2026-12-18');
  assert.equal(dayOf(instant('2026-12-20T12:00', IST), IST, wakes), '2026-12-20', 'three days without sleep data do not become one long day');
  assert.deepEqual(['2026-12-18T00:30', '2026-12-18T03:59', '2026-12-18T04:00', '2026-12-18'].map(nightOf), ['2026-12-17', '2026-12-17', '2026-12-18', '2026-12-18']);
});
test('time: rules. Rent on the 31st is never lost; every second week keeps its beat', async () => {
  assert.deepEqual(days({ freq: 'month', monthDay: 31, from: '2026-12-31' }, '2027-01-01', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(days({ freq: 'week', every: 2, on: [2, 5], from: '2026-12-15' }, '2026-12-14', '2027-01-04'), ['2026-12-15', '2026-12-18', '2026-12-29', '2027-01-01']); assert.equal(dow('2026-12-17'), 4);
  await fc.assert(fc.property(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 60 }), fc.integer({ min: 1, max: 4 }), (a, n, e) => {   // any window sees the same days
    const r = { freq: 'week' as const, every: e, on: [1, 4], from: '2026-11-02' }, x = addDays('2026-11-02', a), y = addDays(x, n); assert.deepEqual(days(r, x, y), days(r, '2026-01-01', '2027-12-31').filter((d) => d >= x && d <= y)); }));
});

// ---------- store: sync and undo
const ids = ['a', 'b', 'c', 'd'], act = fc.record({ dev: fc.nat(2), what: fc.constantFrom('move', 'pay', 'name', 'forget', 'undo', 'bulk'), id: fc.constantFrom(...ids), n: fc.nat(500) });
function play(steps: { dev: number; what: string; id: string; n: number }[], seen = true) {
  let t = 1000; const S = [0, 1, 2].map((i) => new Store('d' + i, () => t += 1)), all: Change[] = [], base = S[0].commit('me', [T('account', 'line', 'A', { line: { unit: 'INR', shape: 'level', kind: 'account' } }), T('food', 'line', 'F', { line: { unit: 'INR', shape: 'sum' } }), ...ids.map((id) => H(at('2026-12-17', '10:00', 30), { id, text: id, effects: pay('account', 'food', 100) }))]);
  all.push(base); S[1].receive(base); S[2].receive(base);
  for (const x of steps) { const s = S[x.dev], r = s.recs.get(x.id) as Happening; let c: Change | undefined;
    if (x.what === 'move') c = s.commit('me', [{ ...r, when: at('2026-12-18', '10:00', x.n) }]); if (x.what === 'pay') c = s.commit('me', [{ ...r, effects: pay('account', 'food', x.n) }]);
    if (x.what === 'name') c = s.commit('me', [{ ...r, text: 'n' + x.n }]); if (x.what === 'forget') c = s.commit('me', [{ id: x.id, gone: true }]);
    if (x.what === 'bulk') c = s.commit('me', ids.map((i) => ({ ...(s.recs.get(i) as Happening), when: at('2026-12-19', '10:00', x.n), text: 'b' + x.n })));
    if (x.what === 'undo') { const mine = all.filter((q) => s.log.has(q.at) && q !== base); if (mine.length) c = s.undo(mine[x.n % mine.length].at, 'me').change; }
    if (c) { all.push(c); if (seen && x.n % 3 === 0) for (const o of S) o.receive(c); } }
  return { S, all };
}
test('sync: any order, any repeats, every device ends the same', async () => {
  await fc.assert(fc.property(fc.array(act, { maxLength: 30 }), fc.integer(), (steps, seed) => { const { S, all } = play(steps); const f = S.map((s, i) => { const o = all.map((c, k) => ({ c, k: Math.imul(k + 1, seed + i * 7919) % 997 })).sort((a, b) => a.k - b.k); for (const { c } of [...o, ...o.slice(0, 5)]) s.receive(JSON.parse(JSON.stringify(c)) as Change); return s.face(); }); assert.equal(f[0], f[1]); assert.equal(f[1], f[2]); }), { numRuns: 500 });
});
test('sync: money balances in every state any device can reach', async () => {
  await fc.assert(fc.property(fc.array(act, { maxLength: 30 }), (steps) => { const { S, all } = play(steps); for (const s of S) { for (const h of s.haps()) assert.deepEqual(wrong(h, s.get), []); for (const c of all) { s.receive(c); for (const h of s.haps()) assert.deepEqual(wrong(h, s.get), []); } } }), { numRuns: 200 });
});
test('undo: the last change always undoes exactly, and undoing everything newest first gives back the start', async () => {
  await fc.assert(fc.property(fc.array(act.map((x) => ({ ...x, dev: 0 })), { maxLength: 25 }), (steps) => { let t = 1000; const s = new Store('d', () => t++); s.commit('me', ids.map((id) => H(at('2026-12-17', '10:00', 30), { id, text: id })));
    const faces = [s.face()], done: string[] = []; for (const x of steps) { if (x.what === 'undo') continue; const r = s.recs.get(x.id) as Happening; const c = x.what === 'forget' ? s.commit('me', [{ id: x.id, gone: true }]) : s.commit('me', [{ ...r, text: 'n' + x.n, when: at('2026-12-18', '10:00', x.n) }]); if (!c.ops.length) continue; done.push(c.at); faces.push(s.face()); }
    for (let i = done.length - 1; i >= 0; i--) { assert.deepEqual(s.undo(done[i], 'me').kept, []); assert.equal(s.face(), faces[i]);
      if (i % 3 === 0) { const u = [...s.log.keys()].sort().at(-1)!; assert.deepEqual(s.undo(u, 'me').kept, []); assert.equal(s.face(), faces[i + 1], 'redo'); const v = [...s.log.keys()].sort().at(-1)!; s.undo(v, 'me'); assert.equal(s.face(), faces[i]); } } }), { numRuns: 300 });
});
test('undo: forty records, after another phone has synced and moved one of them', () => {
  const s = meera(), arjun = new Store('arjun-phone', () => Date.UTC(2026, 11, 17, 12)); const mk = s.commit('meera', Array.from({ length: 40 }, (_, i) => H(at('2026-12-28', '10:00', 30), { id: 't' + i, text: 'task ' + i })));
  const before = s.face(), plan = s.commit('vidura', Array.from({ length: 40 }, (_, i) => ({ ...(s.get('t' + i) as Happening), when: at(addDays('2027-01-04', i), '10:00', 30) })), { say: 'Placed forty' });
  arjun.receive(mk); arjun.receive(plan); const his = arjun.commit('arjun', [{ ...(arjun.get('t7') as Happening), when: at('2027-02-01', '18:00', 30) }]); s.receive(his);
  const u = s.undo(plan.at, 'meera'); arjun.receive(u.change); assert.deepEqual(u.kept.map((o) => o.id), ['t7'], 'his later move stands, and is named');
  assert.equal((s.get('t7') as Happening).when.day, '2027-02-01'); assert.equal((s.get('t8') as Happening).when.day, '2026-12-28');
  for (let i = 0; i < 40; i++) assert.deepEqual(s.get('t' + i), arjun.get('t' + i));
  assert.notEqual(s.face(), before); const redo = s.undo(u.change.at, 'meera'); assert.deepEqual(redo.kept, []); assert.equal((s.get('t8') as Happening).when.day, '2027-01-12'); assert.equal((s.get('t7') as Happening).when.day, '2027-02-01');
});
test('undo: moving one Tuesday and undoing it gives the rule back its Tuesday', () => {
  const s = meera(), g = () => s.between('2026-12-22', '2026-12-22').filter((h) => h.thing === 'guitar'), one = g()[0]; const c = s.commit('meera', [{ ...one, when: at('2026-12-23', '19:00', 60) }]); assert.equal(g().length, 0); s.undo(c.at, 'meera'); assert.deepEqual(g(), [one]);
  s.commit('meera', [{ ...one, state: 'skipped' }]); assert.equal(g()[0].state, 'skipped');
});

// ---------- planner
const task = fc.record({ items: fc.array(fc.record({ minutes: fc.constantFrom(30, 60, 90, 120), a: fc.integer({ min: 0, max: 20 }), len: fc.integer({ min: 2, max: 14 }), due: fc.boolean(), deep: fc.boolean() }), { minLength: 1, maxLength: 5 }), busy: fc.array(fc.record({ a: fc.integer({ min: 0, max: 30 }), len: fc.integer({ min: 1, max: 5 }) }), { maxLength: 4 }) })
  .map(({ items, busy }): Task => ({ now: 0, zone: 0, step: 30, nodes: 1e6, busy: busy.map((b, i) => ({ id: 'b' + i, name: '', from: b.a * 30, to: (b.a + b.len) * 30 })), items: items.map((i, k): Item => ({ id: 'i' + k, name: '', minutes: i.minutes, opens: [[i.a * 30, (i.a + i.len) * 30]], ...(i.due ? { due: (i.a + i.len) * 30 } : {}), ...(i.deep ? { energy: 'deep' as const } : {}) })) }));
/** Another way to the same truth: some order, each thing as early as it can go. If anything fits, one of these does. */
function exists(t: Task): boolean { const go = (left: Item[], from: number): boolean => !left.length || left.some((i) => { const s = Math.min(...starts(i, [...t.busy, { id: 'x', name: '', from: -1e9, to: from }], 30)); return Number.isFinite(s) && go(left.filter((x) => x !== i), s + i.minutes); }); return go(t.items, 0); }
test('planner: finds a way to fit everything exactly when one exists', async () => { let yes = 0, no = 0, missed = 0; await fc.assert(fc.property(task, (t) => { const p = search(t), all = ![...p.at.values()].includes(null), e = exists(t); assert.ok(p.proven); assert.equal(all, e); if (e) yes++; else no++; if (e && [...greedy(t).at.values()].includes(null)) missed++; }), { numRuns: 1500, seed: 6 }); console.log(`   fits ${yes}, does not ${no}; greedy alone missed ${missed} of ${yes}`); });
test('planner: no overlap, nothing outside its hours, never worse than greedy, same answer twice', async () => {
  await fc.assert(fc.property(task, (t) => { const p = search(t); assert.ok(p.cost <= greedy(t).cost); assert.deepEqual([...search(t).at], [...p.at]); const b = [...t.busy.map((x) => [x.from, x.to, 1]), ...t.items.flatMap((i) => { const s = p.at.get(i.id); if (s === null || s === undefined) return []; assert.ok(i.opens.some(([a, z]) => s >= a && s + i.minutes <= z)); return [[s, s + i.minutes, 0]]; })];
    for (const [i, x] of b.entries()) for (const y of b.slice(i + 1)) if (!(x[2] && y[2])) assert.ok(x[1] <= y[0] || y[1] <= x[0]); }), { numRuns: 1500 });
});
test('planner: with everything placed and nothing changed, nothing moves', async () => {
  await fc.assert(fc.property(task, (t) => { const p = search(t), again = search({ ...t, items: t.items.map((i) => ({ ...i, ...(p.at.get(i.id) != null ? { at: p.at.get(i.id)! } : {}) })) }); for (const [k, v] of p.at) if (v !== null) assert.equal(again.at.get(k), v); }), { numRuns: 500 });
});

// ---------- lines and coach
test('lines: missing is null, never zero, and the drawing breaks there', () => {
  const s = meera(), w = history(s, s.thing('weight') as Thing, 'month', '2026-10-01', '2026-12-17'); assert.deepEqual(w.map((p) => p.v), [64_900, null, 64_100]); assert.equal(strokes(w).length, 2);
  assert.deepEqual(history(s, s.thing('steps') as Thing, 'day', '2026-11-08', '2026-11-14').map((p) => p.v === null), [false, true, true, true, true, true, false], 'five days nobody measured'); assert.deepEqual(history(s, s.thing('steps') as Thing, 'month', '2026-07-01', '2026-08-31').map((p) => p.v), [null, null]);
});
test('lines: the Goa path is three decided deposits; only a target makes a path', () => {
  const s = meera(), p = path(s, s.thing('fund'), '2026-12-17')!; assert.deepEqual(p.points.map((x) => [x.day, x.v / 100]), [['2026-12-17', 74_000], ['2026-12-31', 89_000], ['2027-01-31', 104_000], ['2027-02-28', 120_000]]); assert.equal(p.short, 0); assert.equal(p.room, 14);
  assert.equal(path(s, s.thing('weight'), '2026-12-17'), undefined); const k = path(s, s.thing('10k'), '2026-12-17')!, d = path(s, s.thing('deep'), '2026-12-17')!; assert.ok(k.short === 0 && d.short === 0 && k.room < p.room && k.room < d.room, `10K has the least room: ${k.room}, ${p.room}, ${d.room}`);
});
const run = (s: string): StepDay[] => [...s].map((c, i) => ({ day: addDays('2026-11-17', i), kept: c === '.' ? null : c === 'y' }));
test('coach: too soon, ask, smaller, keep, other, rest', () => {
  const b = Array(10).fill(125), up = Array(10).fill(165); const v = (d: string, since = up, size = 0) => judge(run(d), b, since, size).is;
  assert.equal(v('yn...y'), 'watch'); assert.equal(v('ynnynnynny'), 'ask'); assert.equal(v('ynnynnynnyynnynnnnyn'), 'smaller'); assert.equal(v('ynnynnynnyynnynnnnyn', up, 3), 'rest');
  assert.equal(v('yyyyynyyyy'), 'keep'); assert.equal(v('yyyyynyyyy', Array(10).fill(126)), 'other'); assert.equal(v('ynnynnynnyyyyyyyyyny'), 'keep', 'one bad stretch, then a good one, is not two failures');
  assert.equal(v('y.y.y.y.y.y.y'), 'keep', 'days nobody saw count neither way');
});
test('coach: one step for the whole person; funds and shared goals are not coached', () => {
  const s = meera(); assert.equal(chooseLine(s, '2026-12-17'), undefined, 'a step is already in play'); s.commit('meera', [{ id: 'step1', gone: true }, { id: 'step2', gone: true }]);
  assert.equal(chooseLine(s, '2026-12-17'), undefined, 'the 10K has least room but five readings in four weeks, and deep work is well ahead: nothing to coach');
  s.commit('meera', [{ ...s.thing('deep'), target: { value: 240, by: '2027-01-31', since: '2026-11-01', start: 110 } }]); assert.equal(chooseLine(s, '2026-12-17')?.id, 'deep'); s.commit('meera', [T('step', 'rhythm', 'Phone stays in the hall till 11:00', { by: 'vidura', serves: 'deep', state: 'open', rule: { freq: 'day', from: '2026-12-08' } })]); assert.equal(chooseLine(s, '2026-12-17'), undefined);
});
test('coach: an idea has its reason in the records, days without a word are unknown and not nothing, and less of something gets none', () => {
  const s = meera(); s.commit('meera', [{ ...s.thing('deep'), target: { value: 240, by: '2027-01-31', since: '2026-11-01', start: 110 } }]); const got = ideas(s, s.thing('deep') as Thing, '2026-12-17'); assert.ok(got.length > 0 && got.length <= 2); assert.ok(got.every((x) => x.is !== 'least' || x.quarter > 0)); assert.equal(got[0].is, 'without');
  assert.deepEqual(ideas(s, { ...s.thing('deep'), target: { value: 60, by: '2027-01-31', since: '2026-11-01', start: 110 } } as Thing, '2026-12-17'), []); assert.equal(sizeOf(s, s.thing('step2') as Thing), 2); assert.equal(sizeOf(s, s.thing('step1') as Thing), 1);
});
test('a day or an hour that was wrong once is wrong the next time, and a right one stays right', () => {
  const h = (day: string, start?: string) => ({ id: 'x', act: 'do', by: 'me', via: 'said', state: 'done', effects: [], when: { day, ...(start ? { start } : {}) } }) as unknown as Happening;
  for (let i = 0; i < 3; i++) { assert.equal(sound(h('2026-12-23', '2026-12-23T09:00')), true); assert.equal(sound(h('2026-02-29')), false); assert.equal(sound(h('2026-13-01')), false); assert.equal(sound(h('2026-12-23', '2026-12-23T25:10')), false); assert.equal(sound({ ...h('2026-12-23'), slot: 5 } as never), false, 'what may be left out is looked at when it is there'); }
});
test('under a name stand one record, several, and none again', () => {
  const s = new Store('aaaaaa', () => 1), put = (id: string) => s.commit('me', [{ id, act: 'do', by: 'me', via: 'said', state: 'planned', effects: [], when: { day: '2026-12-23' }, thing: 'gym' } as unknown as Happening]), ids = () => s.touching('gym').map((h) => h.id).sort(), day = () => s.between('2026-12-23', '2026-12-23').map((h) => h.id).sort();
  const a = put('a'); assert.deepEqual([ids(), day()], [['a'], ['a']]); const b = put('b'); put('c'); assert.deepEqual([ids(), day()], [['a', 'b', 'c'], ['a', 'b', 'c']]);
  s.undo(b.at, 'me'); assert.deepEqual(ids(), ['a', 'c']); s.commit('me', [{ ...s.get('a')!, when: { day: '2026-12-24' } } as Happening]); assert.deepEqual([day(), s.between('2026-12-24', '2026-12-24').map((h) => h.id)], [['c'], ['a']]); assert.ok(a.at); s.forget(['a', 'c'], 'me'); assert.deepEqual([ids(), day()], [[], []]);
});
