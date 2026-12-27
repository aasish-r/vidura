// The card for a medicine (#192): what a model understood stands on it, and nothing rings or stops before "Right". Invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MedicineAct } from '@vidura/assistant';
import { medicineAct } from '../../assistant/src/medicine-act.ts';
import { addDays } from '@vidura/core';
import { createEngine } from './ai.ts';
import { asksRight, fileCard, onRecord, rowsFor, setOn } from '../src/medicine-card.ts';
import { agenda } from './medicines.ts';

const ms = (t: string, d = '2026-12-28') => Date.parse(`${d}T${t}:00+05:30`), D = '2026-12-28';
async function life(at = '18:00') {
  let now = ms(at), n = 0; const e = createEngine({ clock: () => now, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => ({ ok: false, why: 'late' }) }); await e.run({ do: 'ringing', ring: 'yes' });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'amma', role: 'person', name: 'Amma', by: 'vidura', via: 'said', made: `${D}T09:00` }]));
  const c = () => e.ctx(), rows = (...acts: Partial<MedicineAct>[]) => rowsFor(c(), acts.map((a) => medicineAct({ do: 'medicine', how: 'set', ...a })!));
  const right = (r: ReturnType<typeof rows>): string | undefined => { const recs = fileCard(c(), r, `said${++n}`, 'INR'); return recs && (e.change(() => e.store.commit(c().w.me, recs)) as unknown as { at: string }).at; };
  const rings = async () => [...new Set((await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && !x.after && x.at < ms('00:00', addDays(D, 4)) && !new Date(x.at + 19_800_000).toISOString().includes(':30:')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(5, 16).replace('T', ' ')))].sort();
  return { e, c, rows, right, rings, to: (t: string, d?: string) => { now = ms(t, d); }, on: () => onRecord(c()).map((x) => `${x.called} ${x.is.times.join('+')}${x.is.until ? ` until ${x.is.until}` : ''}`) };
}
test('a new medicine rings only after "Right", at all of its hours, until its last day, and one Undo takes all of it back', async () => {
  const l = await life(), r = l.rows({ name: 'Telma 40 mg', times: ['09:00', '21:00'], until: '2026-12-30' }); assert.deepEqual(r[0].lacks, []); assert.deepEqual(await l.rings(), []);
  l.right(r); assert.deepEqual(l.on(), ['Telma 40 mg 09:00+21:00 until 2026-12-30']); assert.deepEqual(await l.rings(), ['12-28 21:00', '12-29 09:00', '12-29 21:00', '12-30 09:00', '12-30 21:00']);
  const change = [...l.e.store.log.values()].at(-1)!.at; assert.ok((await l.e.run({ do: 'undo', change })).ok); assert.deepEqual(await l.rings(), []); assert.deepEqual(l.on(), []);
});
test('without an hour, a name or a day that can come nothing is filed, and the row says what is missing', async () => {
  const l = await life(); for (const [act, lack] of [[{ name: 'Telma' }, ['times']], [{ times: ['09:00'] }, ['name']], [{ name: 'Telma', times: ['09:00'], until: '2026-12-01' }, ['until']]] as [Partial<MedicineAct>, string[]][]) { const r = l.rows(act); assert.deepEqual(r[0].lacks, lack); assert.equal(l.right(r), undefined); } assert.deepEqual(l.on(), []);
  const r = l.rows({ name: 'Telma' }), done = setOn(l.c(), r[0], { key: 'm1', times: ['21:30'] }); assert.deepEqual(done.lacks, []); l.right([done]); assert.deepEqual(l.on(), ['Telma 21:30']);
});
test('a form that is none is asked for and never guessed', () => {
  assert.equal(medicineAct({ do: 'medicine', how: 'double' }), undefined); assert.equal(medicineAct('take Telma'), undefined);
  assert.deepEqual(medicineAct({ do: 'medicine', how: 'set', name: 'Telma', times: ['9 am', '21:00', '25:70'], on: [1, 9], from: '2026-13-40', until: '2026-12-30' }), { do: 'medicine', how: 'set', name: 'Telma', times: ['21:00'], on: [1], until: '2026-12-30', unsure: ['times', 'days', 'from'] });
});
test("somebody else's stands under their name, beside one's own of the same name, and each is changed by itself", async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00'] }, { name: 'Telma', who: 'Amma', times: ['20:00'] })); assert.deepEqual(l.on().sort(), ["Amma's Telma 20:00", 'Telma 09:00']);
  const hers = onRecord(l.c()).find((x) => x.is.who === 'amma')!; assert.equal(hers.is.name, 'Telma'); assert.equal(hers.is.whoName, 'Amma'); l.right(l.rows({ how: 'change', ref: hers.sign, times: ['21:00'] })); assert.deepEqual(l.on().sort(), ["Amma's Telma 21:00", 'Telma 09:00']);
});
test('a change shows what stood before, rings as before until "Right", and then only at the new hours', async () => {
  const l = await life(); l.right(l.rows({ name: 'Metformin', times: ['14:00', '20:00'] })); const [m] = onRecord(l.c()), before = await l.rings(), r = l.rows({ how: 'change', ref: m.sign, times: ['08:00', '21:00'] });
  assert.deepEqual(r[0].before?.times, ['14:00', '20:00']); assert.deepEqual(r[0].now.times, ['08:00', '21:00']); assert.deepEqual(await l.rings(), before);
  l.right(r); assert.deepEqual(l.on(), ['Metformin 08:00+21:00']); assert.deepEqual(await l.rings(), ['12-28 21:00', '12-29 08:00', '12-29 21:00', '12-30 08:00', '12-30 21:00', '12-31 08:00', '12-31 21:00']);
});
test('one hour less, one hour more, other days, another strength and another last day: each on the record that stands there', async () => {
  const l = await life(); l.right(l.rows({ name: 'Metformin', times: ['14:00', '20:00'] })); const go = (a: Partial<MedicineAct>) => l.right(l.rows({ how: 'change', ref: 'M1', ...a })), line = onRecord(l.c())[0].line;
  go({ times: ['20:00'] }); assert.deepEqual(l.on(), ['Metformin 20:00']); go({ times: ['08:00', '14:00', '20:00'] }); assert.deepEqual(l.on(), ['Metformin 08:00+14:00+20:00']); go({ dose: '500 mg' }); assert.deepEqual(l.on(), ['Metformin, 500 mg 08:00+14:00+20:00']); go({ dose: '850 mg' }); go({ until: '2027-01-05' }); assert.deepEqual(l.on(), ['Metformin, 850 mg 08:00+14:00+20:00 until 2027-01-05']); go({ until: '2027-01-08' });
  go({ times: ['20:00'], on: [1, 3] }); assert.deepEqual(onRecord(l.c())[0].is.on, [1, 3]); assert.deepEqual(await l.rings(), ['12-28 20:00', '12-30 20:00']); assert.equal(onRecord(l.c())[0].line, line); assert.equal(onRecord(l.c()).length, 1);
});
test('an end stops it now or after its last day, days that are left out come back, and no other medicine is touched', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00'] }, { name: 'Metformin', times: ['20:00'] })); const sign = (n: string) => onRecord(l.c()).find((x) => x.called === n)!.sign;
  l.right(l.rows({ how: 'pause', ref: sign('Telma'), from: '2026-12-29', until: '2026-12-30' })); assert.deepEqual((await l.rings()).filter((x) => x.endsWith('09:00')), ['12-31 09:00']);
  l.right(l.rows({ how: 'end', ref: sign('Metformin'), until: '2026-12-29' })); assert.deepEqual((await l.rings()).filter((x) => x.endsWith('20:00')), ['12-28 20:00', '12-29 20:00']); l.right(l.rows({ how: 'end', ref: sign('Telma') })); assert.ok(!(await l.rings()).some((x) => x.endsWith('09:00')));
});
test('what was taken today stays taken when its hour is changed', async () => {
  const l = await life('08:00'); l.right(l.rows({ name: 'Telma', times: ['09:00'] })); l.to('09:05'); const h = l.e.store.between(D, D).find((x) => x.slot)!; await l.e.run({ do: 'tick', id: h.id, done: true });
  l.right(l.rows({ how: 'change', ref: 'M1', times: ['10:00'] })); assert.deepEqual(await l.rings(), ['12-29 10:00', '12-30 10:00', '12-31 10:00']); assert.equal(l.e.store.between(D, D).filter((x) => x.slot && x.state === 'done').length, 1);
});
test('a sign that is on no record changes nothing: it is a new one, and its name is looked at', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00'] })); const r = l.rows({ how: 'end', ref: 'M7' }); assert.equal(r[0].how, 'set'); assert.ok(r[0].lacks.includes('name')); assert.equal(l.right(r), undefined); assert.deepEqual(l.on(), ['Telma 09:00']);
});
test('the card stands with its sentence: "Right" files what was set on it, "Not now" nothing, and what has changed meanwhile is shown first', async () => {
  const open = async (l: Awaited<ReturnType<typeof life>>, id: string, ...acts: Partial<MedicineAct>[]) => { const rows = l.rows(...acts); l.e.change(() => l.e.store.commit(l.c().w.me, [{ id, act: 'said', by: 'me', via: 'said', made: l.c().now, when: { day: l.c().today, start: l.c().now }, state: 'done', effects: [], text: 'invented', reply: { state: 'asking', medicines: rows, question: asksRight(rows) } } as never])); await l.e.idle(); return l.e.once('turn', { id }); };
  const l = await life(), t = await open(l, 'one', { name: 'Telma', times: ['09:00'] }, { name: 'Metformin' }); assert.equal(t.state, 'asking'); assert.equal(t.medicines?.rows.length, 2); assert.deepEqual(t.question?.options.map((o) => o.label), ['Look at it', 'Not now']);
  // On the day it is one question on top, with no "Right" where the card is not seen, and no button does it.
  assert.deepEqual((await l.e.once('day', { day: D })).asks?.map((x) => x.options.map((o) => o.key)), [['look', 'leave']]); for (const key of ['right', 'look']) assert.equal((await l.e.run({ do: 'choose', turn: 'one', key })).ok, false, key); assert.deepEqual(l.on(), []);
  // And it calls at the hour of the new one, without its name.
  const calls = (await agenda(l.e)).entries.filter((x) => new Date(x.at + 19_800_000).toISOString().slice(11, 16) === '09:00'); assert.ok(calls.length > 0); assert.ok(!JSON.stringify(calls).includes('Telma'));
  assert.equal((await l.e.run({ do: 'medicines', turn: 'one', rows: [{ key: 'm1' }, { key: 'm2' }] })).ok, false, 'an hour is missing'); assert.deepEqual(l.on(), []);
  const d = await l.e.run({ do: 'medicines', turn: 'one', rows: [{ key: 'm1', times: ['08:30'], dose: '2 tablets' }, { key: 'm2', off: true }] }); assert.ok(d.ok); assert.deepEqual(l.on(), ['Telma, 2 tablets 08:30']); assert.equal((await l.e.once('turn', { id: 'one' })).state, 'done'); assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(l.on(), []);
  l.right(l.rows({ name: 'Telma', times: ['09:00'] })); await open(l, 'two', { how: 'change', ref: 'M1', times: ['10:00'] }); assert.ok((await l.e.run({ do: 'medicines', turn: 'two', rows: null })).ok); assert.deepEqual(l.on(), ['Telma 09:00']);
  // Nothing is missing on this one, and still no button beside the card files it.
  await open(l, 'whole', { how: 'change', ref: 'M1', times: ['10:00'] }); for (const key of ['right', 'look']) assert.equal((await l.e.run({ do: 'choose', turn: 'whole', key })).ok, false, key); assert.deepEqual(l.on(), ['Telma 09:00']); assert.ok((await l.e.run({ do: 'choose', turn: 'whole', key: 'leave' })).ok); assert.deepEqual(l.on(), ['Telma 09:00']);
  await open(l, 'three', { how: 'change', ref: 'M1', times: ['10:00'] }); l.right(l.rows({ how: 'change', ref: 'M1', times: ['11:00'] })); const late = await l.e.run({ do: 'medicines', turn: 'three', rows: [{ key: 'm1' }] }); assert.equal(late.ok, false); assert.deepEqual(l.on(), ['Telma 11:00']); assert.deepEqual((await l.e.once('turn', { id: 'three' })).medicines?.rows[0].before?.times, ['11:00']);
});
test('two amounts of one medicine at one hour on different days both ring, and steps follow each other', async () => {
  const l = await life(); l.right(l.rows({ name: 'Warfarin', dose: '3 mg', times: ['20:00'], on: [1, 3, 5] }, { name: 'Warfarin', dose: '2 mg', times: ['20:00'], on: [0, 2, 4, 6] })); assert.deepEqual(await l.rings(), ['12-28 20:00', '12-29 20:00', '12-30 20:00', '12-31 20:00']); assert.equal(onRecord(l.c()).length, 2);
});
test('two rows that would take each other days away are not written at all, or a tablet would be silent that was just confirmed', async () => {
  const l = await life(), r = l.rows({ name: 'Warfarin', times: ['20:00'], on: [1, 3, 5] }, { name: 'Warfarin', times: ['20:00'], on: [0, 2, 4, 6] }); assert.equal(l.right(r), undefined); assert.deepEqual(l.on(), []);
});
test('called new, and it stands on record: it is shown as a change of that one, with its hours kept and what is unlike it to be looked at', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00'] })); const [more] = l.rows({ name: 'telma', times: ['21:00'] }); assert.equal(more.how, 'change'); assert.deepEqual(more.now.times, ['09:00', '21:00']); assert.deepEqual(more.before?.times, ['09:00']); assert.deepEqual(more.unsure, ['times']);
  const [days] = l.rows({ name: 'Telma', times: ['09:00'], on: [1] }); assert.deepEqual([days.how, days.now.on, days.before?.on, days.unsure], ['change', [1], [], ['days']]);
  // Hers of the same name is another one.
  assert.equal(l.rows({ name: 'Telma', who: 'Amma', times: ['09:00'] })[0].how, 'set');
});
test('one for when it is needed stands on record and never rings, can be given an hour, and ends', async () => {
  const l = await life(), r = l.rows({ name: 'Dolo 650', needed: true, times: ['09:00'] }); assert.deepEqual([r[0].lacks, r[0].now.times], [[], []]); l.right(r); assert.deepEqual(await l.rings(), []); assert.deepEqual(onRecord(l.c()).map((x) => [x.called, x.is.needed]), [['Dolo 650', true]]);
  l.right(l.rows({ how: 'change', ref: 'M1', times: ['21:00'] })); assert.deepEqual(l.on(), ['Dolo 650 21:00']); assert.equal((await l.rings())[0], '12-28 21:00'); l.right(l.rows({ how: 'change', ref: 'M1', needed: true })); assert.deepEqual(await l.rings(), []); assert.equal(onRecord(l.c())[0].is.needed, true);
  l.right(l.rows({ how: 'end', ref: 'M1' })); assert.deepEqual(onRecord(l.c()), []);
});

const DAYS_ON = async (l: Awaited<ReturnType<typeof life>>, from = D, n = 12) => [...l.e.ctx().s.between(from, addDays(from, n))].filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot).map((h) => `${h.when.start!.slice(5).replace('T', ' ')} ${l.e.ctx().s.find(h.thing)!.name}`).sort();
const each = (from: string, n: number, ...what: string[]) => Array.from({ length: n }, (_, i) => addDays(from as typeof D, i).slice(5)).flatMap((d) => what.map((w) => `${d} ${w}`)).sort();
test('another hour for one day only is for that day, and afterwards it rings as it did', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00', '21:00'] })); l.right(l.rows({ how: 'change', ref: 'M1', times: ['09:00', '22:30'], from: '2026-12-30', until: '2026-12-30' }));
  assert.deepEqual(await DAYS_ON(l, '2026-12-29', 3), ['12-29 09:00 Telma', '12-29 21:00 Telma', '12-30 09:00 Telma', '12-30 22:30 Telma', '12-31 09:00 Telma', '12-31 21:00 Telma', '01-01 09:00 Telma', '01-01 21:00 Telma'].sort());
  // Tonight only, and one hour less for two days.
  l.right(l.rows({ how: 'change', ref: 'M1', times: ['09:00', '23:00'], until: D })); assert.deepEqual((await DAYS_ON(l, D, 0)).filter((x) => x > '12-28 18'), ['12-28 23:00 Telma']); l.right([setOn(l.c(), l.rows({ how: 'change', ref: 'M1', times: ['09:00', '21:00'], from: '2027-01-02', until: '2027-01-03' })[0], { key: 'm1', times: ['21:00'] })]); assert.deepEqual(await DAYS_ON(l, '2027-01-01', 3), ['01-01 09:00 Telma', '01-01 21:00 Telma', '01-02 21:00 Telma', '01-03 21:00 Telma', '01-04 09:00 Telma', '01-04 21:00 Telma']);
  assert.deepEqual(onRecord(l.c())[0].is.times, ['09:00', '21:00']); assert.equal(onRecord(l.c())[0].is.until, undefined);
});
test('a new hour from a later day: the old one rings until the day before, and what follows is known', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00', '21:00'] })); l.right(l.rows({ how: 'change', ref: 'M1', times: ['09:00', '22:00'], from: '2027-01-02' }));
  assert.deepEqual(await DAYS_ON(l, '2026-12-29', 7), [...each('2026-12-29', 7, '09:00 Telma'), ...each('2026-12-29', 4, '21:00 Telma'), ...each('2027-01-02', 3, '22:00 Telma'), '01-05 09:00 Telma', '01-05 22:00 Telma'].filter((x, i, a) => a.indexOf(x) === i).sort());
  const [m] = onRecord(l.c()); assert.deepEqual([m.is.times, m.is.until, m.is.next], [['09:00', '21:00'], undefined, { from: '2027-01-02', times: ['09:00', '22:00'] }]);
  // Said anew before that day comes, the last word holds for all of it, and nothing rings beside it.
  l.right(l.rows({ how: 'change', ref: 'M1', times: ['08:00'] })); assert.deepEqual(await DAYS_ON(l, '2026-12-29', 7), each('2026-12-29', 8, '08:00 Telma'));
});
test('for a week twice as much, and then as before: no day is silent and none rings twice', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', dose: '1 tablet', times: ['09:00'] })); l.right(l.rows({ how: 'change', ref: 'M1', dose: '2 tablets', from: '2026-12-30', until: '2027-01-02' }));
  assert.deepEqual(await DAYS_ON(l, '2026-12-29', 6), ['12-29 09:00 Telma, 1 tablet', ...each('2026-12-30', 4, '09:00 Telma, 2 tablets'), '01-03 09:00 Telma, 1 tablet', '01-04 09:00 Telma, 1 tablet'].sort());
  const change = [...l.e.store.log.values()].at(-1)!.at; assert.ok((await l.e.run({ do: 'undo', change })).ok); assert.deepEqual(await DAYS_ON(l, '2026-12-29', 6), each('2026-12-29', 7, '09:00 Telma, 1 tablet'));
});
test('two amounts of one that is on record, on different days: each day has one, also today, when it has rung already', async () => {
  const l = await life('20:00'); l.right(l.rows({ name: 'Warfarin', times: ['19:00'], from: '2026-12-20' })); const old = onRecord(l.c())[0].line; l.e.change(() => l.e.store.commit(l.c().w.me, [...l.c().s.things('rhythm')].filter((t) => t.serves === old).map((t) => ({ ...t, rule: { ...t.rule!, from: '2026-12-20' as typeof D } }))));
  l.right(l.rows({ how: 'change', ref: 'M1', dose: '3 mg', times: ['19:00'], on: [1, 3, 5] }, { how: 'change', ref: 'M1', dose: '2 mg', times: ['19:00'], on: [0, 2, 4, 6] }));
  assert.deepEqual(await DAYS_ON(l, D, 7), ['12-28 19:00 Warfarin', '12-29 19:00 Warfarin, 2 mg', '12-30 19:00 Warfarin, 3 mg', '12-31 19:00 Warfarin, 2 mg', '01-01 19:00 Warfarin, 3 mg', '01-02 19:00 Warfarin, 2 mg', '01-03 19:00 Warfarin, 2 mg', '01-04 19:00 Warfarin, 3 mg'].sort());
  // Two rows that want the same hour of the same day are not written.
  const two = l.rows({ how: 'change', ref: onRecord(l.c()).find((x) => x.called.endsWith('3 mg'))!.sign, times: ['08:00'] }), before = l.e.store.face(); assert.equal(fileCard(l.c(), [two[0], { ...two[0], key: 'm2' }], 'x', 'INR'), undefined); assert.equal(l.e.store.face(), before);
});
test('one of two hours is left out for some days, or ends: the other one rings on. An hour that it does not have is asked about', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00', '21:00'] })); const r = l.rows({ how: 'pause', ref: 'M1', times: ['21:00'], from: '2026-12-29', until: '2026-12-30' }); assert.deepEqual(r[0].pause?.at, ['21:00']); l.right([setOn(l.c(), r[0], { key: 'm1' })]);
  assert.deepEqual(await DAYS_ON(l, '2026-12-29', 2), ['12-29 09:00 Telma', '12-30 09:00 Telma', '12-31 09:00 Telma', '12-31 21:00 Telma']);
  assert.deepEqual(l.rows({ how: 'pause', ref: 'M1', times: ['13:00'], from: '2026-12-29', until: '2026-12-30' })[0].lacks, ['times']); assert.deepEqual(l.rows({ how: 'end', ref: 'M1', times: ['13:00'] })[0].lacks, ['times']);
  l.right(l.rows({ how: 'end', ref: 'M1', times: ['21:00'], until: '2027-01-01' })); assert.deepEqual(await DAYS_ON(l, '2026-12-31', 3), ['12-31 09:00 Telma', '12-31 21:00 Telma', '01-01 09:00 Telma', '01-01 21:00 Telma', '01-02 09:00 Telma', '01-03 09:00 Telma'].sort());
});
test('one hour named of two, for one day or as the one that moves: the other one rings on', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00', '21:00'] })); assert.deepEqual(l.rows({ how: 'change', ref: 'M1', times: ['22:00'], from: '2026-12-29', until: '2026-12-29' })[0].now.times, ['09:00', '22:00']); assert.deepEqual(l.rows({ how: 'change', ref: 'M1', times: ['08:00'], one: true })[0].now.times, ['08:00', '21:00']);
  assert.deepEqual(l.rows({ how: 'change', ref: 'M1', times: ['08:00'] })[0].now.times, ['08:00'], 'all of its hours from now on, as the model gives them');
});
test('what stands so already is no change, and nothing is written', async () => {
  const l = await life(); l.right(l.rows({ name: 'Telma', times: ['09:00'] })); assert.deepEqual(fileCard(l.c(), l.rows({ how: 'change', ref: 'M1', times: ['09:00'] }), 'x', 'INR'), []);
});
