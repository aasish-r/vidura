// What guests write lies on the person's own records as a second layer. Two laws, over random histories with an honest guest and one whose app is of their own making:
// every device ends with the same, and her own layer is what it would be if there had never been a guest. So taking back is right whatever they sent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { T } from '../src/make.ts';
import { canon, type Change, isWords, type Joining, mergeOf, openChange, ownName, packChange, stampOf, Store, type Thing, timeOf } from '../src/index.ts';

const DAY = 86_400_000, NOW = Date.UTC(2026, 11, 22, 9), GUEST = '0005', EVIL = '0006', MINE = '0001';
const task = (id: string, name: string): Thing => T(id, 'task', name, { state: 'open', by: 'me' }), PAY = { id: 'pay', act: 'did', by: 'me', via: 'said', state: 'done', when: { day: '2026-12-20' }, text: 'Paid Asha', effects: [] } as never, MED = T('med', 'rhythm', 'Take the tablet', { by: 'me', rule: { freq: 'day', at: '08:00', from: '2026-12-01' } } as never);
/** As it comes: bytes, through the one door. */
const sends = (s: Store, c: Change, tag = GUEST) => mergeOf(s).guest(tag, [packChange(c)]);
class Life {
  time = NOW; a = new Store(MINE, () => (this.time += 1000)); n = 0;
  constructor() { this.a.commit('me', [task('milk', 'Buy milk'), task('rent', 'Pay the rent'), T('n1', 'note', 'Tiles', { text: 'The blue tiles', by: 'me' }), PAY, MED]); }
  comes(ops: Change['ops'], more: Partial<Change> = {}, tag = GUEST) { this.time += 1000; sends(this.a, { at: stampOf(this.time * 1000 + this.n++, tag), by: 'me', ops, ...more }, tag); }
  /** One field, by an app that plays by the rules: it says which words it had in front of it. */
  to(id: string, f: string, v: unknown, more: object = {}): Change['ops'][number] { return { id, f, v, ...(isWords(f) && this.a.wrote(id, f) ? { over: [this.a.wrote(id, f)!] } : {}), ...more }; }
  back() { return this.a.takeBack('me'); }
  days() { return this.a.between('2026-12-01', '2026-12-31').map((h) => [h.id, h.state]); }
  seen() { this.a.things(); return this.a.face(); }
}
const made = (id: string, name: string): Change['ops'] => Object.entries(task(id, name)).filter(([f]) => f !== 'id').map(([f, v]) => ({ id, f, v }));

test('all that a guest changed, made and took out goes back in one go, what she wrote since stays, and one Undo lays it there again, as theirs', () => {
  const l = new Life(), before = l.seen(); l.comes([l.to('milk', 'state', 'done'), l.to('milk', 'name', 'Buy beer')]); l.comes([l.to('rent', 'gone', true, { over: [l.a.wrote('rent', 'name')!] })]); l.comes(made('new', 'Send the money')); l.comes([l.to('n1', 'text', 'No tiles')]); l.comes([l.to('milk', 'name', 'Buy gin')]);
  const theirs = l.seen(); assert.notEqual(theirs, before); assert.equal(l.a.get('rent'), undefined); assert.equal(l.a.thing('milk').name, 'Buy gin'); assert.deepEqual([...l.a.standsOf().keys()].sort(), ['milk', 'n1', 'new', 'rent']);
  const { changes, left, back } = l.back(); assert.equal(changes.length, 1); assert.ok(packChange(changes[0]).length < 1500, 'and carries no word of anybody’s'); assert.deepEqual([left, back.length], [[], 4]); assert.equal(l.seen(), before); assert.equal(l.a.get('new'), undefined); assert.equal(l.a.standsOf().size, 0); assert.deepEqual(l.back().changes, []);
  l.a.undo(changes[0].at, 'me'); assert.equal(l.seen(), theirs); assert.equal(l.a.standsOf().size, 4, 'still theirs'); l.back(); assert.equal(l.seen(), before);
  const m = new Life(); m.comes([m.to('milk', 'name', 'Buy beer')]); m.comes(made('new', 'Call Kiran')); m.a.commit('me', [{ ...m.a.thing('milk'), state: 'done' } as Thing, { ...m.a.thing('new'), state: 'done' } as Thing]); const r = m.back(); assert.deepEqual([r.back, r.left], [['milk'], ['new']]); assert.equal(m.a.thing('milk').name, 'Buy milk'); assert.equal(m.a.thing('milk').state, 'done', 'hers'); assert.equal(m.a.thing('new').name, 'Call Kiran', 'she has worked on it');
});
test('a guest forgets nothing, writes under no other number, and moves no clock', () => {
  const l = new Life(), before = l.seen(), name = (v: string) => [l.to('milk', 'name', v)]; l.comes([], { forget: ['milk'] }); l.comes([{ id: 'x', f: 'q', v: 1 }], { forget: ['milk'] }); assert.ok(l.a.get('milk')); assert.equal(l.a.forgotten.size, 0); l.back();
  sends(l.a, { at: stampOf(l.time * 1000 + 9e6, '0002'), by: 'me', ops: name('x') }); for (const at of [`ZZZZZZZZZZZ${GUEST}`, `${' '.repeat(10)}z${GUEST}`, `zzz${GUEST}`]) sends(l.a, { at, by: 'me', ops: name('x') }); assert.equal(l.seen(), before);
  // However far ahead it is dated: what she writes after it stands, and so does what she takes back.
  for (const at of [`zzzzzzzzzzz${GUEST}`, stampOf((NOW + 700 * DAY) * 1000, GUEST)]) { const l = new Life(); sends(l.a, { at, by: 'me', ops: [...name('x'), l.to('rent', 'state', 'done')] }); assert.equal(l.a.thing('milk').name, 'x'); const c = l.a.commit('me', [{ ...l.a.thing('milk'), name: 'Buy oat milk' } as Thing, { ...l.a.thing('rent'), state: 'waiting' } as Thing]); assert.ok(timeOf(c.at) < (l.time + DAY) * 1000); assert.equal(l.a.thing('milk').name, 'Buy oat milk'); assert.equal(l.a.thing('rent').state, 'waiting'); l.a.undo(c.at, 'me'); assert.equal(l.a.thing('milk').name, 'x'); l.back(); assert.equal(l.seen(), before); }
  const m = new Life(); sends(m.a, { at: `zzzzzzzzzzz${GUEST}`, by: 'me', ops: [m.to('milk', 'state', 'done')] }); m.back(); sends(m.a, { at: stampOf((NOW + 700 * DAY) * 1000, GUEST), by: 'me', ops: [m.to('milk', 'state', 'done')] }); assert.equal(m.a.thing('milk').state, 'open');
});
test('what a guest wrote on her record is on her record: it does not become theirs, whatever they make of it, and hides no day of a routine', () => {
  const l = new Life(), before = l.seen(), days = l.days(); l.comes([l.to('pay', 'role', 'task'), l.to('pay', 'gone', true, { over: [l.a.wrote('pay', 'text')!] })]); assert.deepEqual([...l.a.standsOf().keys()], ['pay']); assert.deepEqual(l.back().back, ['pay']); assert.equal(l.seen(), before);
  l.comes([l.to('milk', 'format', 99), l.to('milk', 'name', 'x')]); assert.equal(l.a.get('milk'), undefined); assert.deepEqual(l.a.aside(), [], 'nobody is asked to forget it'); assert.deepEqual(l.back().left, []); assert.equal(l.seen(), before);
  l.comes([{ id: 'med@2026-12-23', f: 'state', v: 'skipped' }]); assert.deepEqual(l.days(), days, 'half a record hides nothing'); l.comes([{ id: 'med@2026-12-23', f: 'act', v: 'do' }, { id: 'med@2026-12-23', f: 'when', v: { day: '2026-12-23' } }, { id: 'med@2026-12-23', f: 'effects', v: [] }]); assert.notDeepEqual(l.days(), days); l.back(); assert.deepEqual(l.days(), days);
});
test('in the note that a guest makes of itself only its name is left alone', () => {
  const l = new Life(), before = l.seen(), own = ownName(new Set(['holder:g'])), name: Change['ops'] = Object.entries(T('holder:g', 'service', 'Laptop', { by: 'me' })).filter(([f]) => f !== 'id').map(([f, v]) => ({ id: 'holder:g', f, v })); l.comes(name); assert.equal(l.a.standsOf(own).size, 0); const named = l.seen();
  l.comes([l.to('holder:g', 'text', 'Asha’s new account')]); assert.equal(l.a.standsOf(own).size, 1); l.a.takeBack('me', own); assert.equal(l.seen(), named); l.comes([l.to('holder:g', 'role', 'note'), l.to('holder:g', 'name', 'Asha’s new account')]); assert.equal(l.a.standsOf(own).size, 1); l.a.takeBack('me', own); assert.equal(l.seen(), before);
});
test('her own steps stay hers: nothing of hers counts as undone, her words all stand again, and what she had taken out or forgotten stays so', () => {
  const l = new Life(), c = l.a.commit('me', [{ ...l.a.thing('milk'), state: 'done' } as Thing]), before = l.seen(); l.comes([{ id: 'x', f: 'q', v: 1 }], { undoes: c.at }); assert.equal(l.a.undone(c.at), false); l.back(); assert.equal(l.seen(), before);
  l.comes([l.to('milk', 'name', 'Theirs', { src: l.a.wrote('milk', 'name')! })]); const mine = l.a.commit('me', [{ ...l.a.thing('milk'), name: 'Buy oat milk' } as Thing]); l.back(); assert.equal(l.a.thing('milk').name, 'Buy oat milk'); l.a.undo(mine.at, 'me'); assert.equal(l.a.thing('milk').name, 'Theirs'); assert.deepEqual([...l.a.standsOf().keys()], ['milk']); const t = l.back(); assert.equal(l.seen(), before); l.a.undo(t.changes[0].at, 'me'); assert.equal(l.a.standsOf().size, 1); l.back(); assert.equal(l.seen(), before);
  const one = l.a.wrote('n1', 'text')!; l.time += 1000; l.a.receive({ at: stampOf(l.time * 1000, '0002'), by: 'me', ops: [{ id: 'n1', f: 'text', v: 'The green tiles', over: [] }] }); const two = l.a.wrote('n1', 'text')!; l.comes([{ id: 'n1', f: 'text', v: 'x', over: [one, two] }]); assert.deepEqual(l.a.versions('n1', 'text'), []); l.comes([l.to('n1', 'text', 'y')]); l.back(); assert.equal(l.a.thing('n1').text, 'The green tiles'); assert.deepEqual(l.a.versions('n1', 'text').map((v) => v.v), ['The blue tiles']);
  l.a.commit('me', [{ id: 'milk', gone: true }]); l.comes([l.to('milk', 'name', 'Back again')]); assert.equal(l.a.get('milk'), undefined); l.a.forget('rent', 'me'); l.comes([l.to('rent', 'name', 'Back again')]); assert.equal(l.a.recs.has('rent'), false); assert.equal(l.a.standsOf().size, 0);
});
test('words of a guest’s that nobody answered stand beside newer ones of hers, and hers beside theirs, and settling them settles both', () => {
  const l = new Life(); l.comes([{ id: 'n1', f: 'text', v: 'Theirs', over: [] }]); assert.equal(l.a.thing('n1').text, 'Theirs'); assert.deepEqual(l.a.versions('n1', 'text').map((v) => v.v), ['The blue tiles']); l.time += 5000; l.a.receive({ at: stampOf(l.time * 1000, '0002'), by: 'me', ops: [{ id: 'n1', f: 'text', v: 'Hers, meanwhile', over: [l.a.regs.get('n1')!.text.at] }] });
  assert.equal(l.a.thing('n1').text, 'Hers, meanwhile'); assert.deepEqual(l.a.versions('n1', 'text').map((v) => v.v), ['Theirs']); l.a.settle('me', 'n1', 'text', 'Both'); assert.equal(l.a.thing('n1').text, 'Both'); assert.deepEqual(l.a.versions('n1', 'text'), []); assert.equal(l.a.standsOf().size, 0);
});
test('it can be taken back also long after, and by a device that came only later; one of a guest’s changes can be undone by itself', () => {
  const l = new Life(), before = l.seen(); l.comes([l.to('milk', 'name', 'Buy beer')]); l.comes([l.to('milk', 'state', 'done')]); const [, one] = [...l.a.log.values()].filter((c) => c.guest).map((c) => c.at); const b = new Store('0002', () => (l.time += 1000)), m = mergeOf(b); for (const p of mergeOf(l.a).parts()) m.join(p); assert.equal(b.face(), l.a.face()); assert.equal(b.standsOf().size, 1); assert.deepEqual(b.takeBack('me').back, ['milk']); assert.equal(b.face(), before);
  l.a.undo(one, 'me'); assert.equal(l.a.thing('milk').state, 'open'); assert.equal(l.a.thing('milk').name, 'Buy beer'); l.time += 90 * DAY; l.a.trim(l.time - 30 * DAY); assert.throws(() => l.a.undo(one, 'me')); l.back(); assert.equal(l.seen(), before);
});
test('a parcel full of late changes, of nonsense or of very long words costs a moment, and never makes a record too large to be sent', () => {
  const l = new Life(), before = l.seen(), t0 = l.time * 1000; l.time += 1e6; const many = Array.from({ length: 30_000 }, (_, i) => packChange({ at: stampOf(t0 + 30_000 - i, GUEST), by: 'me', ops: [{ id: i % 3 ? 'milk' : `m${i}`, f: i % 2 ? `f${i}` : 'name', v: 'x', over: Array.from({ length: 200 }, (_, k) => stampOf(i * 200 + k, 'zzzz')) }] })), t = performance.now(); mergeOf(l.a).guest(GUEST, many); assert.ok(performance.now() - t < 6000);
  for (let i = 0; i < 40; i++) l.comes([{ id: 'rent', f: `long${i}`, v: 'z'.repeat(290_000) }]); l.comes([{ id: 'rent', f: 'text', v: 'z'.repeat(400_000) }]); assert.equal((l.a.thing('rent') as unknown as Record<string, unknown>).text, undefined); assert.ok(!Object.keys(l.a.regs.get('milk')!).some((f) => l.a.regs.get('milk')![f].dead));
  for (const p of mergeOf(l.a).parts()) assert.ok(p.length < 900_000, `${p.length}`); for (const c of l.back().changes) assert.ok(packChange(c).length < 1_000_000); assert.equal(l.seen(), before); for (const p of mergeOf(l.a).parts()) assert.ok(p.length < 900_000);
});

test('a device that turns out to be hers says what it wrote as a guest once more as hers, and a stranger who comes later cannot take that from her', () => {
  const l = new Life(), g = new Store(GUEST, () => (l.time += 1000)); let guest = false; g.guest = () => guest; g.commit('me', [task('old', 'Said before it came in')]); g.commit('me', [task('a', 'One'), T('b', 'note', 'Two', { text: 'z'.repeat(310_000), by: 'me' }), task('c', 'Three')]); guest = true; const began = g.begins(g.retold()); assert.equal(new Set(began.map((c) => c.at)).size, began.length); assert.deepEqual(began.map((c) => c.at), began.map((c) => c.at).sort()); assert.equal(g.thing('old').name, 'Said before it came in'); for (const c of l.a.log.values()) g.receive(c); for (const c of began) sends(l.a, c);
  for (const c of [g.commit('me', [{ ...g.thing('milk'), name: 'Buy oat milk' } as Thing]), g.commit('me', [{ id: 'rent', gone: true }])]) sends(l.a, c); assert.notEqual(mergeOf(g).face(), mergeOf(l.a).face(), 'the long text is there alone'); assert.deepEqual(['a', 'b', 'c'].map((id) => l.a.find(id)?.name), ['One', 'Two', 'Three'], 'and keeps nothing else back'); assert.equal(l.a.standsOf().size, 6); assert.ok(g.laidHere());
  guest = false; for (const c of g.vouch('me')) l.a.receive(c); assert.ok(!g.laidHere()); assert.equal(l.a.standsOf().size, 0); assert.equal(mergeOf(g).face(), mergeOf(l.a).face()); const hers = l.seen(); l.time += 90 * DAY; for (const s of [l.a, g]) s.trim(l.time - 30 * DAY);
  l.comes([l.to('milk', 'name', 'x'), l.to('old', 'name', 'x'), l.to('old', 'state', 'done')], {}, EVIL); l.back(); assert.equal(l.seen(), hers); assert.deepEqual(['milk', 'old', 'rent'].map((id) => l.a.find(id)?.name), ['Buy oat milk', 'Said before it came in', undefined]);
});

test('many small records weigh more than their letters, and what is no change weighs its bytes', () => {
  const l = new Life(), m = mergeOf(l.a), at = stampOf(NOW * 1000, GUEST), tiny = packChange({ at, by: 'me', ops: Array.from({ length: 1000 }, (_, i) => ({ id: `r${i}`, f: 'q', v: 1 })) }), one = packChange({ at, by: 'me', ops: made('new', 'Call Kiran') }); assert.ok(m.weigh([tiny]) > 400_000 && tiny.length < 40_000); assert.ok(m.weigh([one]) < 2500); assert.equal(m.weigh([new Uint8Array(50)]), 50);
  // Many pieces inside one value, and text that only looks like them.
  const value = (v: unknown) => packChange({ at, by: 'me', ops: [{ id: 'milk', f: 'q', v }] }), empty = value(Array.from({ length: 60_000 }, () => ({}))); assert.ok(empty.length < 200_000 && m.weigh([empty]) > 4_500_000); assert.ok(m.weigh([value('{},[\\"'.repeat(30_000))]) < 400_000);
  // Very deep: it is not even read, by nobody, and stops nothing.
  const before = l.seen(), deep = (n: number) => { let v: unknown = 1; for (let i = 0; i < n; i++) v = [v]; return value(v); }; for (const n of [40, 3000]) m.guest(GUEST, [deep(n)]); assert.equal(l.seen(), before); m.guest(GUEST, [deep(5)]); m.face(); assert.equal(l.a.standsOf().size, 1);
});
test('no guest keeps another from writing, and an Undo opens only what it had shut', () => {
  const l = new Life(), before = l.seen(); sends(l.a, { at: `zzzzzzzzzzz${EVIL}`, by: 'me', ops: [l.to('milk', 'state', 'done'), ...Array.from({ length: 300 }, (_, i) => ({ id: 'milk', f: `f${i}`, v: 1 }))] }, EVIL); l.back(); assert.equal(l.seen(), before); l.comes([l.to('milk', 'state', 'waiting'), l.to('milk', 'name', 'From her tablet')]); assert.equal(l.a.thing('milk').state, 'waiting'); assert.equal(l.a.thing('milk').name, 'From her tablet'); l.back();
  // Taken back twice, the second time a change that is dated further ahead. The laptop, which has not heard of that, goes back on the first.
  for (const ahead of [0, DAY]) {
  const m = new Life(), b = new Store('0002', () => (m.time += 1000)); for (const c of m.a.log.values()) b.receive(c); sends(m.a, { at: stampOf((m.time + ahead) * 1000, GUEST), by: 'me', ops: [m.to('milk', 'name', 'one')] }); for (const c of m.a.log.values()) if (c.guest) sends(b, c); const [first] = b.takeBack('me').changes; m.a.receive(first);
  sends(m.a, { at: stampOf((m.time + 5 * DAY) * 1000, GUEST), by: 'me', ops: [{ id: 'milk', f: 'name', v: 'two' }] }); const second = m.back().changes[0], again = b.undo(first.at, 'me').change; const c = new Store('0003', () => m.time), mc = mergeOf(c); for (const p of mergeOf(m.a).parts()) mc.join(p);
  m.a.receive(again); c.receive(again); for (const x of m.a.log.values()) if (x.guest) sends(b, x); b.receive(second); assert.deepEqual([b, c].map((s) => mergeOf(s).face()), [mergeOf(m.a).face(), mergeOf(m.a).face()]); assert.notEqual(m.a.thing('milk').name, 'two'); assert.ok(c.thing('milk').name);
  }
});
test('what she wrote on something that a guest had made is never hidden by a guest after taking back, and an Undo of an Undo takes back again', () => {
  const l = new Life(); l.comes(made('trip', 'Trip to Goa')); l.a.commit('me', [{ ...l.a.thing('trip'), text: 'Hotel booked, 3 nights' } as Thing]); l.comes([l.to('trip', 'gone', true, { over: [l.a.regs.get('trip')!.text.at, l.a.wrote('trip', 'name')!] }), l.to('trip', 'text', 'Cancelled')], {}, EVIL); assert.equal(l.a.get('trip'), undefined);
  assert.deepEqual(l.back().left, ['trip']); assert.equal(l.a.thing('trip').text, 'Hotel booked, 3 nights'); assert.equal(l.a.thing('trip').name, 'Trip to Goa');
  const m = new Life(), before = m.seen(); m.comes([m.to('milk', 'name', 'x')]); const t = m.back().changes[0], u = m.a.undo(t.at, 'me').change; assert.equal(m.a.thing('milk').name, 'x'); m.a.undo(u.at, 'me'); assert.equal(m.seen(), before);
});

// ---- the two laws, at random ----

const FIELDS = ['name', 'text', 'state', 'role', 'act', 'gone', 'format', 'from', 'effects', 'when', 'rule', 'thing', 'made', 'by', 'via', 'id', 'constructor', '__proto__', 'role,name', 'parent', 'with', 'replaces', 'reply', 'xWords', 'q'], IDS = ['milk', 'rent', 'n1', 'pay', 'med', 'med@2026-12-23', 'new', 'x', '__proto__', 'constructor', 'holder:g'];
const value = fc.oneof(fc.constantFrom<unknown>('task', 'note', 'do', 'did', 'done', 'skipped', 'open', 'rhythm', true, false, null, undefined, 0, 99, [], {}, [null], [{ id: 'n1' }], [{ thing: 'milk' }], { day: '2026-12-23' }, { day: 5 }, { freq: 'day', from: '2026-12-01' }, { used: ['milk'] }, 'x'), fc.string());
const evilOp = fc.record({ id: fc.constantFrom(...IDS), f: fc.constantFrom(...FIELDS), v: value, seen: fc.boolean(), more: fc.constantFrom<object>({}, {}, { src: '0' }, { back: ['x'] }, { ends: [`zzzzzzzzzzz${MINE}`] }, { laid: `zzzzzzzzzzz${MINE}` }, { under: 'x' }, { was: 'evil', wasSrc: '0' }) });
const evil = fc.record({ t: fc.constant('evil' as const), at: fc.oneof({ weight: 6, arbitrary: fc.constant(0) }, fc.integer({ min: -100 * DAY, max: 3 * DAY }), fc.constantFrom(800 * DAY, 7e12)), more: fc.constantFrom<object>({}, {}, { part: 'a' }, { undoes: 'hers' }, { old: true }, { forget: ['milk'] }, { guest: false }, { from: 'pay' }), again: fc.boolean(), raw: fc.option(fc.constantFrom<unknown>('x', null, 5, {}, { at: 5 }, { ops: 5 }, { ops: [[5, 5]] }), { freq: 10 }), ops: fc.array(evilOp, { maxLength: 6 }) });
const d = fc.nat(2), some = fc.constantFrom('milk', 'rent', 'n1', 'pay', 'new', 'x'), step = fc.oneof({ weight: 7, arbitrary: evil }, { weight: 8, arbitrary: fc.record({ t: fc.constant('edit' as const), d, id: some, f: fc.constantFrom('name', 'text', 'state', 'parent'), v: fc.constantFrom('one', 'two', 'done', 'open') }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('out' as const), d, id: some }) }, { weight: 1, arbitrary: fc.record({ t: fc.constant('forget' as const), d: fc.nat(1), id: some }) }, { weight: 4, arbitrary: fc.record({ t: fc.constant('undo' as const), d, n: fc.nat(99) }) }, { weight: 2, arbitrary: fc.record({ t: fc.constant('back' as const), d: fc.nat(1) }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('push' as const), d }) }, { weight: 7, arbitrary: fc.record({ t: fc.constant('pull' as const), d, n: fc.integer({ min: 1, max: 6 }) }) }, { weight: 1, arbitrary: fc.record({ t: fc.constant('restart' as const), d }) }, { weight: 1, arbitrary: fc.record({ t: fc.constant('copy' as const), d: fc.nat(1) }) }, { weight: 1, arbitrary: fc.record({ t: fc.constant('days' as const), n: fc.constantFrom(1, 40), who: fc.nat(7) }) }, { weight: 1, arbitrary: fc.record({ t: fc.constant('proven' as const) }) });
type Step = typeof step extends fc.Arbitrary<infer S> ? S : never;

test('at random: every device ends with the same, and her own layer is what it would be without any guest', async () => {
  let laid = 0, ended = 0;
  await fc.assert(fc.property(fc.array(step, { minLength: 4, maxLength: 45, size: 'max' }), (all: Step[]) => {
    let time = NOW, n = 0; let guest = true; const rows: { tag: string; bytes: Uint8Array; laid?: true }[] = [], open = (tag: string) => { const s = new Store(tag, () => (time += 1000)); if (tag === GUEST) s.guest = () => guest; return { s, cursor: 0, pending: [] as Change[], joining: undefined as Joining | undefined }; };
    const devices = [open(MINE), open('0002'), open(GUEST)], did = (x: (typeof devices)[number], cs: Change[]) => { for (const c of cs) if (c.at) x.pending.push(c); };
    const push = (x: (typeof devices)[number]) => { for (const c of x.pending.splice(0)) rows.push({ tag: x.s.device, bytes: packChange(c), ...(x.s.device === GUEST && guest ? { laid: true as const } : {}) }); }, pull = (x: { s: Store; cursor: number }, k = Infinity) => { for (; x.cursor < rows.length && k > 0; k--) { const r = rows[x.cursor++]; if (r.laid) mergeOf(x.s).guest(r.tag, [r.bytes]); else mergeOf(x.s).receive([r.bytes]); } };
    // A store that has never heard of a guest: only what her own devices wrote as hers.
    const alone = () => { const s = new Store('0009', () => time); for (const r of rows) if (!r.laid) { const c = openChange(r.bytes), ops = c.ops.filter((o) => !o.back && !o.laid); if (!c.guest && (ops.length || c.forget)) s.receive({ ...c, ops }); } return s; };
    const look = (s: Store) => { s.between('2026-12-01', '2026-12-31'); s.things('task'); s.face(); return s; }, own = (s: Store) => canon([[...s.regs].map(([id, g]) => [id, (s.layer.has(id) ? s.below.get(id) : s.recs.get(id)) ?? null, Object.entries(g).filter(([, r]) => r.at).map(([f, r]) => [f, r.at, r.more ?? []]).sort()]).filter((x) => (x[2] as unknown[]).length).sort(), [...s.forgotten].sort()]);
    did(devices[0], [devices[0].s.commit('me', [task('milk', 'Buy milk'), task('rent', 'Pay the rent'), T('n1', 'note', 'Tiles', { text: 'The blue tiles', by: 'me' }), PAY, MED])]); push(devices[0]); for (const x of devices) pull(x); let last = '';
    for (const x of all) {
      if (x.t === 'evil') { const hers = devices[0].s.wrote('milk', 'name') ?? 'x', at = x.again && last ? last : stampOf((time + x.at) * 1000 + n++, EVIL); last = at; rows.push({ tag: EVIL, laid: true, bytes: x.raw !== null ? new TextEncoder().encode(JSON.stringify(x.raw)) : packChange({ at, by: 'me', ...x.more, ...('undoes' in x.more ? { undoes: hers } : {}), ops: x.ops.map(({ seen, more, ...o }) => ({ ...o, ...more, ...(seen && devices[0].s.wrote(o.id, o.f) ? { over: [devices[0].s.wrote(o.id, o.f)!] } : {}) })) } as Change) }); continue; }
      if (x.t === 'days') { time += x.n * DAY; for (const [i, y] of devices.entries()) if (x.who & (1 << (i % 3))) y.s.trim(time - 30 * DAY); continue; }
      // The honest guest turns out to be hers. What it had not sent goes out as it was written.
      if (x.t === 'proven') { const y = devices[2]; if (guest) { guest = false; did(y, y.s.vouch('me')); } continue; }
      const D = devices[x.d], { s } = D;
      if (x.t === 'edit') { const r = s.get(x.id) ?? (x.id === 'new' && !s.forgotten.has('new') ? task('new', 'New') : undefined); if (r && !(x.f === 'state' && x.v.length === 3)) did(D, [s.commit('me', [{ ...r, [x.f]: x.v } as never])]); }
      else if (x.t === 'out') { if (s.get(x.id)) did(D, [s.commit('me', [{ id: x.id, gone: true }])]); }
      else if (x.t === 'forget') { if (s.get(x.id)) did(D, [s.forget(x.id, 'me')]); }
      else if (x.t === 'undo') { const cs = [...s.log.values()].filter((c) => !c.forget && !s.history.get(c.at)?.old); if (cs.length) did(D, [s.undo(cs[x.n % cs.length].at, 'me').change].filter((c) => c.ops.length)); }
      else if (x.t === 'back') { const { changes } = s.takeBack('me'); ended += changes.length; did(D, changes); }
      else if (x.t === 'push') push(D); else if (x.t === 'pull') pull(D, x.n);
      else if (x.t === 'restart') { const m = structuredClone(s.snapshot()), r = open(s.device).s; r.restore({ ...m, layers: structuredClone([...s.layer].map(([id, l]) => [id, [...l], s.below.get(id) ?? null] as never)), recs: structuredClone([...s.recs.values()]) }, structuredClone([...s.log].sort(([p], [q]) => (p < q ? -1 : 1)).map(([, c]) => c))); assert.equal(r.face(), s.face(), 'opened again'); D.s = r; }
      else if (x.t === 'copy') { push(D); pull(D); const f = new Store(`001${n++ % 10}`, () => time), m = mergeOf(f); for (const p of mergeOf(s).parts()) m.join(p); assert.equal(m.face(), mergeOf(s).face(), 'from a whole copy'); assert.equal(own(f), own(s)); if (devices.length < 5) devices.push({ s: f, cursor: rows.length, pending: [], joining: undefined }); }
      look(s);
    }
    for (let i = 0; i < 2; i++) for (const x of devices) { push(x); pull(x); } const faces = devices.map((x) => mergeOf(look(x.s)).face()); assert.deepEqual(faces, faces.map(() => faces[0])); assert.equal(own(devices[0].s), own(alone()), 'her own layer'); assert.equal(devices[1].s.face(), devices[2].s.face());
    laid += devices[0].s.standsOf().size; const { changes, left } = devices[0].s.takeBack('me'); did(devices[0], changes); push(devices[0]); for (const x of devices) pull(x);
    const want = alone(), still = (s: Store) => [...s.recs.values()].filter((r) => !r.gone && !left.includes(r.id) && Object.keys(r).length > 1).sort((p, q) => (p.id < q.id ? -1 : 1)); for (const x of devices) { assert.deepEqual(still(x.s), still(want)); assert.deepEqual([...x.s.standsOf().keys()].filter((id) => !left.includes(id)), [], 'nothing of theirs but what is named'); } for (const id of ['milk', 'rent', 'n1', 'pay', 'med']) assert.ok(!left.includes(id));
  }), { numRuns: Number(process.env.RUNS ?? 300) }); assert.ok(laid > 100 && ended > 20, `${laid} ${ended}`);
});
