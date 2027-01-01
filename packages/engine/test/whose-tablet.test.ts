// One tablet of one person: one notice, and one "Taken" that marks it and nothing beside it (#84, a). Two people's tablets at one hour gave one ring, and one press marked both.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { createEngine, type Host } from '../src/host.ts';
import { life as begin } from './acted.ts';
import type { Entry } from '../src/phone.ts';
import { agenda, medicine, rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string) => Date.parse(`${at}:00+05:30`), base = { by: 'meera', via: 'said' as const, made: '2026-12-01T10:00' };
function life(...recs: Rec[]) {
  const t = { now: ms(`${DAY}T06:00`) }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); if (recs.length) e.change(() => e.store.commit(e.ctx().w.me, recs)); let n = 0;
  return { e, to: (at: string) => { t.now = ms(at); }, press: (about: string, at: string, button = 'taken') => e.take([{ id: `p${n++}`, at: ms(at), source: 'reminder', kind: 'answered', body: { entry: 'x', about, button } }], async () => null) };
}
const person = (id: string, name: string): Rec => ({ id, role: 'person', name, ...base }) as Rec;
const of = (who: string | undefined, name: string, at: string, id: string): Rec[] => medicine(name, at, {}, id).map((r) => (who ? { ...r, about: who } : r) as Rec);
const marked = (e: Host) => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && isDose(e.store, h) && h.state === 'done').map((h) => e.store.find(h.thing)!.name).sort();
const first = async (e: Host) => (await rings(e)).filter((x) => x.about!.startsWith(`dose@${DAY}`) && x.id.endsWith('/0'));
const saying = (x: Entry) => [x.locked, x.body ?? '', x.buttons[0].open ?? x.buttons[0].label, x.buttons[0].whileLocked ? 'also locked' : 'opened first'];
const at8 = async (e: Host) => (await first(e)).map(saying).sort();

test('mine and Amma\'s at one hour, said in one sentence: two notices, each says whose, and one "Taken" marks one', async () => {
  for (const mine of [true, false]) {
    const l = await begin(`${DAY}T06:00`); await l.say('both at eight', [{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['20:00'] }, { do: 'task', medicine: 'yes', name: 'BP tablet', whose: 'Amma', times: ['20:00'] }]); const all = await first(l.e);
    assert.deepEqual(all.map(saying).sort(), [['A tablet for somebody else, 20:00', 'Amma\'s BP tablet', 'Taken: Amma', 'also locked'], ['Medicine, 20:00', 'Yours: Metformin', 'Taken', 'also locked']]);
    const hit = all.find((x) => (x.body === 'Yours: Metformin') === mine)!; l.to('20:01'); await l.e.take([{ id: 'p', at: ms(`${DAY}T20:01`), source: 'reminder', kind: 'answered', body: { entry: 'x', about: hit.about!, button: 'taken' } }], async () => null); assert.deepEqual(marked(l.e), [mine ? 'Metformin' : "Amma's BP tablet"]);
    const a = await agenda(l.e); assert.ok(a.over.includes(hit.about!)); const left = a.entries.filter((x) => x.about?.startsWith(`dose@${DAY}T20:00`)); assert.deepEqual([...new Set(left.map((x) => x.about))], [all.find((x) => x !== hit)!.about], 'the other one goes on ringing');
  }
});
test('a dose that was said is marked for the one it names: mine never for hers, hers never for mine, and "all of them" is one\'s own', async () => {
  const set = async () => { const l = await begin(`${DAY}T06:00`); await l.say('three', [{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['08:00'] }, { do: 'task', medicine: 'yes', name: 'Metformin', whose: 'Amma', times: ['08:00'] }]); l.to('08:05'); return l; };
  for (const [of, other] of [['Metformin', "Amma's Metformin"], ["Amma's Metformin", 'Metformin']]) { const l = await set(); await l.say('taken', [{ do: 'done', medicine: 'yes', of }]); assert.deepEqual(marked(l.e), [of]); assert.ok((await first(l.e)).length === 1 && l.open(DAY).join().endsWith(other)); await l.say('undo', [{ do: 'undo' }]); assert.deepEqual(marked(l.e), []); assert.equal((await first(l.e)).length, 2, 'both ring again'); }
});
test('two of my own: the medicine is named on the open phone, and a locked phone has no "Taken" for two that look alike', async () => {
  const l = life(...of(undefined, 'BP tablet', '08:00', 'bp'), ...of(undefined, 'Thyroid tablet', '08:00', 'thy')); assert.deepEqual(await at8(l.e), [['Tablet, 08:00', 'BP tablet', 'Taken: BP tablet', 'opened first'], ['Tablet, 08:00', 'Thyroid tablet', 'Taken: Thyroid tablet', 'opened first']]);
  l.to(`${DAY}T08:01`); await l.press(`dose@${DAY}T08:00#bpday`, `${DAY}T08:01`); assert.deepEqual(marked(l.e), ['BP tablet']); l.to(`${DAY}T07:00`); assert.deepEqual(await at8(l.e), [['Tablet, 08:00', 'Thyroid tablet', 'Taken', 'also locked']], 'it says which one it is, and its button needs no name any more');
});
test('one medicine of two people is two tablets, and Amma\'s alone still says whose it is', async () => {
  const two = life(person('amma', 'Amma'), ...of(undefined, 'Metformin', '08:00', 'mine'), ...of('amma', 'Metformin', '08:00', 'hers')); assert.deepEqual(await at8(two.e), [['A medicine for somebody else, 08:00', 'Amma: Metformin', 'Taken: Amma', 'also locked'], ['Medicine, 08:00', 'Yours: Metformin', 'Taken', 'also locked']]);
  assert.deepEqual(await at8(life(person('amma', 'Amma'), ...of('amma', 'BP tablet', '08:00', 'hers')).e), [['A tablet for somebody else, 08:00', 'Amma: BP tablet', 'Taken: Amma', 'also locked']]);
  assert.deepEqual(await at8(life(person('amma', 'Amma'), ...of('amma', 'BP tablet', '08:00', 'a'), ...of('amma', 'Iron tablet', '08:00', 'b')).e), [['A tablet for somebody else, 08:00', 'Amma: BP tablet', 'Taken: Amma: BP tablet', 'opened first'], ['A tablet for somebody else, 08:00', 'Amma: Iron tablet', 'Taken: Amma: Iron tablet', 'opened first']]);
});
test('one medicine that two devices wrote down is one notice, and one press marks it on both', async () => {
  const l = life(...of(undefined, 'Metformin', '08:00', 'a'), ...of(undefined, 'metformin', '08:00', 'b')), all = await first(l.e); assert.equal(all.length, 1); await l.press(all[0].about!, `${DAY}T08:01`); assert.equal(marked(l.e).length, 2);
});
test('a notice from before each tablet had its own: it counts for one person\'s, and for two people\'s it marks nothing, and each rings', async () => {
  const both = life(person('amma', 'Amma'), ...of(undefined, 'Metformin', '08:00', 'mine'), ...of('amma', 'BP tablet', '08:00', 'hers')); both.to(`${DAY}T08:01`); await both.press(`dose@${DAY}T08:00`, `${DAY}T08:01`); assert.deepEqual(marked(both.e), []); assert.equal((await first(both.e)).length, 2);
  assert.ok(!(await agenda(both.e)).over.includes(`dose@${DAY}T08:00`)); const own = life(...of(undefined, 'BP tablet', '08:00', 'bp'), ...of(undefined, 'Thyroid tablet', '08:00', 'thy')); await own.press(`dose@${DAY}T08:00`, `${DAY}T08:01`); assert.deepEqual(marked(own.e), ['BP tablet', 'Thyroid tablet'], '"Two tablets" stood on it');
});
test('two tablets at one minute: while the hour of the second is asked nothing of my ring changes; then its ring is another one beside mine, and its "Taken" marks that one', async () => {
  const l = await begin(`${DAY}T06:00`); await l.say('bp', [{ do: 'task', medicine: 'yes', name: 'BP tablet', times: ['18:00'] }]); const alone = await at8(l.e); await l.asks('thyroid tablet', [{ do: 'task', medicine: 'yes', name: 'Thyroid tablet' }]); assert.deepEqual(await at8(l.e), alone, 'a question that nobody has answered changes nothing');
  const ask = (await agenda(l.e)).entries.filter((x) => x.about?.startsWith('hour@')); assert.ok(ask.length > 0, 'and it calls'); assert.ok(ask.every((x) => !/thyroid/i.test(x.locked) && !x.buttons.some((b) => b.key === 'taken')));
  await l.say('at six', [{ do: 'task', medicine: 'yes', name: 'Thyroid tablet', times: ['18:00'] }], { answers: true } as never); assert.equal((await first(l.e)).length, 2); assert.ok(!(await agenda(l.e)).entries.some((x) => x.about?.startsWith('hour@')));
  const late = (await first(l.e)).find((x) => /thyroid/i.test(x.body ?? ''))!; l.to('18:01'); await l.e.take([{ id: 'p', at: ms(`${DAY}T18:01`), source: 'reminder', kind: 'answered', body: { entry: 'x', about: late.about!, button: 'taken' } }], async () => null); assert.deepEqual(marked(l.e), ['Thyroid tablet']); const a = await agenda(l.e); assert.ok(a.over.includes(late.about!)); assert.equal((await first(l.e)).length, 1);
});
test('dice: whoever takes what at whichever minute, a press marks one tablet of one person, and no two that look alike have a "Taken" on a locked phone', async () => {
  let seed = 7; const d = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, people = [undefined, undefined, 'amma', 'papa'], names = ['BP tablet', 'Metformin', 'Iron tablet', 'Thyronorm'];
  for (let run = 0; run < 120; run++) {
    const l = life(person('amma', 'Amma'), person('papa', 'Papa')), made = Array.from({ length: 1 + d(5) }, (_, i) => ({ who: people[d(4)], name: names[d(4)], at: ['08:00', '09:00'][d(2)], id: `m${i}` })); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, made.flatMap((m) => of(m.who, m.name, m.at, m.id))));
    const same = (a: typeof made[0], b: typeof made[0]) => a.who === b.who && a.name === b.name && a.at === b.at, tablets = made.filter((m, i) => made.findIndex((x) => same(x, m)) === i), all = await first(l.e); assert.equal(all.length, tablets.length);
    const locked = all.filter((x) => x.buttons[0].whileLocked).map((x) => x.locked), look = all.map((x) => x.locked.replace('Medicine', 'Tablet').replace('medicine', 'tablet')); assert.equal(new Set(locked).size, locked.length); for (const [i, x] of all.entries()) if (x.buttons[0].whileLocked) assert.equal(look.filter((y) => y === look[i]).length, 1, x.locked);
    for (const x of all) assert.ok(!/amma|papa|bp|metformin|iron|thyro/i.test([x.title, x.locked, x.go, ...x.buttons.map((b) => b.label)].join()), JSON.stringify(x)); assert.equal(new Set(all.map((x) => `${x.at} ${x.body}`)).size, all.length, 'on an open phone each says something else');
    const x = all[d(all.length)], m = made.find((y) => x.about!.endsWith(`#${y.id}day`))!; await l.press(x.about!, `${DAY}T10:00`); assert.deepEqual(marked(l.e), made.filter((y) => same(y, m)).map((y) => y.name).sort()); assert.equal((await rings(l.e)).filter((y) => y.about === x.about).length, 0);
  }
});
