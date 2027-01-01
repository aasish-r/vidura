// What Vidura knows is a note with the tag Memory (docs/decisions/259). One that an older version wrote stands as one too, and nothing of it is lost or falls silent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Id, isMemory, isThing, keptForThem, memories, type Rec, Store, type Thing } from '@vidura/core';
import { life, type Life } from './acted.ts';
import { dayOf } from '../src/saved.ts';
import { nodeSql } from './node-sql.ts';

const TEN = '2026-12-17T10:00', line = (id: Id, name: string, more: object = {}): Rec => ({ id, role: 'known', name, by: 'x', via: 'said', made: TEN, ...more }) as Rec;
/** As the version before wrote it: with a role of its own, and no tag. */
const older = (l: Life, recs: Rec[]) => { const me = l.e.ctx().w.me; l.e.change(() => { const s = new Store('oldphone', () => Date.parse(`${TEN}:00Z`)); s.commit(me, recs.map((r) => ({ ...r, by: me, about: r.about === 'me' ? me : r.about }) as Rec)); l.e.store.join(s.snapshot()); }); };
const written = (l: Life, id: Id) => l.e.store.asWritten(id) as Thing, asked = async (l: Life, who: string) => { const t = await l.say(`What is ${who} allergic to?`, [{ do: 'ask_known', what: 'allergic', whose: who }]); return t.line ?? ''; };
const AMMA = { id: 'amma', role: 'person', name: 'Amma', by: 'x', via: 'said' } as Rec;

test('said today, it is a note with the tag Memory, about whoever it is, and no note of theirs', async () => {
  const l = await life(TEN); await l.say('Asha is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Asha' }]); const [m] = memories(l.e.store);
  assert.equal(written(l, m.id).role, 'note'); assert.deepEqual(m.tagWords, ['Memory']); assert.equal(m.about, l.e.store.things('person').find((p) => p.name === 'Asha')!.id); assert.ok(keptForThem(m));
  assert.ok(!(await l.e.once('notes', {})).items.some((x) => x.id === m.id)); assert.match(await asked(l, 'Asha'), /peanuts/i);
});
test('written by an older version: it warns, it is found, and it is not written over for what it is now', async () => {
  const l = await life(TEN); older(l, [AMMA, line('k1', 'Allergic to penicillin', { about: 'amma' }), line('k2', 'Likes lilies', { about: 'amma' })]);
  const m = l.e.store.find('k1')!; assert.ok(isMemory(m)); assert.equal(m.role, 'note'); assert.equal(written(l, 'k1').role, 'known'); assert.match(await asked(l, 'Amma'), /penicillin/i);
  const made = l.e.store.wrote('k1', 'role'); await l.e.run({ do: 'always', id: 'k1', on: true }); assert.equal(written(l, 'k1').role, 'known'); assert.equal(written(l, 'k1').tagWords, undefined); assert.equal(l.e.store.wrote('k1', 'role'), made, 'who it is about since, is read from this stamp');
  assert.match(await asked(l, 'Amma'), /penicillin/i); assert.equal(l.e.store.snapshot().recs.find((r) => r.id === 'k2' && isThing(r))!.id, 'k2');
});
test('an older one that is corrected: the old words stay as history, the new ones warn, and one Undo brings it back', async () => {
  const l = await life(TEN); older(l, [AMMA, line('k1', 'Allergic to penicillin', { about: 'amma' })]); const d = await l.e.run({ do: 'edit', id: 'k1', set: { name: 'Allergic to sulfa' } }); assert.ok(d.ok);
  assert.match(await asked(l, 'Amma'), /sulfa/i); assert.equal(l.e.store.find('k1')!.state, 'dropped'); assert.ok(isMemory(l.e.store.things('note').find((t) => t.replaces === 'k1')));
  await l.e.run({ do: 'undo', change: d.change! }); assert.match(await asked(l, 'Amma'), /penicillin/i); assert.doesNotMatch(await asked(l, 'Amma'), /sulfa/i);
});
test('shared, in the form of a version before: it warns as it did', async () => {
  const l = await life(TEN); older(l, [AMMA, { id: 'asha', role: 'person', name: 'Asha', by: 'x', via: 'said' } as Rec, line('k1', 'Amma is allergic to shellfish', { about: 'amma', with: 'asha' })]); assert.match(await asked(l, 'Amma'), /shellfish/i);
});
test('what is under the lock is no memory, and stands in no list of them', async () => {
  const l = await life(TEN); older(l, [line('sealed:pan', 'PAN', { about: 'me', sealed: true })]); assert.ok(!isMemory(l.e.store.find('sealed:pan'))); assert.equal(memories(l.e.store).length, 0); assert.ok(!(await l.e.once('notes', {})).items.length);
});
test('the tag taken off: a note of their own again, kept among their notes, and an allergy in it still warns', async () => {
  for (const old of [true, false]) {
    const l = await life(TEN); if (old) older(l, [AMMA, line('k1', 'Amma is allergic to penicillin', { about: 'amma' })]); else await l.say('Amma is allergic to penicillin', [{ do: 'avoid', what: 'Penicillin', whose: 'Amma' }]);
    const { id } = memories(l.e.store)[0], d = await l.e.run({ do: 'tag', id, name: 'Memory', on: false }); assert.ok(d.ok); assert.equal(memories(l.e.store).length, 0); assert.ok((await l.e.once('notes', {})).items.some((x) => x.id === id)); assert.match(await asked(l, 'Amma'), /penicillin/i, `${old}`);
    await l.e.run({ do: 'undo', change: d.change! }); assert.ok(isMemory(l.e.store.find(id)));
  }
});
test('two devices, one of them on the version before, each change the same line: both end alike and nothing is lost', async () => {
  const a = await life(TEN), b = await life(TEN); older(a, [AMMA, line('k1', 'Allergic to penicillin', { about: 'amma' })]); b.e.store.join(a.e.store.snapshot());
  await a.e.run({ do: 'tag', id: 'k1', name: 'Health', on: true }); b.e.store.commit(b.e.ctx().w.me, [{ ...written(b, 'k1'), always: true }]);
  const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); assert.equal(a.e.store.face(), b.e.store.face());
  for (const l of [a, b]) { const m = l.e.store.find('k1')!; assert.ok(isMemory(m)); assert.ok(m.always); assert.deepEqual(m.tagWords, ['Memory', 'Health']); assert.match(await asked(l, 'Amma'), /penicillin/i); }
});
test('the app was closed: a memory is there at the first look, with how they are called', async () => {
  const sql = nodeSql(), l = await life(TEN, { sql } as never); await l.say('Asha is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Asha' }]); await l.e.run({ do: 'address', as: 'madam' });
  for (const m of memories(l.e.store)) assert.equal(dayOf(written(l, m.id)), '', m.name); assert.equal(dayOf({ id: 'n', role: 'note', name: 'Tiles', by: 'x', via: 'said' }), null);
});
