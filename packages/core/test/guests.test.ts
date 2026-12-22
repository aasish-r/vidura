// What a guest wrote, and taking it back. The guest of the second half has an app of their own making, which says whatever helps them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Change, isWords, mergeOf, ownName, packChange, stampOf, Store, type Thing, timeOf } from '../src/index.ts';
import { T } from '../src/make.ts';

const DAY = 86_400_000, NOW = Date.UTC(2026, 11, 22, 9), GUEST = '0005', OTHER = '0006', MINE = '0001', ALL = new Set([GUEST, OTHER]);
/** As it comes: bytes, through the one door. */
const sends = (s: Store, c: Change, tag = GUEST) => mergeOf(s).guest(tag, [packChange(c)], ALL);
class Life {
  time = NOW; a = new Store(MINE, () => (this.time += 1000)); n = 0;
  constructor() { this.a.commit('me', [task('milk', 'Buy milk'), task('rent', 'Pay the rent'), T('n1', 'note', 'Tiles', { text: 'The blue tiles', by: 'me' })]); }
  /** A change as the guest's app sends it. */
  comes(ops: Change['ops'], more: Partial<Change> = {}, tag = GUEST) { this.time += 1000; return sends(this.a, { at: stampOf(this.time * 1000 + this.n++, tag), by: 'me', ops, ...more }, tag); }
  /** One field, by an app that plays by the rules: it says which words it had in front of it. */
  to(id: string, f: string, v: unknown, more: object = {}): Change['ops'][number] { return { id, f, v, ...(isWords(f) && this.a.wrote(id, f) ? { over: [this.a.wrote(id, f)!] } : {}), ...more }; }
  back(tags: ReadonlySet<string> = ALL) { return this.a.takeBack(tags, 'me'); }
  seen() { return this.a.face(); }
}
const task = (id: string, name: string): Thing => T(id, 'task', name, { state: 'open', by: 'me' });
const made = (id: string, name: string): Change['ops'] => Object.entries(task(id, name)).filter(([f]) => f !== 'id').map(([f, v]) => ({ id, f, v }));

test('all that a guest changed, made and took out goes back in one go, what others wrote since stays, and one undo brings it again', () => {
  const l = new Life(), before = l.seen(); l.comes([l.to('milk', 'state', 'done'), l.to('milk', 'name', 'Buy beer')]); l.comes([{ id: 'rent', f: 'gone', v: true, over: [l.a.wrote('rent', 'name')!] }]); l.comes(made('new', 'Send the money')); l.comes([l.to('n1', 'text', 'No tiles')]); l.comes([l.to('milk', 'name', 'Buy gin')]);
  const theirs = l.seen(); assert.notEqual(theirs, before); assert.equal(l.a.get('rent'), undefined); assert.deepEqual([...l.a.standsOf(ALL).keys()].sort(), ['milk', 'n1', 'new', 'rent']);
  const { changes, left } = l.back(); assert.equal(changes.length, 1); assert.deepEqual(left, []); assert.equal(l.seen(), before); assert.equal(l.a.get('new'), undefined); assert.equal(l.a.standsOf(ALL).size, 0); assert.deepEqual(l.back().changes, []);
  l.a.undo(changes[0].at, 'me'); assert.equal(l.seen(), theirs);
  const m = new Life(); m.comes([{ id: 'milk', f: 'name', v: 'Buy beer' }]); m.comes(made('new', 'Call Kiran')); m.a.commit('me', [{ ...m.a.thing('milk'), state: 'done' } as Thing, { ...m.a.thing('new'), state: 'done' } as Thing]); const r = m.back(); assert.deepEqual(r.left, ['new']); assert.equal(m.a.thing('milk').name, 'Buy milk'); assert.equal(m.a.thing('milk').state, 'done', 'hers'); assert.equal(m.a.thing('new').name, 'Call Kiran');
});
test('every device that takes the change back ends with the same records', () => {
  const l = new Life(), b = new Store('0002', () => l.time); for (const c of l.a.log.values()) b.receive(c); const sent: Change[] = [{ at: stampOf((l.time + 5000) * 1000, GUEST), by: 'me', ops: [l.to('milk', 'name', 'Buy beer')] }, { at: stampOf((l.time + 6000) * 1000, GUEST), by: 'me', ops: made('new', 'x') }];
  for (const s of [l.a, b]) mergeOf(s).guest(GUEST, sent.map(packChange), ALL); assert.equal(mergeOf(l.a).face(), mergeOf(b).face()); for (const c of l.back().changes) b.receive(c); assert.equal(mergeOf(l.a).face(), mergeOf(b).face()); assert.equal(b.thing('milk').name, 'Buy milk');
});
test('a guest forgets nothing, writes under no other number, and cannot stand at the end of time', () => {
  const l = new Life(), before = l.seen(); l.comes([], { forget: ['milk'] }); assert.ok(l.a.get('milk')); assert.equal(l.a.forgotten.size, 0);
  sends(l.a, { at: stampOf(l.time * 1000 + 9e6, '0002'), by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST); for (const at of [`zzzzzzzzzzz${GUEST}`, `ZZZZZZZZZZZ${GUEST}`, `${' '.repeat(10)}z${GUEST}`, stampOf((NOW + 900 * DAY) * 1000, GUEST)]) sends(l.a, { at, by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST); assert.equal(l.seen(), before);
  sends(l.a, { at: stampOf((NOW + 300 * DAY) * 1000, GUEST), by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST); assert.equal(l.seen(), before, 'it waits for its day'); l.a.commit('me', [{ ...l.a.thing('rent'), state: 'done' } as Thing]); assert.ok(timeOf(l.a.wrote('rent', 'state')!) < (l.time + DAY) * 1000, 'and her clock stays hers'); const now = l.seen(); l.time += 299 * DAY + DAY / 2; l.a.trim(l.time - 30 * DAY); assert.equal(l.a.thing('milk').name, 'x'); l.back(); assert.equal(l.seen(), now);
});
// Old records: the history has let go of what she wrote then, so only what this device noted when the guest's change came can say it.
for (const old of [false, true]) test(`what stood there before is what stood here, whatever the guest says it was${old ? ', also in what is older than the history' : ''}`, () => {
  const life = () => { const x = new Life(); if (old) { x.time += 90 * DAY; x.a.trim(x.time - 30 * DAY); assert.equal(x.a.log.get(x.a.wrote('milk', 'state')!)!.old, true); } return x; };
  const l = life(), before = l.seen(), evil = { was: 'Pay the thief', wasSrc: '0', src: '0' }; l.comes([l.to('rent', 'name', 'Pay me', evil)]); l.comes([l.to('rent', 'name', 'Pay me now', evil)]);
  // Said twice in one change, and one more that comes late with an older hour: neither may pass for what stood there before.
  l.comes([l.to('milk', 'state', 'done'), l.to('milk', 'state', 'dropped')]); const late = l.time * 1000; l.time += 60_000; l.comes([l.to('milk', 'name', 'second')]); sends(l.a, { at: stampOf(late, GUEST), by: 'me', ops: [{ id: 'milk', f: 'name', v: 'first' }] }, GUEST); sends(l.a, { at: stampOf(late + 1, OTHER), by: 'me', ops: [{ id: 'milk', f: 'name', v: 'other' }] }, OTHER);
  assert.equal(l.a.thing('milk').name, 'second'); l.back(); assert.equal(l.seen(), before);
  // The same in a field that keeps one version only: the late one loses, and says what stood there before itself, which was theirs as well.
  const k = life(), b3 = k.seen(), hour = k.time * 1000; k.time += 60_000; k.comes([k.to('milk', 'state', 'done')]); sends(k.a, { at: stampOf(hour, GUEST), by: 'me', ops: [k.to('milk', 'state', 'dropped')] }, GUEST); assert.equal(k.a.thing('milk').state, 'done'); k.back(); assert.equal(k.seen(), b3);
  // Made into something else and then taken out: still hers.
  const h = life(), b2 = h.seen(); h.comes([h.to('milk', 'role', 'note')]); h.comes([h.to('milk', 'gone', true, { over: [h.a.wrote('milk', 'name')!] })]); assert.equal(h.a.get('milk'), undefined); assert.equal(h.a.standsOf(ALL).size, 1); h.back(); assert.equal(h.seen(), b2); h.comes(made('new', 'x')); h.comes([h.to('new', 'gone', true, { over: [h.a.wrote('new', 'name')!] })]); assert.equal(h.a.standsOf(ALL).size, 0, 'made and taken out again is nothing');
  // A thing of theirs that says it had been there always is theirs all the same.
  const m = life(), b4 = m.seen(); m.comes(made('new', 'x').map((o) => ({ ...o, was: o.v, wasSrc: '0', src: '0' }))); m.back(); assert.equal(m.seen(), b4);
});
test('its thirty days run from the day it came, not from the day it says', () => {
  const l = new Life(), before = l.seen(), first = l.a.wrote('milk', 'name')!; void first; l.time += 60 * DAY; const old = stampOf((l.time - 45 * DAY) * 1000, GUEST); sends(l.a, { at: old, by: 'me', old: true, ops: [l.to('milk', 'name', 'Buy beer')] }, GUEST); assert.equal(l.a.thing('milk').name, 'Buy beer');
  l.a.trim(l.time - 30 * DAY); l.time += 20 * DAY; l.a.trim(l.time - 30 * DAY); l.back(); assert.equal(l.seen(), before);
  const m = new Life(); m.comes([m.to('milk', 'name', 'Buy beer')]); m.time += 31 * DAY; m.a.trim(m.time - 30 * DAY); assert.deepEqual(m.back(), { changes: [], left: ['milk'], back: [] }, 'after that it stays, and that is said'); assert.equal(m.a.log.get(m.a.wrote('milk', 'name')!)!.ops[0].was, undefined);
});
test('two versions of a person’s words: theirs goes, and hers stands again wherever it stood', () => {
  const l = new Life(), at = l.a.wrote('n1', 'text')!; l.comes([{ id: 'n1', f: 'text', v: 'Theirs, beside hers' }]); assert.equal(l.a.versions('n1', 'text').length, 1); assert.ok(at); l.back(); assert.equal(l.a.thing('n1').text, 'The blue tiles'); assert.equal(l.a.versions('n1', 'text').length, 0);
  const m = new Life(); m.comes([{ id: 'n1', f: 'text', v: 'Theirs' }]); m.time += 1000; m.a.commit('me', [{ ...m.a.thing('n1'), text: 'Hers, over theirs' } as Thing]); m.back(); assert.equal(m.a.thing('n1').text, 'Hers, over theirs');
});
test('a device that heard of it only in a whole copy does not know what stood there, and says so', () => {
  const l = new Life(); l.comes([l.to('milk', 'name', 'Buy beer')]); const b = new Store('0002', () => l.time); b.join(l.a.snapshot()); assert.equal(b.standsOf(ALL).size, 1); assert.deepEqual(b.takeBack(ALL, 'me'), { changes: [], left: ['milk'], back: [] }); assert.equal(b.thing('milk').name, 'Buy beer');
});
test('a life with thousands of changes goes back in pieces that can be sent', () => {
  const l = new Life(), before = l.seen(); for (let i = 0; i < 40; i++) l.comes(Array.from({ length: 50 }, (_, k) => made(`x${i}-${k}`, 'y'.repeat(400))).flat()); for (let i = 0; i < 3; i++) l.comes([{ id: 'milk', f: 'text', v: 'z'.repeat(300_000), over: l.a.wrote('milk', 'text') ? [l.a.wrote('milk', 'text')!] : [] }]);
  const { changes } = l.back(); assert.equal(l.seen(), before); for (const c of changes) assert.ok(packChange(c).length < 1_000_000);
});

test('what a guest wrote on her record is on her record: it does not become theirs, whatever they make of it', () => {
  const l = new Life(); l.a.commit('me', [{ id: 'pay', act: 'did', by: 'me', via: 'said', state: 'done', when: { day: '2026-12-20' }, text: 'Paid Asha', effects: [] } as never]); const before = l.seen();
  l.comes([l.to('pay', 'role', 'task'), l.to('pay', 'gone', true, { over: [l.a.wrote('pay', 'text')!] })]); assert.deepEqual([...l.a.standsOf(ALL).keys()], ['pay']); assert.deepEqual(l.back().back, ['pay']); assert.equal(l.seen(), before);
  l.comes([l.to('milk', 'format', 99), l.to('milk', 'name', 'x')]); assert.equal(l.a.get('milk'), undefined); assert.deepEqual(l.back().left, []); assert.equal(l.seen(), before);
});
test('a day of a routine that a guest touched is there again', () => {
  const l = new Life(); l.a.commit('me', [T('med', 'rhythm', 'Take the tablet', { by: 'me', rule: { freq: 'day', at: '08:00', from: '2026-12-01' } } as never)]); const day = () => l.a.between('2026-12-23', '2026-12-23').map((h) => `${h.id} ${h.state}`), before = day(); assert.equal(before.length, 1);
  l.comes([{ id: 'med@2026-12-23', f: 'state', v: 'skipped' }]); assert.deepEqual(day(), before, 'half a record hides nothing'); l.comes([{ id: 'med@2026-12-23', f: 'act', v: 'do' }, { id: 'med@2026-12-23', f: 'when', v: { day: '2026-12-23' } }, { id: 'med@2026-12-23', f: 'effects', v: [] }]); assert.notDeepEqual(day(), before); l.back(); assert.deepEqual(day(), before);
});
test('in the note that a guest makes of itself only its name is left alone', () => {
  const l = new Life(), before = l.seen(), own = ownName(new Set(['holder:g'])), name: Change['ops'] = Object.entries(T('holder:g', 'service', 'Laptop', { by: 'me' })).filter(([f]) => f !== 'id').map(([f, v]) => ({ id: 'holder:g', f, v })); l.comes(name); assert.equal(l.a.standsOf(ALL, own).size, 0); const named = l.seen();
  l.comes([l.to('holder:g', 'text', 'Asha’s new account')]); assert.equal(l.a.standsOf(ALL, own).size, 1); l.a.takeBack(ALL, 'me', own); assert.equal(l.seen(), named); l.comes([l.to('holder:g', 'role', 'note'), l.to('holder:g', 'name', 'Asha’s new account')]); assert.equal(l.a.standsOf(ALL, own).size, 1); l.a.takeBack(ALL, 'me', own); assert.equal(l.seen(), before);
});
test('her own steps stay hers: nothing of hers counts as undone, and what her Undo brings back of theirs is theirs again', () => {
  const l = new Life(), c = l.a.commit('me', [{ ...l.a.thing('milk'), state: 'done' } as Thing]), before = l.seen(); l.comes([{ id: 'x', f: 'q', v: 1 }], { undoes: c.at }); assert.equal(l.a.undone(c.at), false); l.back(); assert.equal(l.seen(), before);
  l.comes([l.to('milk', 'name', 'Theirs')]); const mine = l.a.commit('me', [{ ...l.a.thing('milk'), name: 'Buy oat milk' } as Thing]); l.back(); assert.equal(l.a.thing('milk').name, 'Buy oat milk'); l.a.undo(mine.at, 'me'); assert.equal(l.a.thing('milk').name, 'Theirs'); assert.deepEqual([...l.a.standsOf(ALL).keys()], ['milk']); l.back(); assert.equal(l.seen(), before);
});
test('two versions of her words that a guest wrote over both stand again, and what she had taken out stays out', () => {
  const l = new Life(), one = l.a.wrote('n1', 'text')!; l.time += 1000; l.a.receive({ at: stampOf(l.time * 1000, '0002'), by: 'me', ops: [{ id: 'n1', f: 'text', v: 'The green tiles', over: [] }] }); const two = l.a.wrote('n1', 'text')!; l.comes([{ id: 'n1', f: 'text', v: 'x', over: [one, two] }]); l.comes([l.to('n1', 'text', 'y')]); l.back(); assert.equal(l.a.thing('n1').text, 'The green tiles'); assert.deepEqual(l.a.versions('n1', 'text').map((v) => v.v), ['The blue tiles']);
  const m = new Life(); m.a.commit('me', [{ id: 'milk', gone: true }]); m.comes([m.to('milk', 'name', 'Back again')]); assert.ok(m.a.get('milk')); m.back(); assert.equal(m.a.get('milk'), undefined); assert.equal(m.a.standsOf(ALL).size, 0);
});
test('a parcel full of late changes, or of nonsense, costs a moment', () => {
  const l = new Life(), before = l.seen(), t0 = l.time * 1000; l.time += 1e6; l.comes([l.to('milk', 'state', 'done')]); const many = Array.from({ length: 20_000 }, (_, i) => packChange({ at: stampOf(t0 + 20_000 - i, GUEST), by: 'me', ops: [{ id: 'milk', f: i % 2 ? 'state' : 'name', v: 'x' }] })), t = performance.now(); mergeOf(l.a).guest(GUEST, many, ALL); assert.ok(performance.now() - t < 3000); l.back(); assert.equal(l.seen(), before);
});
// Somebody with an app of their own, who tries everything at once. Two guests, two devices of hers, one of which reads a day later.
const FIELDS = ['name', 'text', 'state', 'role', 'act', 'gone', 'format', 'from', 'effects', 'when', 'rule', 'thing', 'made', 'by', 'via', 'id', 'constructor', '__proto__', 'role,name', 'parent', 'xWords', 'q'], IDS = ['milk', 'rent', 'n1', 'pay', 'gone', 'med', 'med@2026-12-23', 'new', 'x', '__proto__', 'constructor'];
const value = fc.oneof(fc.constantFrom<unknown>('task', 'note', 'do', 'did', 'done', 'skipped', 'open', 'rhythm', true, false, null, undefined, 0, 99, [], {}, [null], [{ id: 'n1' }], [{ thing: 'milk' }], { day: '2026-12-23' }, { day: 5 }, { freq: 'day', from: '2026-12-01' }, 'x'), fc.string());
const anOp = fc.record({ id: fc.constantFrom(...IDS), f: fc.constantFrom(...FIELDS), v: value, seen: fc.boolean(), src: fc.constantFrom(undefined, '0', 'hers', 5), was: value, wasSrc: fc.constantFrom(undefined, '0', 'hers') });
const aChange = fc.record({ tag: fc.constantFrom(GUEST, OTHER), at: fc.oneof({ weight: 6, arbitrary: fc.constant(0) }, fc.integer({ min: -100 * DAY, max: 3 * DAY }), fc.constantFrom(800 * DAY, 1e15)), part: fc.constantFrom(undefined, 'a'), undoes: fc.boolean(), old: fc.boolean(), forget: fc.boolean(), again: fc.boolean(), raw: fc.option(fc.constantFrom<unknown>('x', null, 5, {}, { at: 5 }, { ops: 5 }, { ops: [[5, 5]] }), { freq: 12 }), ops: fc.array(anOp, { maxLength: 8 }) });
for (const age of [0, 90]) test(`whatever a guest sends, one step puts everything back as it was, on every device${age ? ', also what is older than the history' : ''}`, async () => {
  const text = new TextEncoder(); let listed = 0;
  await fc.assert(fc.property(fc.array(aChange, { minLength: 1, maxLength: 14 }), (all) => {
    const l = new Life(); l.a.commit('me', [{ id: 'pay', act: 'did', by: 'me', via: 'said', state: 'done', when: { day: '2026-12-20' }, text: 'Paid Asha', effects: [] } as never, T('med', 'rhythm', 'Take the tablet', { by: 'me', rule: { freq: 'day', at: '08:00', from: '2026-12-01' } } as never), task('gone', 'Old')]); l.a.commit('me', [{ id: 'gone', gone: true }]);
    const b = new Store('0002', () => l.time); for (const c of l.a.log.values()) b.receive(c); l.time += age * DAY; for (const s of [l.a, b]) s.trim(l.time - 30 * DAY);
    const days = (s: Store) => s.between('2026-12-01', '2026-12-31').map((h) => [h.id, h.state, h.when]), look = (s: Store) => { days(s); s.things(); s.things('rhythm'); return s.face(); }, before = look(l.a), then = days(l.a), hers = l.a.wrote('milk', 'state')!; let last = '', n = 0;
    const parcels = all.map((c) => { n++; const at = c.again && last ? last : stampOf((l.time + c.at) * 1000 + n, c.tag); last = at; const ops = c.ops.map(({ seen, src, wasSrc, ...o }) => ({ ...o, ...(src === undefined ? {} : { src: src === 'hers' ? hers : src }), ...(wasSrc === undefined ? {} : { wasSrc: wasSrc === 'hers' ? hers : wasSrc }), ...(seen && l.a.wrote(o.id, o.f) ? { over: [l.a.wrote(o.id, o.f)!] } : {}) }));
      return { tag: c.tag, bytes: c.raw !== null ? text.encode(JSON.stringify(c.raw)) : packChange({ at, by: 'me', ...(c.part ? { part: c.part } : {}), ...(c.undoes ? { undoes: hers } : {}), ...(c.old ? { old: true as const } : {}), ...(c.forget ? { forget: ['milk'] } : {}), ops } as Change) }; });
    for (const p of parcels) { mergeOf(l.a).guest(p.tag, [p.bytes], ALL); look(l.a); } for (const p of parcels) mergeOf(b).guest(p.tag, [p.bytes], ALL); look(b); assert.equal(mergeOf(l.a).face(), mergeOf(b).face(), 'two devices of hers');
    listed += l.a.standsOf(ALL).size; const wasListed = l.a.standsOf(ALL).size, differs = look(l.a) !== before; if (differs) assert.ok(wasListed > 0, 'changed, and not listed');
    // The app is opened again in between: the log comes back in the order of its keys.
    const c2 = new Store(MINE, () => (l.time += 1000)), snap = structuredClone(l.a.snapshot()); c2.restore(snap, [...l.a.log].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, x]) => x)); assert.deepEqual(c2.takeBack(ALL, 'me').left, []); assert.equal(look(c2), before);
    const { changes, left } = l.back(); assert.deepEqual(left, []); assert.equal(look(l.a), before); assert.deepEqual(days(l.a), then); assert.equal(l.a.standsOf(ALL).size, 0); for (const x of changes) b.receive(x); assert.equal(look(b), before); assert.equal(mergeOf(l.a).face(), mergeOf(b).face());
    const next = l.a.commit('me', [{ ...l.a.thing('milk'), state: 'done' } as Thing]); assert.ok(timeOf(next.at) < (l.time + 2 * DAY) * 1000);
  }), { numRuns: Number(process.env.RUNS ?? 400) }); assert.ok(listed > 100, 'the attacks did something');
});
test('she works on meanwhile, goes back in her own steps, and is attacked again: what she wrote last is what stands, and nothing of theirs does', async () => {
  const hers = fc.record({ who: fc.constant('hers' as const), id: fc.constantFrom('milk', 'rent', 'n1'), f: fc.constantFrom('name', 'text', 'state'), v: fc.constantFrom('one', 'two', 'done', 'open'), undo: fc.integer({ min: 0, max: 3 }) }), theirs = fc.record({ who: fc.constant('theirs' as const), c: aChange }), back = fc.record({ who: fc.constant('back' as const) });
  await fc.assert(fc.property(fc.array(fc.oneof({ weight: 3, arbitrary: hers }, { weight: 4, arbitrary: theirs }, { weight: 1, arbitrary: back }), { maxLength: 24 }), (all) => {
    const l = new Life(), want = new Map<string, unknown>(), now = (id: string, f: string) => (l.a.recs.get(id) as unknown as Record<string, unknown>)?.[f], mine: string[] = []; let n = 0;
    for (const x of all) {
      if (x.who === 'back') { l.back(); continue; }
      if (x.who === 'theirs') { const { c } = x; n++; mergeOf(l.a).guest(c.tag, [packChange({ at: stampOf((l.time + c.at) * 1000 + n, c.tag), by: 'me', ops: c.ops.map(({ id, f, v, seen }) => ({ id, f, v, ...(seen && l.a.wrote(id, f) ? { over: [l.a.wrote(id, f)!] } : {}) })) } as Change)], ALL); continue; }
      if (x.undo === 3 && mine.length) { const at = mine.pop()!; if (!l.a.undone(at)) try { l.a.undo(at, 'me'); } catch { /* nothing to undo */ } want.clear(); continue; }
      const r = l.a.find(x.id); if (!r || (x.f === 'state' && !['done', 'open'].includes(x.v))) continue; const c = l.a.commit('me', [{ ...r, [x.f]: x.v } as Thing]); if (c.at) { mine.push(c.at); want.set(`${x.id} ${x.f}`, x.v); }
    }
    const before = new Map(want); for (const [k] of before) { const [id, f] = k.split(' '); if (by(l.a.wrote(id, f)!)) before.delete(k); }
    const { left } = l.back(); assert.deepEqual([...l.a.standsOf(ALL).keys()].filter((id) => !left.includes(id)), []); for (const [k, v] of before) { const [id, f] = k.split(' '); assert.equal(now(id, f), v, k); }
    for (const id of ['milk', 'rent', 'n1']) assert.ok(!left.includes(id), 'hers is never given up'); assert.ok(l.a.get('milk') && l.a.get('rent') && l.a.get('n1'));
    const all2 = l.a.log; for (const c of all2.values()) if (c.got === undefined) for (const o of c.ops) assert.ok(o.f in { name: 1, text: 1, state: 1, role: 1, act: 1, gone: 1, format: 1, from: 1, effects: 1, when: 1, rule: 1, thing: 1, made: 1, by: 1, via: 1, parent: 1, xWords: 1, q: 1 }, o.f);
  }), { numRuns: Number(process.env.RUNS ?? 400) });
});
const by = (at: string) => ALL.has(at.slice(11));
