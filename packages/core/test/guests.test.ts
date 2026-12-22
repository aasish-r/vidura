// What a guest wrote, and taking it back. The guest of the second half has an app of their own making, which says whatever helps them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Change, isWords, mergeOf, packChange, stampOf, Store, type Thing } from '../src/index.ts';
import { T } from '../src/make.ts';

const DAY = 86_400_000, NOW = Date.UTC(2026, 11, 22, 9), GUEST = '0005', OTHER = '0006', MINE = '0001', ALL = new Set([GUEST, OTHER]);
class Life {
  time = NOW; a = new Store(MINE, () => (this.time += 1000)); n = 0;
  constructor() { this.a.commit('me', [task('milk', 'Buy milk'), task('rent', 'Pay the rent'), T('n1', 'note', 'Tiles', { text: 'The blue tiles', by: 'me' })]); }
  /** A change as the guest's app sends it. */
  comes(ops: Change['ops'], more: Partial<Change> = {}, tag = GUEST) { this.time += 1000; return this.a.guest({ at: stampOf(this.time * 1000 + this.n++, tag), by: 'me', ops, ...more }, tag, ALL); }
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
  l.a.guest({ at: stampOf(l.time * 1000 + 9e6, '0002'), by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST, ALL); for (const at of [`zzzzzzzzzzz${GUEST}`, `ZZZZZZZZZZZ${GUEST}`, `${' '.repeat(10)}z${GUEST}`, stampOf((NOW + 900 * DAY) * 1000, GUEST)]) l.a.guest({ at, by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST, ALL); assert.equal(l.seen(), before);
  l.a.guest({ at: stampOf((NOW + 300 * DAY) * 1000, GUEST), by: 'me', ops: [l.to('milk', 'name', 'x')] }, GUEST, ALL); assert.equal(l.a.thing('milk').name, 'x'); l.back(); assert.equal(l.seen(), before, 'a clock that is wrong by a year is taken back like any other');
});
// Old records: the history has let go of what she wrote then, so only what this device noted when the guest's change came can say it.
for (const old of [false, true]) test(`what stood there before is what stood here, whatever the guest says it was${old ? ', also in what is older than the history' : ''}`, () => {
  const life = () => { const x = new Life(); if (old) { x.time += 90 * DAY; x.a.trim(x.time - 30 * DAY); assert.equal(x.a.log.get(x.a.wrote('milk', 'state')!)!.old, true); } return x; };
  const l = life(), before = l.seen(), evil = { was: 'Pay the thief', wasSrc: '0', src: '0' }; l.comes([l.to('rent', 'name', 'Pay me', evil)]); l.comes([l.to('rent', 'name', 'Pay me now', evil)]);
  // Said twice in one change, and one more that comes late with an older hour: neither may pass for what stood there before.
  l.comes([l.to('milk', 'state', 'done'), l.to('milk', 'state', 'dropped')]); const late = l.time * 1000; l.time += 60_000; l.comes([l.to('milk', 'name', 'second')]); l.a.guest({ at: stampOf(late, GUEST), by: 'me', ops: [{ id: 'milk', f: 'name', v: 'first' }] }, GUEST, ALL); l.a.guest({ at: stampOf(late + 1, OTHER), by: 'me', ops: [{ id: 'milk', f: 'name', v: 'other' }] }, OTHER, ALL);
  assert.equal(l.a.thing('milk').name, 'second'); l.back(); assert.equal(l.seen(), before);
  // The same in a field that keeps one version only: the late one loses, and says what stood there before itself, which was theirs as well.
  const k = life(), b3 = k.seen(), hour = k.time * 1000; k.time += 60_000; k.comes([k.to('milk', 'state', 'done')]); k.a.guest({ at: stampOf(hour, GUEST), by: 'me', ops: [k.to('milk', 'state', 'dropped')] }, GUEST, ALL); assert.equal(k.a.thing('milk').state, 'done'); k.back(); assert.equal(k.seen(), b3);
  // Made into something else and then taken out: still hers.
  const h = life(), b2 = h.seen(); h.comes([h.to('milk', 'role', 'note')]); h.comes([h.to('milk', 'gone', true, { over: [h.a.wrote('milk', 'name')!] })]); assert.equal(h.a.get('milk'), undefined); assert.equal(h.a.standsOf(ALL).size, 1); h.back(); assert.equal(h.seen(), b2); h.comes(made('new', 'x')); h.comes([h.to('new', 'gone', true, { over: [h.a.wrote('new', 'name')!] })]); assert.equal(h.a.standsOf(ALL).size, 0, 'made and taken out again is nothing');
  // A thing of theirs that says it had been there always is theirs all the same.
  const m = life(), b4 = m.seen(); m.comes(made('new', 'x').map((o) => ({ ...o, was: o.v, wasSrc: '0', src: '0' }))); m.back(); assert.equal(m.seen(), b4);
});
test('its thirty days run from the day it came, not from the day it says', () => {
  const l = new Life(), before = l.seen(), first = l.a.wrote('milk', 'name')!; void first; l.time += 60 * DAY; const old = stampOf((l.time - 45 * DAY) * 1000, GUEST); l.a.guest({ at: old, by: 'me', old: true, ops: [l.to('milk', 'name', 'Buy beer')] }, GUEST, ALL); assert.equal(l.a.thing('milk').name, 'Buy beer');
  l.a.trim(l.time - 30 * DAY); l.time += 20 * DAY; l.a.trim(l.time - 30 * DAY); l.back(); assert.equal(l.seen(), before);
  const m = new Life(); m.comes([m.to('milk', 'name', 'Buy beer')]); m.time += 31 * DAY; m.a.trim(m.time - 30 * DAY); assert.deepEqual(m.back(), { changes: [], left: ['milk'] }, 'after that it stays, and that is said'); assert.equal(m.a.log.get(m.a.wrote('milk', 'name')!)!.ops[0].was, undefined);
});
test('two versions of a person’s words: theirs goes, and hers stands again wherever it stood', () => {
  const l = new Life(), at = l.a.wrote('n1', 'text')!; l.comes([{ id: 'n1', f: 'text', v: 'Theirs, beside hers' }]); assert.equal(l.a.versions('n1', 'text').length, 1); assert.ok(at); l.back(); assert.equal(l.a.thing('n1').text, 'The blue tiles'); assert.equal(l.a.versions('n1', 'text').length, 0);
  const m = new Life(); m.comes([{ id: 'n1', f: 'text', v: 'Theirs' }]); m.time += 1000; m.a.commit('me', [{ ...m.a.thing('n1'), text: 'Hers, over theirs' } as Thing]); m.back(); assert.equal(m.a.thing('n1').text, 'Hers, over theirs');
});
test('a device that heard of it only in a whole copy does not know what stood there, and says so', () => {
  const l = new Life(); l.comes([l.to('milk', 'name', 'Buy beer')]); const b = new Store('0002', () => l.time); b.join(l.a.snapshot()); assert.equal(b.standsOf(ALL).size, 1); assert.deepEqual(b.takeBack(ALL, 'me'), { changes: [], left: ['milk'] }); assert.equal(b.thing('milk').name, 'Buy beer');
});
test('a life with thousands of changes goes back in pieces that can be sent', () => {
  const l = new Life(), before = l.seen(); for (let i = 0; i < 40; i++) l.comes(Array.from({ length: 50 }, (_, k) => made(`x${i}-${k}`, 'y'.repeat(400))).flat()); for (let i = 0; i < 3; i++) l.comes([{ id: 'milk', f: 'text', v: 'z'.repeat(300_000), over: l.a.wrote('milk', 'text') ? [l.a.wrote('milk', 'text')!] : [] }]);
  const { changes } = l.back(); assert.equal(l.seen(), before); for (const c of changes) assert.ok(packChange(c).length < 1_000_000);
});
