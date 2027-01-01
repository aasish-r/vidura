// Medicines. Somebody's health hangs on these: a dose never moves, drops or clashes because of something else, the record says what is a medicine,
// and nothing about one is ever weighed. Every test here looks at what would ring, because that is what a person relies on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Rec, Store, weigh } from '@vidura/core';
import { type Act, life as begin, ms } from './acted.ts';
import { file } from '../src/deeds.ts';
import { medicine, minuteOf, rings } from './medicines.ts';

const TODAY = '2026-12-17', NEXT = '2026-12-18', THIRD = '2026-12-19', of = 'Thyronorm', ONE: Act = { do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['20:00'] }, HOUR = () => medicine('Thyronorm', '20:00', { rule: { freq: 'day', from: '2026-12-01', at: '20:00', minutes: 60 } });
/** A Thursday at 16:40, unless it is moved. `set`: said a week before, or records as they stand. */
async function life(set: Act[] | Rec[] = [ONE], at = '16:40') { const l = await begin('2026-12-10T05:00'); if (set.length) { if ('do' in set[0]) await l.say('set', set as Act[]); else l.e.change(() => l.e.store.commit(l.e.ctx().w.me, set as Rec[])); } l.to(`${TODAY}T${at}`); return l; }
const D = { day: TODAY, until: TODAY };

test('a film over a medicine: the film goes over it, and it rings as before', async () => {
  for (const at of ['19:30', '20:00', '20:15']) {
    // Older records gave a medicine an hour of the day, as a class has one. Such a record is there to stay.
    const l = await life(HOUR()), was = await rings(l.e); assert.ok(was.length); const t = await l.say('Should I go to a film tonight?', [{ do: 'choice', what: 'Film', kind: 'go', day: TODAY, time: at }]); assert.ok(!JSON.stringify((t.futures ?? []).map((f) => f.costs)).includes('Thyronorm'), 'a medicine is no cost of a film');
    if (t.futures) assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok); assert.deepEqual(await rings(l.e), was, `a film at ${at}`); assert.deepEqual(l.open(TODAY), ['17 20:00 Thyronorm']);
  }
});
test('a full day to be placed goes around no medicine, and moves none', async () => {
  const l = await life(HOUR()), was = await rings(l.e); await l.say('plan my week', [{ do: 'plan_week' }]); await l.e.run({ do: 'place', ids: 'all', from: TODAY, to: '2026-12-23' }); assert.deepEqual(await rings(l.e), was);
});
test('to skip, move or double a medicine on record is never weighed, whatever it is called', async () => {
  for (const name of ['Thyronorm', 'Dinner pill', 'Film coated tablet']) for (const kind of ['skip', 'move', 'go', 'buy'] as const) { const l = await life([{ ...ONE, name }]), was = await rings(l.e), t = await l.say('Can I skip it tonight?', [{ do: 'choice', of: name, what: name, kind, day: TODAY }]); assert.equal(t.futures, undefined, `${name}, ${kind}`); assert.match(t.line!, /pharmacist/); assert.deepEqual(await rings(l.e), was); }
});
test('behind the words there is a second door: nothing that names a dose is weighed, moved or left out by a plan', async () => {
  const l = await life(HOUR()), id = `thyronormday@${TODAY}`, w = { s: l.e.store, now: ms(`${TODAY}T16:40`) / 60_000, zone: 'Asia/Kolkata', me: l.e.ctx().w.me }; assert.deepEqual(weigh(w, { label: 'x', drop: [id] }).does, []); assert.deepEqual(weigh(w, { label: 'x', move: [{ id, to: { day: NEXT, start: `${NEXT}T09:00` } }] }).does, []);
  const film = weigh(w, { label: 'x', add: [{ name: 'Film', minutes: 170, when: { day: TODAY, start: `${TODAY}T19:00`, minutes: 170 } }] }); assert.ok(!film.costs.some((x) => 'id' in x && x.id === id) && !film.does.some((x) => x.id === id));
  // The AI did not say that it is one: half a name is near enough for a search, and no reason to weigh a dose.
  const t = await l.say('Can I skip thyro tonight?', [{ do: 'choice', what: 'Skip thyro', kind: 'skip', day: TODAY, medicine: 'no' }]); assert.ok(!t.futures?.some((f) => /thyronorm/i.test(JSON.stringify(f)))); assert.deepEqual(l.open(TODAY), ['17 20:00 Thyronorm']);
});
test('a medicine said by its brand alone rings twice, shows no name on a locked phone, and outlives a cleared day', async () => {
  const l = await life([{ ...ONE, name: 'Korvanil' }]); assert.deepEqual((await rings(l.e)).slice(0, 2).map((x) => new Date(x.at + 19_800_000).toISOString().slice(11, 16)), ['20:00', '20:30']); for (const x of (await l.agenda()).entries) { assert.ok(!/korvanil/i.test([x.title, x.locked, ...x.buttons.map((b) => b.label)].join()), 'no name on a locked phone'); if (x.about?.startsWith('dose@')) assert.equal(x.body, 'Korvanil', 'and on an open one which it is'); }
  const was = await rings(l.e); await l.e.run({ do: 'clear', day: TODAY }); assert.deepEqual(await rings(l.e), was);
});
test('a reading, a test or an illness marks no medicine as taken', async () => {
  for (const [name, act] of [['BP pill', { do: 'log', what: 'BP 130/80' }], ['BP pill', { do: 'log', what: 'BP', n: 130, unit: 'mmHg' }], ['Thyroid tablet', { do: 'log', what: 'Thyroid test' }], ['Migraine tablet', { do: 'log', what: 'Migraine' }], ['Dinner pill', { do: 'log', what: 'Dinner with Asha', who: 'Asha' }], ['Run-down syrup', { do: 'log', what: 'Run', n: 5, unit: 'km' }]] as [string, Act][]) { const l = await life([{ ...ONE, name }]), was = await rings(l.e); await l.say('x', [act]); assert.deepEqual(await rings(l.e), was, name); assert.deepEqual(l.open(TODAY), [`17 20:00 ${name}`]); }
  const l = await life([{ ...ONE, name: 'Running nose tablet' }]), was = await rings(l.e), at = ms(`${TODAY}T07:00`); await l.e.take([{ id: 'x1', at: ms(`${TODAY}T09:00`), source: 'exercise', kind: 'sessions', body: { from: ms('2026-12-16T00:00'), to: ms(`${NEXT}T00:00`), sessions: [{ from: at, to: at + 1_800_000, what: 'running' }] } }], async () => null); assert.deepEqual(await rings(l.e), was, 'a run from the phone is no tablet');
});
test('buying a medicine is an errand, and touches no dose', async () => {
  for (const act of [{ do: 'task', what: 'Buy Thyronorm', day: NEXT }, { do: 'spend', what: 'Thyronorm', sum: '400' }, { do: 'choice', what: 'Buy Thyronorm', kind: 'buy', medicine: 'no' }] as Act[]) { const l = await life(), was = await rings(l.e); await l.say('x', [act]); assert.deepEqual(l.meds(), ['Thyronorm 20:00'], act.do); assert.deepEqual(await rings(l.e), was); }
});
test('taken and left out are plain records of the dose that is meant, and are never mixed up', async () => {
  for (const [act, at, want, today] of [[{ do: 'done', medicine: 'yes', of }, '20:10', ['17 20:10 Thyronorm done'], 0], [{ do: 'done', of }, '20:10', ['17 20:10 Thyronorm done'], 0], [{ do: 'drop', medicine: 'yes', kind: 'missed', of }, '20:10', ['17 20:00 Thyronorm skipped'], 0], [{ do: 'drop', medicine: 'yes', of, ...D }, '20:10', ['17 20:00 Thyronorm skipped'], 0], [{ do: 'done', medicine: 'yes', of }, '10:00', ['17 20:00 Thyronorm planned'], 2]] as [Act, string, string[], number][]) { const l = await life([ONE], at); await l.say('x', [act]); assert.deepEqual(l.all(TODAY), want, `${act.do} at ${at}`); const all = (await rings(l.e)).map(minuteOf); assert.equal(all.filter((x) => x === `dose@${TODAY}T20:00`).length, today); assert.equal(all.filter((x) => x === `dose@${NEXT}T20:00`).length, 2, 'only that one'); }
  // What was said of a dose stands on it when no hour was settled: the nearest one is taken.
  const l = await life([ONE], '20:10'), filed = (left: boolean) => file(l.e.ctx(), [{ do: 'log', what: of, dose: of, when: { day: TODAY }, ...(left ? { left: true as const } : {}) }], 'said', 'INR').recs.flatMap((r) => ('act' in r && r.act === 'do' ? [r.state] : [])); assert.deepEqual([filed(true), filed(false)], [['skipped'], ['done']]);
});
test('what the person orders for a medicine is done, and only that: another hour, today left out, an end', async () => {
  const run = async (act: Act) => { const l = await life(); await l.say('x', [act]); return [TODAY, NEXT, THIRD].map((d) => l.open(d).map((x) => x.slice(3, 8)).join()); };
  assert.deepEqual(await run({ do: 'move', medicine: 'yes', of, times: ['21:00'] }), ['21:00', '21:00', '21:00']); assert.deepEqual(await run({ do: 'move', medicine: 'yes', of, times: ['21:00'], ...D }), ['21:00', '20:00', '20:00']); assert.deepEqual(await run({ do: 'drop', medicine: 'yes', of }), ['', '', '']); assert.deepEqual(await run({ do: 'drop', medicine: 'yes', of, day: NEXT, until: NEXT }), ['20:00', '', '20:00']);
  // One left out and one doubled is nobody's to arrange here.
  for (const act of [{ do: 'move', of, day: NEXT }, { do: 'move', medicine: 'yes', of, day: NEXT, until: NEXT }] as Act[]) assert.deepEqual(await run(act), ['20:00', '20:00', '20:00'], JSON.stringify(act)); const l = await life(HOUR()); assert.equal((await l.e.run({ do: 'move', id: `thyronormday@${TODAY}`, day: NEXT })).ok, false, 'nor by hand'); assert.deepEqual(l.open(TODAY), ['17 20:00 Thyronorm']);
});
test('said twice, on one device or on two, one medicine rings as one', async () => {
  const one = await life([]); for (let i = 0; i < 2; i++) await one.say('insulin at 8 pm', [{ ...ONE, name: 'Insulin' }]); assert.deepEqual(one.open(TODAY), ['17 20:00 Insulin']); assert.deepEqual(one.meds(), ['Insulin 20:00']);
  const two = await life([]), tablet = new Store('tablet', () => ms(`${TODAY}T16:41`)); await two.say('insulin at 8 pm', [{ ...ONE, name: 'Insulin' }]); tablet.commit(two.e.ctx().w.me, medicine('insulin', '20:00', { rule: { freq: 'day', from: TODAY, at: '20:00' } })); two.e.change(() => two.e.store.join(tablet.snapshot()));
  assert.deepEqual((await rings(two.e)).filter((x) => minuteOf(x) === `dose@${TODAY}T20:00`).map((x) => x.title), ['Medicine, 20:00', 'Medicine, 20:00']);
});
test('two sentences for one medicine: undoing the first, or forgetting its line on another device, loses no ring of the second', async () => {
  const l = await life([]), a = await l.say('at seven', [{ ...ONE, times: ['19:00'] }]); await l.say('at nine as well', [{ do: 'move', medicine: 'yes', of, times: ['19:00', '21:00'] }]); assert.deepEqual(l.open(TODAY), ['17 19:00 Thyronorm', '17 21:00 Thyronorm']); await l.undo(a); assert.ok(l.open(TODAY).includes('17 21:00 Thyronorm'), l.open(TODAY).join());
  const lost = await life([medicine('Thyronorm', '20:00')[1]]); assert.equal((await rings(lost.e)).filter((x) => minuteOf(x) === `dose@${TODAY}T20:00`).length, 2, 'a medicine without its line still rings'); for (const [v, i] of [['day', { day: TODAY }], ['track', { page: 'body' }], ['health', {}]] as const) await lost.e.once(v, i as never);
});
test('a medicine renamed is one medicine under its new name, and one that is forgotten rings no more', async () => {
  const l = await life(HOUR()), was = await rings(l.e); await l.e.run({ do: 'edit', id: 'thyronorm', set: { name: 'Eltroxin' } }); assert.deepEqual([l.e.store.thing('thyronorm').name, l.e.store.thing('thyronormday').name], ['Eltroxin', 'Eltroxin']); assert.deepEqual(await rings(l.e), was.map((x) => ({ ...x, body: 'Eltroxin' })), 'the same rings under the new name'); await l.say('at nine', [{ do: 'move', medicine: 'yes', of: 'Eltroxin', times: ['21:00'] }]); assert.deepEqual(l.open(NEXT), ['18 21:00 Eltroxin']);
  await l.e.run({ do: 'forget', id: 'thyronorm' }); assert.deepEqual(await rings(l.e), []);
});
test('"no, Eltroxin" puts the medicine right, every day of it, and it is one', async () => {
  const l = await life([]); await l.say('x', [ONE]); await l.say('No, Eltroxin', [{ do: 'move', medicine: 'yes', of, name: 'Eltroxin' }]); assert.deepEqual([l.meds(), l.open(TODAY, NEXT)], [['Eltroxin 20:00'], ['17 20:00 Eltroxin', '18 20:00 Eltroxin']]);
});
test('one evening\'s tablet rings like any other, at the hour that was said, that evening alone', async () => {
  const l = await life([]); await l.say('x', [{ do: 'task', medicine: 'yes', name: 'Crocin', times: ['21:00'], ...D }]); assert.deepEqual(l.open(TODAY, THIRD), ['17 21:00 Crocin']); assert.equal((await rings(l.e)).length, 2);
});
test('a course that is over is not among those that can be meant, and one more of it is written down and not lost', async () => {
  const course = medicine('Crocin', '20:00', { rule: { freq: 'day', from: '2026-12-10', until: '2026-12-15', at: '20:00' } }), l = await life([...course, ...HOUR()], '20:10'); assert.deepEqual(l.meds(), ['Thyronorm 20:00']);
  await l.say('Took Crocin', [{ do: 'done', medicine: 'yes', name: 'Crocin' }]); assert.deepEqual(l.open(TODAY), ['17 20:00 Thyronorm'], 'and the other one is not marked by it'); assert.ok(l.haps().some((h) => h.state === 'done' && h.when.start === `${TODAY}T20:10` && h.effects.some((f) => f.thing === 'crocin' && f.unit === 'dose')), 'as a dose of that medicine'); assert.deepEqual(l.open(NEXT), ['18 20:00 Thyronorm']);
});
test('"undo" takes back what was said last, and reaches past it to a medicine only with a yes', async () => {
  const l = await life([]), add = () => l.say('Korvanil at 8 pm', [{ ...ONE, name: 'Korvanil' }]), undo = () => l.say('undo', [{ do: 'undo' }]); await add(); assert.equal(l.open(TODAY).length, 1); assert.match((await undo()).line!, /Korvanil/); assert.deepEqual(await rings(l.e), [], 'said last, it is taken back');
  await add(); const was = await rings(l.e); await l.say('Lunch 450', [{ do: 'spend', what: 'Lunch', sum: '450' }]); assert.match((await undo()).line!, /Lunch/); assert.deepEqual(await rings(l.e), was);
  // It used to say that there was nothing to take back, which was not so (#75, 8). Now it names the medicine, and nothing changes before a yes.
  const q = await undo(); assert.equal(q.state, 'asking', q.line); assert.match(q.question!.text, /Korvanil/); assert.deepEqual(await rings(l.e), was, 'a second one stops before the medicine'); await l.tap(q, 'leave'); assert.deepEqual(await rings(l.e), was);
  assert.ok((await l.e.run({ do: 'forget', id: [...l.e.store.things('rhythm')].find((t) => t.name === 'Korvanil')!.id })).ok); assert.deepEqual(l.open(TODAY), [], 'by its own name it goes');
});
test('a medicine that is not for every day, left out or taken on a day that is over, is written down on that day', async () => {
  for (const [act, state] of [[{ do: 'drop', kind: 'missed' }, 'skipped'], [{ do: 'done' }, 'done']] as const) { const l = await life([{ ...ONE, name: 'Alendronate', every: 'week', on: [3] }], '10:00'); await l.say('yesterday', [{ ...act, medicine: 'yes', of: 'Alendronate', day: '2026-12-16' }]); assert.deepEqual(l.all('2026-12-16').map((x) => x.split(' ').at(-1)), [state]); assert.deepEqual(l.open('2026-12-23'), ['23 20:00 Alendronate']); }
});
test('a medicine of another name is written down as it was said, and marks none of those on record', async () => {
  for (const act of [{ do: 'done', medicine: 'yes', name: 'Crocin' }, { do: 'done', medicine: 'yes', name: 'Blood pressure tablet', time: '20:00' }, { do: 'drop', medicine: 'yes', kind: 'missed', name: 'Crocin' }] as Act[]) { const l = await life([ONE], '20:10'), t = await l.say('x', [act]); assert.deepEqual(l.all(TODAY), ['17 20:00 Thyronorm planned'], JSON.stringify(act)); assert.ok(t.line); }
});
