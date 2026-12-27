// What is said of a medicine is held against the records before anything is written, as for everything else (#88, proposal 038).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, canon, doseName, isDose, type Rec } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], OTHER = () => medicine('Thyronorm', '07:00');
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(at: string, ...recs: Rec[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at); await e.run({ do: 'connect', source: 'model', on: true });   // the answer to the very first sentence has words of its own, so where more than the medicine counts another one goes before
  const next = async (n = 3) => (await rings(e)).filter((x) => x.id.endsWith('/0')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(8, 16)).slice(0, n);
  const rules = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && isDose(e.store, x)).map((x) => `${doseName(e.store, x)} ${x.rule!.at}`).sort();
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; const x = await e.say(words); await e.idle(); return e.once('turn', { id: x.id }); };
  const tap = async (id: string, label: string) => { const o = (await e.once('turn', { id })).question!.options.find((x) => x.label === label); assert.ok(o, label); await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); return e.once('turn', { id }); };
  /** Open doses of a medicine, day by day. */
  const open = (days = 9) => e.store.between(DAY, addDays(DAY, days)).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && isDose(e.store, h)).map((h) => `${doseName(e.store, h)} ${h.when.start}`).sort();
  const to = (hour: string, day = DAY) => { t.now = ms(hour, day); e.tick(); };
  return { e, next, rules, say, tap, open, to };
}
test('no medicine comes to have two doses at one minute', async () => {
  const l = await life('06:00', ...TWO()), t = await l.say('Move Metformin to 8 pm today'), was = l.open(); assert.equal(t.state, 'asking'); const a = await l.tap(t.id, 'Metformin, 08:00');
  assert.equal(a.line, 'I changed nothing. Metformin rings at 08:00, 20:00 as before.'); assert.equal(a.change, undefined); assert.deepEqual(l.open(), was);
  const m = await life('06:00', ...TWO()); await m.say("Move this morning's Metformin to 9 am"); const then = m.open(); await m.say('No, 8 pm', A('correct', { time: '20:00' })); assert.deepEqual(m.open(), then, 'the hour it had before that sentence');
});
test('of one medicine everything that was said is done, or nothing', async () => {
  const l = await life('06:00', ...TWO()), t = await l.say('Move the evening Metformin to 10 pm and the morning one to 8 pm', A('move', { what: 'evening Metformin', time: '22:00' }), A('move', { what: 'morning Metformin', time: '20:00' })); assert.equal(t.line, 'I changed nothing. Metformin rings at 08:00, 20:00 as before.'); assert.deepEqual(l.rules(), ['Metformin 08:00', 'Metformin 20:00']);
  // What has nothing to do with it is kept.
  const m = await life('06:00', ...TWO()); await m.say('Milk 60', A('spend', { what: 'milk', amount: '60' })); const u = await m.say('Move the evening Metformin to 10 pm and the morning one to 8 pm and buy milk', A('move', { what: 'evening Metformin', time: '22:00' }), A('move', { what: 'morning Metformin', time: '20:00' }), A('task', { what: 'buy milk' })); assert.match(u.line!, /I changed nothing\. Metformin rings at 08:00, 20:00/); assert.equal([...m.e.store.things('task')].length, 1); assert.deepEqual(m.rules(), ['Metformin 08:00', 'Metformin 20:00']);
});
test('an hour is said only when something rings then: one that was stopped is not "now at 08:00"', async () => {
  const l = await life('06:00', ONE()[0], { ...ONE()[1], state: 'dropped' } as Rec); for (const day of ['tomorrow', '']) { const t = await l.say(`Move Metformin to 8 am ${day}`, A('move', { what: 'Metformin', time: '08:00', day })); assert.doesNotMatch(t.line ?? '', /is now|I have changed/, day); assert.equal(t.change, undefined); assert.deepEqual(await l.next(), []); }
  // Stopped a moment ago, and put right after that: it rings no more, so it is not "It is Metformin, 08:00, and I have changed it".
  const m = await life('06:00', ...ONE()); await m.say('Move Metformin to 9 pm'); const end = await m.say('Stop Metformin', A('drop', { what: 'Metformin' })); if (end.state === 'asking') await m.tap(end.id, 'End it'); assert.deepEqual(m.rules(), []); const c = await m.say('Metformin at 8 am instead of 9 pm', A('correct', { what: 'Metformin', time: '08:00' })); assert.doesNotMatch(c.line ?? '', /08:00/); assert.deepEqual(await m.next(), []);
  // Half past midnight is on the calendar's next day, which has a dose of its own: nothing is moved there, and it was said to be.
  const night = await life('19:00', ...ONE()), q = await night.say('move Metformin to 00:30 today'); assert.equal(q.line, 'I changed nothing. Metformin rings at 20:00 as before.'); assert.deepEqual(await night.next(), ['23T20:00', '24T20:00', '25T20:00']);
});
test('a correction never gives a medicine the name of another one', async () => {
  const l = await life('06:00', ...ONE(), ...OTHER()); await l.say('Move Metformin to 9 pm'); const t = await l.say('No, 10 pm', A('correct', { what: 'Thyronorm', time: '22:00' })); assert.doesNotMatch(t.line!, /Thyronorm/); assert.deepEqual(l.rules(), ['Metformin 21:00', 'Thyronorm 07:00']);
  // A name that is no other one's is a slip of the pen, put right as before.
  const m = await life('06:00', ...ONE()); await m.say('Move Metformin to 9 pm'); await m.say('No, it is Glycomet', A('correct', { what: 'Glycomet' })); assert.deepEqual(m.rules(), ['Glycomet 21:00']);
});
test('a wrong name and another hour are put right in one sentence', async () => {
  const l = await life('06:00', ...ONE()); await l.say('Move Metformin to 9 pm'); await l.say('No, Glycomet, 10 pm', A('correct', { what: 'Glycomet', time: '22:00' })); assert.deepEqual(l.rules(), ['Glycomet 22:00']);
});
test('one dose of one day is put right, planned or taken', async () => {
  const taken = await life('20:30', ...ONE()); await taken.say('Took Metformin at 8 pm'); const a = await taken.say('No, at 7:45', A('correct', { time: '19:45' })); assert.ok(a.change, a.line); assert.deepEqual(taken.e.store.between(DAY, DAY).filter((h) => h.state === 'done' && isDose(taken.e.store, h)).map((h) => h.when.start), [`${DAY}T19:45`]);
  const today = await life('10:00', ...ONE()); await today.say('Move Metformin to 9 pm today'); await today.say('No, 10 pm', A('correct', { time: '22:00' })); assert.deepEqual(await today.next(), ['23T22:00', '24T20:00', '25T20:00']);
  const once = await life('10:00'); await once.say('Remind me to take Dolo 650 today at 2 pm'); await once.say('No, 3 pm', A('correct', { time: '15:00' })); assert.deepEqual(await once.next(), ['23T15:00']);
});
test("one day's, or some days', becomes every day's: one record, and no double", async () => {
  const l = await life('06:00'); await l.say('Remind me to take Dolo 650 today at 8 pm'); assert.deepEqual(await l.next(), ['23T20:00']); const t = await l.say('Take Dolo 650 every day at 8 pm'); assert.ok(t.change, t.line); assert.deepEqual(await l.next(), ['23T20:00', '24T20:00', '25T20:00']); assert.equal(new Set(l.open()).size, l.open().length);
  await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.next(), ['23T20:00'], 'taken back, this evening is as it was');
  const [line, day] = medicine('Vitamin D', '09:00'), s = await life('06:00', line, { ...day, rule: { freq: 'week', from: '2026-12-01', on: [0], at: '09:00' } } as Rec); let u = await s.say('Take Vitamin D every day at 9 am'); if (u.state === 'asking' && u.question!.options.some((o) => o.label === 'Yes')) u = await s.tap(u.id, 'Yes'); assert.deepEqual(s.rules(), ['Vitamin D 09:00'], u.line); assert.deepEqual(await s.next(), ['23T09:00', '24T09:00', '25T09:00']);
});
test('a day that has a dose of its own takes no second one, and nothing is said to be there', async () => {
  const [line, day] = medicine('Vitamin D', '09:00'), l = await life('06:00', line, { ...day, rule: { freq: 'week', from: '2026-12-01', on: [0, 1], at: '09:00' } } as Rec), was = l.open(); for (const time of ['', '09:00']) { const t = await l.say('Move the Sunday Vitamin D to Monday', A('move', { what: 'Vitamin D', day: 'mon', time })); assert.doesNotMatch(`${t.line}`, /is now/); assert.deepEqual(l.open(), was); }
});
test('a part of another name is that other one, and "the morning one" is no name', async () => {
  const l = await life('06:00', ...medicine('Metformin 500', '20:00'), ...medicine('Thyronorm 50', '07:00')); await l.say('Move Metformin to 9 pm'); await l.say('No, 10 pm', A('correct', { what: 'Thyronorm', time: '22:00' })); assert.deepEqual(l.rules(), ['Metformin 500 21:00', 'Thyronorm 50 07:00']);
  const m = await life('06:00', ...TWO()); await m.say('Move the evening Metformin to 9 pm'); await m.say('No, the morning one to 9 am', A('correct', { what: 'morning Metformin', time: '09:00' })); assert.deepEqual(m.rules(), ['Metformin 08:00', 'Metformin 21:00']);
  for (const what of ['subah wali', 'raat wali', 'सुबह वाली', 'the 8 am one', 'shaam wali Metformin', 'morning dose', 'morning Metformin dose', "this morning's", 'the first dose', 'the earlier one', 'bedtime one', 'subah ki', 'raat ki goli', 'savere wali', 'सुबह की गोली']) { const h = await life('06:00', ...TWO()); await h.say('Move the evening Metformin to 9 pm'); await h.say(`No, ${what} 9 am`, A('correct', { what, time: '09:00' })); assert.ok(h.rules().every((x) => x.startsWith('Metformin ')), `${what}: ${h.rules()}`); assert.equal(h.rules().length, 2); }
  const rows: [string, string, string, boolean][] = [['Metformin', 'BP tablet', 'BP', false], ['Vitamin D', 'Vitamin B12', 'Vitamin B', false], ['Ascoril', 'Benadryl syrup', 'Ascoril syrup', true], ['Primrose', 'Metformin', 'Evening Primrose Oil', true]];
  for (const [own, other, what, right] of rows) { const h = await life('06:00', ...medicine(own, '20:00'), ...medicine(other, '07:00')); await h.say(`Move ${own} to 9 pm`); await h.say(`No, ${what}`, A('correct', { what })); assert.equal(h.rules().includes(`${own} 21:00`), !right, `${own}, ${what}: ${h.rules()}`); }
});
test("whose it is can be put right, also where that person has another one on record", async () => {
  const l = await life('06:00', ...medicine("Amma's Metformin", '20:00')); await l.say('Take Thyronorm every day at 7 am'); const t = await l.say("No, Amma's Thyronorm", A('correct', { what: "Amma's Thyronorm" })); assert.deepEqual(l.rules(), ["Amma's Metformin 20:00", "Amma's Thyronorm 07:00"], `${t.line} ${t.question?.text}`);
});
test('every day is only what covers every day: no dose goes unsaid', async () => {
  const yes = async (l: Awaited<ReturnType<typeof life>>, words: string) => { let t = await l.say(words); if (t.question?.options.some((o) => o.label === 'Yes')) t = await l.tap(t.id, 'Yes'); return t; };
  const l = await life('06:00'); await l.say('Remind me to take Dolo 650 on Friday at 8 pm'); await yes(l, 'Take Dolo 650 every Sunday at 8 pm'); assert.ok(l.open().includes('Dolo 650 2026-12-25T20:00'), 'Friday is no Sunday');
  const [line, day] = medicine('Vitamin D', '09:00'), other = { ...day, rule: { freq: 'day', every: 2, from: '2026-12-01', at: '09:00' } } as Rec, off = (d: string): Rec => ({ id: `${day.id}@${d}`, act: 'do', by: 'meera', via: 'said', thing: day.id, slot: d, state: 'skipped', effects: [], when: { day: d, start: `${d}T09:00` } }) as unknown as Rec;
  const s = await life('06:00', line, other, off('2026-12-25'), off('2026-12-27')); await yes(s, 'Take Vitamin D every day at 9 am'); assert.deepEqual(await s.next(5), ['23T09:00', '24T09:00', '25T09:00', '26T09:00', '27T09:00'].slice(0, (await s.next(5)).length)); assert.ok(s.open().includes('Vitamin D 2026-12-25T09:00'));
  const w = await life('10:00', line, { ...day, rule: { freq: 'week', from: '2026-12-01', on: [3], at: '09:00' } } as Rec); await yes(w, 'Take Vitamin D every day at 9 am'); assert.ok(w.open().includes(`Vitamin D ${DAY}T09:00`), 'today, not marked yet');
});
test('a weekly one with a last day that is set again goes on: one record, and it rings once', async () => {
  const [line, day] = medicine('Vitamin D', '09:00'), l = await life('06:00', line, { ...day, rule: { freq: 'week', from: '2026-12-01', until: '2026-12-29', on: [1], at: '09:00' } } as Rec); let t = await l.say('Take Vitamin D every Monday at 9 am'); if (t.question?.options.some((o) => o.label === 'Yes')) t = await l.tap(t.id, 'Yes');
  assert.deepEqual(l.rules(), ['Vitamin D 09:00'], t.line); assert.deepEqual(l.open(20), ['Vitamin D 2026-12-28T09:00', 'Vitamin D 2027-01-04T09:00', 'Vitamin D 2027-01-11T09:00']);
});
test('a course that gets another last day is still one record', async () => {
  const [line, day] = medicine('Vitamin D', '09:00'), l = await life('06:00', line, { ...day, rule: { freq: 'day', from: '2026-12-01', until: '2026-12-25', at: '09:00' } } as Rec); let t = await l.say('Take Vitamin D every day at 9 am until 28 December'); if (t.question?.options.some((o) => o.label === 'Yes')) t = await l.tap(t.id, 'Yes');
  assert.deepEqual(l.rules(), ['Vitamin D 09:00'], t.line); assert.equal(l.open(20).length, 6, `${t.line}: the 23rd to the 28th`);
});
test('a dose that is left out is not "at 22:00"', async () => {
  const l = await life('19:00', ...ONE()); await l.say('Skip Metformin today'); const t = await l.say('No, 10 pm', A('correct', { time: '22:00' })); assert.ok((await l.next())[0] === '23T22:00' || !/It is/.test(t.line ?? ''), t.line);
});
test('one that goes on has no last day because one dose, or one hour of it, has', async () => {
  const once = await life('06:00', ...medicine('Metformin', '08:00')); await once.say('Remind me to take Metformin on Monday at 8 pm', A('task', { what: 'Metformin', day: 'mon', time: '20:00' })); assert.equal((await once.say('Move Metformin to 00:30 today')).line, 'I changed nothing. Metformin rings at 08:00 as before.');
  const [, day] = medicine('Metformin', '20:00'), l = await life('06:00', ...medicine('Metformin', '08:00'), { ...day, id: 'evening', rule: { freq: 'day', from: '2026-12-01', until: '2026-12-28', at: '20:00' } } as Rec), t = await l.say('Move Metformin to 8 pm today'), a = await l.tap(t.id, 'Metformin, 08:00'); assert.equal(a.line, 'I changed nothing. Metformin rings at 08:00, 20:00 as before.');
});
test('a dose is not moved to an hour that is over, and one that was taken is not moved at all', async () => {
  // At 20:05 the evening one has rung and waits. Put to nine in the morning it would be silent (#86, row 19).
  for (const [recs, words, what] of [[ONE(), 'Move Metformin to 9 am today', 'Metformin'], [TWO(), 'Move the evening Metformin to 9 am today', 'evening Metformin']] as const) {
    const l = await life('20:05', ...recs), was = l.open(), rang = await l.next(), t = await l.say(words, A('move', { what, time: '09:00', day: 'today' })); assert.match(t.line!, /^I changed nothing\. Metformin rings at .*20:00 as before\.$/); assert.equal(t.change, undefined); assert.deepEqual(l.open(), was); assert.deepEqual(await l.next(), rang); assert.equal(rang[0], '23T20:00');
  }
  // The one that was taken a moment ago is chosen: when it was taken stays, and no hour is said that does not ring.
  const l = await life('10:00', ...TWO()), took = () => l.e.store.between(DAY, DAY).filter((h) => h.state === 'done' && isDose(l.e.store, h)).map((h) => h.when.start), t = await l.say('Move Metformin to 22:00 today and Took Metformin', A('move', { what: 'Metformin', time: '22:00', day: 'today' }), A('log', { what: 'Metformin' })); assert.equal(t.state, 'asking'); assert.deepEqual(took(), [`${DAY}T10:00`]);
  const a = await l.tap(t.id, 'Metformin, 08:00'); assert.equal(a.line, 'I changed nothing. Metformin rings at 08:00, 20:00 as before.'); assert.deepEqual(took(), [`${DAY}T10:00`]); assert.deepEqual(await l.next(1), ['23T20:00']);
  // One that rang and was not taken still moves to an hour that is ahead.
  const late = await life('20:05', ...ONE()); assert.ok((await late.say('Move Metformin to 9 pm today', A('move', { what: 'Metformin', time: '21:00', day: 'today' }))).change); assert.deepEqual(await late.next(2), ['23T21:00', '24T20:00']);
});
test('a dose of one day is not put right to an hour that is over', async () => {
  const l = await life('10:00'); await l.say('Milk 60', A('spend', { what: 'milk', amount: '60' })); await l.say('Remind me to take Dolo 650 today at 9 pm'); assert.deepEqual(await l.next(), ['23T21:00']); const t = await l.say('No, 9 am', A('correct', { time: '09:00' })); assert.equal(t.change, undefined, t.line); assert.doesNotMatch(t.line ?? '', /changed it/); assert.deepEqual(await l.next(), ['23T21:00']);
  assert.ok((await l.say('Remind me to take Crocin today at 8 pm')).change); await l.say('No, 9:30 pm', A('correct', { time: '21:30' })); assert.deepEqual(await l.next(), ['23T21:00', '23T21:30'], 'to an hour ahead as before');
});
test('a dose that was taken does not ring again because its hour is moved in the same sentence', async () => {
  const acts = [A('log', { what: 'morning Metformin' }), A('move', { what: 'morning Metformin', time: '11:00' })];
  for (const by of [acts, [...acts].reverse()]) { const l = await life('10:00', ...TWO()); await l.say('Took the morning Metformin, and move it to 11 am from now on', ...by); assert.deepEqual(await l.next(), ['23T20:00', '24T11:00', '24T20:00']); assert.equal(l.e.store.between(DAY, DAY).filter((h) => h.state === 'done' && isDose(l.e.store, h)).length, 1); }
});
test('what is right is done as before', async () => {
  const rows: [string, Act, string[]][] = [['Move Metformin to 9 pm', A('move', { what: 'Metformin', time: '21:00' }), ['23T21:00', '24T21:00', '25T21:00']], ['Move Metformin to 9 pm today', A('move', { what: 'Metformin', time: '21:00', day: 'today' }), ['23T21:00', '24T20:00', '25T20:00']], ['Move Metformin to 1 am', A('move', { what: 'Metformin', time: '01:00' }), ['24T01:00', '25T01:00', '26T01:00']]];
  for (const [words, act, want] of rows) { const l = await life('10:00', ...ONE()), t = await l.say(words, act); assert.ok(t.change, `${words}: ${t.line}`); assert.deepEqual(await l.next(), want, words); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.next(), ['23T20:00', '24T20:00', '25T20:00'], words); }
});
test('dice: after any sentences about medicines none has two doses at one minute, and an hour that is said rings', async () => {
  const time = fc.constantFrom('08:00', '09:00', '20:00', '22:00'), name = fc.constantFrom('Metformin', 'Thyronorm', 'morning Metformin', 'evening Metformin'), day = fc.constantFrom('', '', 'today', 'tomorrow');
  const act = fc.oneof(fc.record({ do: fc.constant<Act['do']>('move'), what: name, time, day }), fc.record({ do: fc.constant<Act['do']>('correct'), what: fc.constantFrom('', 'Metformin', 'Thyronorm'), time, day }), fc.record({ do: fc.constant<Act['do']>('drop'), what: name, day }), fc.record({ do: fc.constant<Act['do']>('task'), what: name, time, repeat: fc.constantFrom('daily', '') }), fc.record({ do: fc.constant<Act['do']>('log'), what: name }));
  const said = (a: Partial<Act>) => { const on = [a.time ? `to ${a.time}` : '', a.day].filter(Boolean).join(' '); return a.do === 'move' ? `Move ${a.what} ${on}` : a.do === 'correct' ? `No, ${a.what} ${on}` : a.do === 'drop' ? `${a.day ? 'Skip' : 'Stop'} ${a.what} ${a.day ?? ''}` : a.do === 'task' ? `Take ${a.what} ${a.repeat ? 'every day ' : ''}at ${a.time}` : `Took ${a.what}`; };
  await fc.assert(fc.asyncProperty(fc.boolean(), fc.constantFrom('06:00', '10:00', '20:05'), fc.array(fc.tuple(fc.array(act, { minLength: 1, maxLength: 2 }), fc.nat(3)), { minLength: 1, maxLength: 3 }), async (two, at, turns) => {
    const l = await life(at, ...(two ? TWO() : ONE()), ...OTHER()), told: string[] = [];
    for (const [acts, which] of turns) {
      let before = JSON.stringify(l.open()), t = await l.say(acts.map(said).join(' and '), ...acts.map((a) => A(a.do!, a as Partial<Act>))); for (let i = 0; i < 3 && t.state === 'asking' && t.question?.options.length; i++) { before = JSON.stringify(l.open()); t = await l.tap(t.id, t.question.options[which % t.question.options.length].label); }
      const open = l.open(), why = JSON.stringify({ two, at, turns, told, line: t.line, open: open.slice(0, 8) }); told.push(t.line ?? ''); if (/^(I changed nothing|Your words are kept)/.test(t.line ?? '')) assert.equal(JSON.stringify(open), before, `nothing was changed, and it was: ${why}`); assert.equal(new Set(open).size, open.length, `two at one minute: ${why}`);
      // The name is read whole: "Evening Metformin" can be one of its own.
      for (const [, x, hour] of (t.line ?? '').matchAll(/((?:(?:Morning|Evening) )?(?:Metformin|Thyronorm)) is now (?:\S+ )*?(?:at )?(\d\d:\d\d)\./g)) assert.ok(open.some((o) => o.startsWith(`${x} `) && o.endsWith(hour)), `said, and it does not ring: ${why}`);
    }
  }), { numRuns: Number(process.env.RUNS ?? 40) });
});
test('after "10 pm today" a correction to tomorrow leaves no silent evening and no second dose, and what is said of today is so (#86, rows 21 and 22)', async () => {
  const late = async (recs: Rec[], what = 'Metformin') => { const l = await life('10:00', ...recs); await l.say(`Move the ${what} to 10 pm today`, A('move', { what, day: 'today', time: '22:00' })); return l; };
  for (const [recs, what, words, fix] of [[ONE(), 'Metformin', 'No, tomorrow 9 am', { day: 'tomorrow', time: '09:00' }], [ONE(), 'Metformin', 'No, tomorrow', { day: 'tomorrow' }], [TWO(), 'evening Metformin', 'No, tomorrow 9 pm', { day: 'tomorrow', time: '21:00' }]] as [Rec[], string, string, Partial<Act>][]) {
    const l = await late(recs, what), was = l.open(); assert.ok(was.includes(`Metformin ${DAY}T22:00`)); const t = await l.say(words, A('correct', fix)); assert.deepEqual(l.open(), was, words); assert.equal(t.change, undefined, words); assert.match(t.line!, /could not change/, words); l.e.stop();
  }
  // Another hour of the same day is put right as before.
  const same = await late(ONE()); await same.say('No, 9 pm', A('correct', { time: '21:00' })); assert.deepEqual(await same.next(), ['23T21:00', '24T20:00', '25T20:00']);
  // Every day's hour that is put right across the end of the night moves no day.
  const night = await life('10:00', ...TWO()), n = await night.say('Move the evening Metformin to 1 am', A('move', { what: 'evening Metformin', time: '01:00' })); if (n.state === 'asking') await night.tap(n.id, n.question!.options[0].label); assert.ok(night.rules().includes('Metformin 01:00'), n.line); const m = await night.say('No, 10 pm', A('correct', { time: '22:00' })); if (m.state === 'asking') await night.tap(m.id, 'Instead of 01:00'); assert.deepEqual(night.rules().filter((r) => !r.includes('08:00')), ['Metformin 22:00'], m.line);
  // Every day's hour is moved, or cannot be: today's own is named, and not the one it has every day.
  const every = await late(ONE()), e = await every.say('Move Metformin to 9 am', A('move', { what: 'Metformin', time: '09:00' })); assert.equal(e.line, 'Metformin is 09:00 from tomorrow. Today it stays at 22:00.'); assert.deepEqual(await every.next(), ['23T22:00', '24T09:00', '25T09:00']);
  const over = await late(ONE()), o = await over.say('Move Metformin to 9 am today', A('move', { what: 'Metformin', day: 'today', time: '09:00' })); assert.equal(o.line, 'I changed nothing. Metformin rings at 20:00 as before. Today it rings at 22:00.'); assert.deepEqual(await over.next(), ['23T22:00', '24T20:00', '25T20:00']);
});
test('"10 pm today" and every day at one at night, in either order: the night has one dose and not two, and none falls silent (#86, row 26)', async () => {
  const today = A('move', { what: 'Metformin', day: 'today', time: '22:00' }), night = A('move', { what: 'Metformin', time: '01:00' }), l = await life('10:00', ...ONE()); await l.say('Move Metformin to 10 pm today', today); const was = l.open(), t = await l.say('Move Metformin to 1 am', night); assert.equal(t.line, 'I changed nothing. Metformin rings at 20:00 as before. Today it rings at 22:00.'); assert.equal(t.change, undefined); assert.deepEqual(l.open(), was);
  const back = await life('10:00', ...ONE()); await back.say('Move Metformin to 1 am', night); assert.deepEqual(await back.next(2), ['24T01:00', '25T01:00']); await back.say('Move Metformin to 10 pm today', today); assert.deepEqual(await back.next(2), ['24T01:00', '25T01:00']);
  // Found by a reader who had no part in it: with today's taken away, the hour put back in the evening left that evening silent.
  const eve = await life('20:05', ...ONE()); await eve.say('Move Metformin to 10:30 pm today', A('move', { what: 'Metformin', day: 'today', time: '22:30' })); await eve.say('Move Metformin to 1 am', night); await eve.say('Move Metformin to 8 pm', A('move', { what: 'Metformin', time: '20:00' })); assert.deepEqual(await eve.next(2), ['23T22:30', '24T20:00']);
  // Where the coming night has none of its own there is nothing to refuse.
  const [line, day] = medicine('Metformin', '20:00'), w = await life('10:00', line, { ...day, rule: { freq: 'week', from: '2026-12-01', on: [3], at: '20:00' } } as Rec); await w.say('Move Metformin to 10 pm today', today); await w.say('Move Metformin to 1 am', night); assert.deepEqual(await w.next(2), ['23T22:00', '30T01:00']);
});
test('"Skip it today", then "No, tomorrow": it is said that today is off, with the way back, and one that was taken stays where it is (#86, row 27)', async () => {
  for (const fix of [{ day: 'tomorrow' }, { day: 'tomorrow', time: '21:00' }]) {
    const l = await life('10:00', ...ONE()); await l.say('Skip Metformin today', A('drop', { what: 'Metformin', day: 'today' })); const was = l.open(), t = await l.say('No, tomorrow', A('correct', fix)); assert.equal(t.state, 'asking', t.line); assert.match(t.question!.text, /^Metformin is off now\. .*Shall it start again\?$/); assert.equal(t.change, undefined); assert.deepEqual(l.open(), was);
    const y = await l.tap(t.id, 'Yes'); assert.ok(y.change, y.line); assert.deepEqual(await l.next(), ['23T20:00', '24T20:00', '25T20:00']);
  }
  for (const day of ['tomorrow', 'yesterday']) { const l = await life('20:10', ...ONE()); await l.say('Took Metformin', A('log', { what: 'Metformin' })); const took = () => l.e.store.between('2026-12-20', '2026-12-28').filter((h) => h.state === 'done' && isDose(l.e.store, h)).map((h) => h.when.day); assert.deepEqual(took(), [DAY]); const t = await l.say(`No, ${day}`, A('correct', { day })); assert.deepEqual(took(), [DAY], day); assert.match(t.line!, /could not change/, day); }
  // Half past midnight: the one of a quarter past is taken, and is never called off.
  const n = await life('00:30', ...medicine('Metformin', '00:15')); await n.say('Took Metformin', A('log', { what: 'Metformin' })); const t = await n.say('No, tomorrow', A('correct', { day: 'tomorrow' })); assert.doesNotMatch(`${t.line} ${t.question?.text}`, /is off/);
});
test('"Only today", after a move in the same answer was taken back: what is said to ring today at 22:00 rings then (#86, row 38)', async () => {
  for (const at of ['10:00', '20:05']) {
    const l = await life(at, ...ONE()); let t = await l.say('Take Metformin every day at 22:00 and Move Metformin to 22:00', A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' }), A('move', { what: 'Metformin', time: '22:00' }));
    for (let i = 0; i < 4 && t.state === 'asking'; i++) t = await l.tap(t.id, t.question!.options[0].label);
    assert.equal(t.line, 'Metformin, today at 22:00, this once.'); assert.deepEqual(await l.next(3), ['23T22:00', '24T20:00', '25T20:00'], at);
  }
});
/** Row 38's sentence, up to its last question. `rule`: what else the one on record has. */
const TWICE = 'Take Metformin every day at 22:00 and Move Metformin to 22:00', twice = async (at: string, rule: object, more = '', ...by: Act[]) => {
  const l = await life(at, ...ONE().map((r) => ('rule' in r ? { ...r, rule: { ...r.rule, ...rule } } as Rec : r))); let t = await l.say(TWICE + more, A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' }), A('move', { what: 'Metformin', time: '22:00' }), ...by); for (const label of ['22:00, every day', 'Metformin']) t = await l.tap(t.id, label); return { ...l, t };
};
test('"Only today" is today alone, also for a medicine with a last day and one that begins tomorrow (#86, row 46)', async () => {
  for (const [rule, then] of [[{ until: '2026-12-31' }, ['24T20:00', '25T20:00']], [{ until: DAY }, []], [{ from: '2026-12-24' }, ['24T20:00', '25T20:00']]] as [object, string[]][]) {
    const l = await twice('10:00', rule); assert.deepEqual(l.t.question!.options.map((o) => o.label), ['Only today']); const u = await l.tap(l.t.id, 'Only today'); assert.match(u.line!, /today at 22:00, this once\.$/); assert.deepEqual(await l.next(3), ['23T22:00', ...then], canon(rule));
  }
});
test('at one at night "Only today" is not offered for an hour of the day before: nothing would ring (#86, row 47)', async () => {
  for (const at of ['01:00', '02:00']) { const l = await twice(at, {}); assert.equal(l.t.question, undefined); assert.equal(l.t.line, 'Metformin, every day at 22:00.'); assert.deepEqual(await l.next(2), ['23T22:00', '24T22:00']); }
});
test('"Only today", and "No" to "Is it a medicine?", are said of the medicine: what else the sentence held stays', async () => {
  const milk = A('task', { what: 'buy milk' }), tasks = (l: { e: Awaited<ReturnType<typeof life>>['e'] }) => l.e.store.things('task').map((x) => `${x.name} ${x.state}`);
  const l = await twice('10:00', {}, ' and buy milk', milk); assert.deepEqual(tasks(l), ['Buy milk open']); await l.tap(l.t.id, 'Only today'); assert.deepEqual(tasks(l), ['Buy milk open']); assert.deepEqual(await l.next(2), ['23T22:00', '24T20:00']);
  // By our own rules and by a reader, and also when it was ticked before the answer.
  for (const by of [[], [A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), milk]]) for (const done of [false, true]) {
    const m = await life('10:00'), t = await m.say('Remind me to take Zorbix every day at 9 pm and buy milk', ...by); assert.equal(t.question?.text, 'Is Zorbix a medicine?'); if (done) await m.e.run({ do: 'tick', id: m.e.store.things('task')[0].id, done: true });
    await m.tap(t.id, 'No'); assert.deepEqual(tasks(m), [`Buy milk ${done ? 'done' : 'open'}`]); assert.deepEqual(m.e.store.things('rhythm').map((x) => [x.name, x.rule!.at, isDose(m.e.store, x)]), [['Take Zorbix', '21:00', false]]); assert.equal(m.e.store.things('line').some((x) => x.name === 'Zorbix'), false, 'and no page for a medicine that is none');
  }
});
test('taken at its new hour, and "Only today" tapped after that: the dose stays taken and no second one stands beside it', async () => {
  const l = await twice('10:00', {}), m = await life('10:00'), t = await m.say('Take Metformin at 10 pm', A('task', { what: 'Metformin', time: '22:00' }));
  for (const [x, id, then] of [[l, l.t.id, ['24T20:00']], [m, t.id, []]] as const) { x.to('22:05'); const h = x.e.store.between(DAY, DAY).find((y) => y.slot)!; await x.e.run({ do: 'tick', id: h.id, done: true }); await x.tap(id, 'Only today'); assert.deepEqual(x.e.store.between(DAY, DAY).filter((y) => y.slot).map((y) => y.state), ['done']); assert.deepEqual(await x.next(1), then); }
});
test('taken back, and "Only today" tapped after that: what is said to ring rings, and the milk is not touched', async () => {
  for (const again of [false, true]) {
    const l = await life('10:00'); await l.say('Paid 60 for tea', A('spend', { what: 'tea', amount: '60' })); const t = await l.say('Take Metformin at 10 pm', A('task', { what: 'Metformin', time: '22:00' })), back = await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.next(1), []); if (again) await l.e.run({ do: 'undo', change: back.change! });
    const u = await l.tap(t.id, 'Only today'); assert.match(u.line!, /today at 22:00, this once\.$/); assert.deepEqual(await l.next(2), ['23T22:00']); await l.e.run({ do: 'undo', change: u.change! }); assert.deepEqual(await l.next(2), []);
  }
  // Taken, and then "Only today": nothing was filed by that answer, so an Undo of it takes nothing of the sentence away.
  const l = await twice('10:00', {}, ' and buy milk', A('task', { what: 'buy milk' })); l.to('22:05'); await l.e.run({ do: 'tick', id: l.e.store.between(DAY, DAY).find((y) => y.slot)!.id, done: true }); const u = await l.tap(l.t.id, 'Only today'); assert.equal(u.change, undefined); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk']);
});
test('"No" to "Is it a medicine?" keeps both hours of it', async () => {
  const z = (time: string) => A('task', { what: 'take Zorbix', time, repeat: 'daily' }), l = await life('08:00'), t = await l.say('Remind me to take Zorbix every day at 9 am and take Zorbix every day at 9 pm', z('09:00'), z('21:00')); assert.equal(t.question?.text, 'Is Zorbix a medicine?');
  await l.tap(t.id, 'No'); assert.deepEqual(l.e.store.things('rhythm').map((x) => [x.rule!.at, isDose(l.e.store, x)]).sort(), [['09:00', false], ['21:00', false]]);
});
test('"No" to "Is it a medicine?" goes on from what was done since: one hour and not two, and what was ticked is not planned again (#86, rows 55 and 57)', async () => {
  type L = Awaited<ReturnType<typeof life>>; const today = (l: L) => l.e.store.between(DAY, DAY).find((h) => h.slot)!, set = (l: L, more: object) => l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, ...more }) as Rec)));
  const stands = (l: L) => [l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => `${x.name} ${x.rule!.at} ${x.rule!.on ?? ''}`.trim()).join(), l.e.store.between(DAY, addDays(DAY, 1)).filter((h) => h.slot).map((h) => `${h.when.start!.slice(8)} ${h.state}`).join()];
  const ways: [string, (l: L) => unknown, string, string, RegExp][] = [
    ['another hour', (l) => l.say('Move Zorbix to 21:30 every day', A('move', { what: 'Zorbix', time: '21:30', repeat: 'daily' })), 'Take Zorbix 21:30', '23T21:30 planned,24T21:30 planned', /at 21:30/],
    ['other days', (l) => set(l, { rule: { freq: 'week', on: [1, 4], from: DAY, at: '21:00', minutes: 60 } }), 'Take Zorbix 21:00 1,4', '24T21:00 planned', /Mon, Thu/],
    ['another name', (l) => set(l, { name: 'Zorbix Forte' }), 'Take Zorbix Forte 21:00', '23T21:00 planned,24T21:00 planned', /Zorbix Forte/],
    ['ticked', (l) => l.e.run({ do: 'tick', id: today(l).id, done: true }), 'Take Zorbix 21:00', '23T10:00 done,24T21:00 planned', /at 21:00/],
    ['one evening moved', (l) => l.e.run({ do: 'move', id: today(l).id, day: DAY, at: '21:45' }), 'Take Zorbix 21:00', '23T21:45 planned,24T21:00 planned', /at 21:00/],
    ['stopped', (l) => set(l, { state: 'dropped' }), '', '', /Kept/],
  ];
  for (const [what, does, rule, days, line] of ways) {
    const l = await life('10:00'), t = await l.say('Remind me to take Zorbix every day at 9 pm and buy milk'); await does(l); const n = await l.tap(t.id, 'No'); assert.deepEqual(stands(l), [rule, days], what); assert.match(n.line!, line, what); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk'], what);
    if (what === 'another hour') { await l.e.run({ do: 'undo', change: n.change! }); assert.deepEqual(stands(l), ['Zorbix 21:30', '23T21:30 planned,24T21:30 planned'], 'taken back, it is as it was'); }
  }
});
test('"Only today", after its days were changed: their days stay, every other day has its old hour again, and an hour they gave it stands (#86, row 58)', async () => {
  for (const [at, then] of [['22:00', '20:00'], ['21:15', '21:15']]) {
    const l = await twice('10:00', {}); l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on: [3, 5], at } }) as Rec))); const n = await l.tap(l.t.id, 'Only today'); assert.match(n.line!, /this once/);
    const rule = () => l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => `${x.rule!.freq} ${x.rule!.on} ${x.rule!.at}`); assert.deepEqual(rule(), [`week 3,5 ${then}`]); assert.deepEqual(await l.next(2), ['23T22:00', `25T${then}`]);
    await l.e.run({ do: 'undo', change: n.change! }); assert.deepEqual(rule(), [`week 3,5 ${then}`]); assert.deepEqual(await l.next(2), [`23T${then}`, `25T${then}`]);
  }
  // Their days are taken back after it: "this once" still holds.
  const l = await twice('10:00', {}), days = l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on: [3, 5] } }) as Rec))); await l.tap(l.t.id, 'Only today'); await l.e.run({ do: 'undo', change: days.at }); assert.deepEqual(await l.next(3), ['23T22:00', '24T20:00', '25T20:00']);
});
test('"No", and the sentence and the answer taken back and put back in any order: what the last word says rings, and once (#86, row 56)', async () => {
  const start = async () => { const l = await life('08:00'), t = await l.say('Remind me to take Zorbix every day at 9 pm and buy milk'); return { l, id: t.id, told: l.e.store.causedBy(t.id)[0].at, no: async () => (await l.tap(t.id, 'No')).change!, undo: async (change: string) => (await l.e.run({ do: 'undo', change })).change!, is: (want: string, how: string) => { assert.deepEqual(l.e.store.things('rhythm').map((x) => `${x.name} ${x.rule!.at}`), [want], how); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk'], how); } }; };
  const a = await start(); await a.no(); await a.undo(await a.undo(a.told)); a.is('Take Zorbix 21:00', 'answered, taken back, put back');
  const b = await start(), back = await b.undo(b.told); await b.no(); await b.undo(back); b.is('Take Zorbix 21:00', 'taken back, answered, put back');
  // Where the answer was taken back as well, the sentence that is put back is all that stands, and it rings.
  const c = await start(), no = await c.no(), gone = await c.undo(c.told); await c.undo(no); await c.undo(gone); c.is('Zorbix 21:00', 'both taken back, the sentence put back');
  const d = await start(); await d.undo(await d.no()); await d.undo(await d.undo(d.told)); d.is('Zorbix 21:00', 'the answer taken back first');
});
test('days that are taken back after "Only today" and put back again are there again, at the old hour (#86)', async () => {
  const l = await twice('10:00', {}), rule = () => l.e.store.things('rhythm').map((x) => `${x.rule!.freq} ${x.rule!.on ?? ''} ${x.rule!.at}`), days = l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on: [3, 5] } }) as Rec))); await l.tap(l.t.id, 'Only today');
  let last: string = days.at; for (let i = 0; i < 4; i++) { const u = await l.e.run({ do: 'undo', change: last }); last = u.change!; assert.equal(u.line, undefined, 'nobody has changed it since'); assert.deepEqual(rule(), [i % 2 ? 'week 3,5 20:00' : 'day  20:00'], `${i}`); }
  // Taken back before "Only today", and put back after it: the same.
  const k = await twice('10:00', {}), theirs = k.e.change(() => k.e.store.commit('me', k.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on: [3, 5] } }) as Rec))), gone = await k.e.run({ do: 'undo', change: theirs.at }); await k.tap(k.t.id, 'Only today'); await k.e.run({ do: 'undo', change: gone.change! }); assert.deepEqual(k.e.store.things('rhythm').map((x) => `${x.rule!.freq} ${x.rule!.on} ${x.rule!.at}`), ['week 3,5 20:00']);
  // Another day that somebody sets in between is theirs, and is left alone.
  const m = await twice('10:00', {}), set = (on: number[]) => m.e.change(() => m.e.store.commit('me', m.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on } }) as Rec))), first = set([3, 5]); await m.tap(m.t.id, 'Only today'); const u = await m.e.run({ do: 'undo', change: first.at }); set([1]); assert.match((await m.e.run({ do: 'undo', change: u.change! })).line!, /changed since then/); assert.deepEqual(m.e.store.things('rhythm').map((x) => x.rule!.on), [[1]]);
});
test('"No" is taken back after somebody changed what it had made: that stays, what it had replaced stays away, and it rings once (#86)', async () => {
  for (const before of ['hour', 'tick', 'hour, taken back']) for (const more of ['hour', 'name']) {
    const l = await life('10:00'), t = await l.say('Remind me to take Zorbix every day at 9 pm and buy milk'), set = (x: (r: Rec & { rule: object }) => object) => l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((r) => ({ ...r, ...x(r as never) }) as Rec))), hour = (at: string) => set((r) => ({ rule: { ...r.rule, at } })), dose = () => l.e.store.between(DAY, DAY).filter((h) => h.slot).map((h) => h.state);
    let first: string | undefined; if (before !== 'tick') first = hour('22:00').at; else await l.e.run({ do: 'tick', id: l.e.store.between(DAY, DAY).find((h) => h.slot)!.id, done: true });
    const no = await l.tap(t.id, 'No'); if (before === 'hour, taken back') await l.e.run({ do: 'undo', change: first! }); if (more === 'hour') hour('21:30'); else set(() => ({ name: 'Take Zorbix Forte' })); const was = l.e.store.things('rhythm').map((x) => `${x.name} ${x.rule!.at}`); assert.equal(was.length, 1);
    const u = await l.e.run({ do: 'undo', change: no.change! }); assert.match(u.line!, /changed since then/); for (const how of ['taken back', 'and put back']) { assert.deepEqual(l.e.store.things('rhythm').map((x) => `${x.name} ${x.rule!.at}`), was, `${before}, ${more}, ${how}`); assert.deepEqual(dose(), [before === 'tick' ? 'done' : 'planned'], `${before}, ${more}, ${how}`); await l.e.run({ do: 'undo', change: u.change! }); }
  }
});
test('a medicine at two hours, one of them changed, and "No" taken back: the other hour rings too (#86, row 65)', async () => {
  const z = (time: string) => A('task', { what: 'take Zorbix', time, repeat: 'daily' });
  for (const after of [undefined, '21:30']) {
    const l = await life('08:00'), t = await l.say('Remind me to take Zorbix every day at 9 am and take Zorbix every day at 9 pm', z('09:00'), z('21:00')), at = () => l.e.store.things('rhythm').map((x) => x.rule!.at).sort(), hour = (from: string, to: string) => { l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').flatMap((x) => (x.rule!.at === from ? [{ ...x, rule: { ...x.rule!, at: to } } as Rec] : [])))); };
    hour('09:00', '22:00'); const no = await l.tap(t.id, 'No'); assert.deepEqual(at(), ['21:00', '22:00']); if (after) hour('22:00', after);
    const back = await l.e.run({ do: 'undo', change: no.change! }); assert.deepEqual(at(), ['21:00', after ?? '22:00'], `${after}`); await l.e.run({ do: 'undo', change: back.change! }); assert.deepEqual(at(), ['21:00', after ?? '22:00'], `${after}, and put back`);
  }
});
test('what somebody removed and put back is there when the sentence is put back, and an Undo that found nothing to put back says so', async () => {
  const l = await life('08:00'), t = await l.say('Buy milk and call Asha tomorrow at 5 pm', A('task', { what: 'buy milk' }), A('task', { what: 'call Asha', day: 'tomorrow', time: '17:00' })), at = () => l.e.store.between(addDays(DAY, 1), addDays(DAY, 1)).filter((h) => h.when.start).map((h) => h.when.start), was = at(); assert.equal(was.length, 1);
  const clear = await l.e.run({ do: 'clear', day: addDays(DAY, 1) }); assert.deepEqual(at(), []); const back = await l.e.run({ do: 'undo', change: t.change! }); await l.e.run({ do: 'undo', change: clear.change! }); await l.e.run({ do: 'undo', change: back.change! }); assert.deepEqual(at(), was);
  const m = await life('08:00'), z = await m.say('Remind me to take Zorbix every day at 9 pm and buy milk'), tick = await m.e.run({ do: 'tick', id: m.e.store.between(DAY, DAY).find((h) => h.slot)!.id, done: true }); await m.tap(z.id, 'No'); assert.match((await m.e.run({ do: 'undo', change: tick.change! })).line ?? '', /except Zorbix, changed since then/);
  // Nobody changed the milk: it went with its sentence, and nothing is said of it.
  const o = await life('08:00'), b = await o.say('Buy milk tomorrow', A('task', { what: 'buy milk', day: 'tomorrow' })), it = o.e.store.between(addDays(DAY, 1), addDays(DAY, 1)).find((h) => h.act === 'do')!, move = await o.e.run({ do: 'move', id: it.id, day: addDays(DAY, 2) }); assert.ok(move.ok); await o.e.run({ do: 'undo', change: b.change! }); assert.equal((await o.e.run({ do: 'undo', change: move.change! })).line, undefined);
  const q = await life('08:00'); await q.say('Buy milk tomorrow', A('task', { what: 'buy milk', day: 'tomorrow' })); const on = q.e.store.between(addDays(DAY, 1), addDays(DAY, 1)).find((h) => h.act === 'do')!, put = await q.e.run({ do: 'move', id: on.id, day: addDays(DAY, 2) }); await q.e.run({ do: 'clear', day: addDays(DAY, 2) }); assert.equal((await q.e.run({ do: 'undo', change: put.change! })).line, undefined, 'moved, and cleared by the same person');
});
test('"No" after another name with a sign in the old one, and with one of two hours stopped', async () => {
  const l = await life('08:00'), t = await l.say('Remind me to take B-12 every day at 9 pm and buy milk'); l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, name: 'B12 Forte' }) as Rec))); await l.tap(t.id, 'No'); assert.deepEqual(l.e.store.things('rhythm').map((x) => x.name), ['Take B12 Forte']);
  const z = (time: string) => A('task', { what: 'take Zorbix', time, repeat: 'daily' });
  for (const moved of [false, true]) {
    const m = await life('08:00'), u = await m.say('Remind me to take Zorbix every day at 9 am and take Zorbix every day at 9 pm', z('09:00'), z('21:00')); m.e.change(() => m.e.store.commit('me', m.e.store.things('rhythm').flatMap((x) => (x.rule!.at === '09:00' ? [{ ...x, state: 'dropped' } as Rec] : moved ? [{ ...x, rule: { ...x.rule!, at: '09:00' } } as Rec] : []))));
    if (moved) await m.e.run({ do: 'tick', id: m.e.store.between(DAY, DAY).find((h) => h.slot && h.state === 'planned')!.id, done: true });
    const n = await m.tap(u.id, 'No'); assert.deepEqual(m.e.store.things('rhythm').map((x) => x.rule!.at), [moved ? '09:00' : '21:00']); if (moved) assert.deepEqual(m.e.store.between(DAY, DAY).filter((h) => h.slot).map((h) => h.state), ['done']); else assert.doesNotMatch(n.line!, /09:00/, 'what was stopped is not said to ring');
  }
});
test('what was taken is never put to an hour that is still to come, and the mark stays as it was (#86, row 48)', async () => {
  for (const [now, time, was, is] of [['20:30', '21:00', '23T20:30', '23T20:30'], ['20:30', '20:10', '23T20:30', '23T20:10'], ['01:00', '02:00', '23T01:00', '23T01:00'], ['01:00', '00:30', '23T01:00', '23T00:30'], ['01:00', '23:30', '23T01:00', '22T23:30']]) {
    const l = await life(now, ...ONE()), marks = () => l.e.store.between('2026-12-21', '2026-12-24').filter((h) => h.act === 'do' && h.state === 'done').map((h) => h.when.start!.slice(8)); await l.say('Took Metformin', A('log', { what: 'Metformin' })); assert.deepEqual(marks(), [was]);
    const t = await l.say(`No, ${time}`, A('correct', { time })); assert.deepEqual(marks(), [is], `${now}, ${time}`); if (is === was) { assert.equal(t.change, undefined); assert.match(t.line!, /changed nothing|could not change/); }
  }
});
test('a medicine that has not begun is not off: its first day is said, and it is not offered to start again (#86, row 42)', async () => {
  for (const now of ['10:00', '21:00']) for (const [from, says] of [['2026-12-24', 'Thu 24'], ['2026-12-26', 'Sat 26']]) for (const [w, a] of [['Do not stop Metformin', A('drop', { what: 'Metformin' })], ["Move tonight's Metformin to 11 pm", A('move', { what: 'Metformin', day: 'today', time: '23:00' })]] as [string, Act][]) {
    const l = await life(now, ...ONE().map((r) => ('rule' in r ? { ...r, rule: { ...r.rule, from } } as Rec : r))), was = await l.next(3), t = await l.say(w, a);
    assert.equal(t.question, undefined, w); assert.equal(t.line, `I changed nothing. Metformin rings at 20:00 as before. It rings every day, from ${says}.`, `${now}, ${w}`); assert.deepEqual(await l.next(3), was);
  }
});
test('from one at night back to the evening, when that hour is over: nothing rings tonight, and it is said when it rings next (#86, row 32)', async () => {
  const night = A('move', { what: 'Metformin', time: '01:00' }), to = (time: string) => A('move', { what: 'Metformin', time }), [line, day] = medicine('Metformin', '01:00');
  for (const back of ['20:00', '08:00']) for (const how of ['move', 'correct'] as const) {
    const l = await life('20:05', ...ONE()); await l.say('Move Metformin to 1 am', night); const t = await l.say(how === 'move' ? `Move Metformin to ${back}` : `No, ${back}`, how === 'move' ? to(back) : A('correct', { time: back }));
    assert.match(t.line!, /It rings again on Thu 24 Dec\.$/, how); assert.deepEqual(await l.next(2), [`24T${back}`, `25T${back}`]); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.next(2), ['24T01:00', '25T01:00'], 'taken back');
  }
  // The same by the button (row 41).
  for (const [now, to, next] of [['20:05', '20:00', ' It rings again on Thu 24 Dec.'], ['10:00', '20:00', '']]) { const l = await life(now, ...medicine('Metformin', '01:00')), q = await l.say(`Take Metformin every day at ${to}`, A('task', { what: 'Metformin', time: to, repeat: 'daily' })), t = await l.tap(q.id, 'Instead of 01:00'); assert.equal(t.line, `Metformin, every day at ${to}.${next}`); assert.deepEqual(await l.next(1), [next ? '24T20:00' : '23T20:00']); }
  // Nothing is lost, so nothing more is said: an hour that is ahead, one that does not come today, and one that was in the evening.
  const rows: [Rec[], string, string[], string?][] = [[medicine('Metformin', '01:00'), '21:00', ['23T21:00', '24T21:00']], [[line, { ...day, rule: { freq: 'day', every: 2, from: '2026-12-01', at: '01:00' } } as Rec].map((r) => (r.id === day.id ? { ...r, rule: { freq: 'day', every: 2, from: '2026-12-02', at: '01:00' } } as Rec : r)), '20:00', ['24T20:00', '26T20:00'], ' It rings every other day.'], [[line, { ...day, rule: { freq: 'week', from: '2026-12-01', on: [5], at: '01:00' } } as Rec], '20:00', ['25T20:00', '01T20:00'], ' It rings every Friday.']];
  for (const [recs, time, want, days = ''] of rows) { const l = await life('20:05', ...recs), t = await l.say(`Move Metformin to ${time}`, to(time)); assert.equal(t.line, `Metformin is now ${time}.${days}`); assert.deepEqual(await l.next(2), want); }
  const two = await life('10:00', ...medicine('Metformin', '01:00'), { ...day, id: 'noon', rule: { freq: 'day', from: '2026-12-01', at: '13:00' } } as Rec), n = await two.say('Move Metformin to 8 am', to('08:00')); if (n.state === 'asking') await two.tap(n.id, n.question!.options[0].label); assert.deepEqual(two.rules(), ['Metformin 08:00', 'Metformin 13:00']); const said = (await two.e.once('turn', { id: n.id })).line!; assert.match(said, /is now 08:00/); assert.doesNotMatch(said, /rings again/, 'the one of 13:00 rings today');
  // After midnight that evening is still ahead: it is moved, and rings once.
  const l = await life('02:00', ...medicine('Metformin', '01:00')), t = await l.say('Move Metformin to 8 pm', to('20:00')); assert.ok(t.change, t.line); assert.deepEqual(await l.next(2), ['23T20:00', '24T20:00']);
});
test('two Undos in a row bring back what stood first, also where a dose was written again in between', async () => {
  const l = await life('10:00', ...ONE()); const skip = await l.say('Skip Metformin today', A('drop', { what: 'Metformin', day: 'today' })), off = l.open(), start = await l.say('Start Metformin again'); let s = start; if (s.state === 'asking') s = await l.tap(s.id, 'Yes'); assert.ok(skip.change && s.change, s.line);
  const again = await l.say('Move Metformin to 10 pm today', A('move', { what: 'Metformin', day: 'today', time: '22:00' })); assert.ok(again.change, again.line); assert.deepEqual(await l.next(1), ['23T22:00']);
  await l.e.run({ do: 'undo', change: again.change! }); assert.deepEqual(await l.next(1), ['23T20:00']); await l.e.run({ do: 'undo', change: s.change! }); assert.deepEqual(l.open(), off);
});
test('one day that is put right never changes every day (#86, rows 16 and 33)', async () => {
  const rows: [string, string, Partial<Act>][] = [['01:00', 'No, today 11 pm', { day: 'today', time: '23:00' }], ['21:00', 'No, 10 pm tomorrow', { day: 'tomorrow', time: '22:00' }]];
  for (const at of ['10:00', '20:05']) for (const [first, words, fix] of rows) {
    const l = await life(at, ...ONE()); await l.say(`Move Metformin to ${first}`, A('move', { what: 'Metformin', time: first })); const was = l.open(); let t = await l.say(words, A('correct', fix)); for (let i = 0; i < 2 && t.state === 'asking'; i++) t = await l.tap(t.id, t.question!.options[0].label);
    assert.deepEqual(l.rules(), [`Metformin ${first}`], `${words}: ${t.line}`); if (!t.change) assert.deepEqual(l.open(), was); assert.doesNotMatch(t.change ? '' : t.line!, /I have changed it|is now/);
  }
  // It begins tomorrow, and tomorrow is named: that is all of it.
  const b = await life('10:00'); let f = await b.say('Take Metformin every day from tomorrow at 8 pm', A('task', { what: 'Metformin', day: 'tomorrow', time: '20:00', repeat: 'daily' })); if (f.state === 'asking') f = await b.tap(f.id, 'Yes'); assert.deepEqual(await b.next(1), ['24T20:00'], f.line); const g = await b.say('No, tomorrow at 9 pm', A('correct', { day: 'tomorrow', time: '21:00' })); assert.ok(g.change, g.line); assert.deepEqual(await b.next(2), ['24T21:00', '25T21:00']);
  // With no day said, or "every day", it is every day's as before.
  const l = await life('10:00', ...ONE()); await l.say('Move Metformin to 1 am', A('move', { what: 'Metformin', time: '01:00' })); assert.ok((await l.say('No, 11 pm', A('correct', { time: '23:00' }))).change); assert.deepEqual(l.rules(), ['Metformin 23:00']);
});
test('"Only today", then "No, 23:30": today alone goes there, and every other day stays (#86, row 39)', async () => {
  const once = async (at: string) => { const l = await life(at, ...ONE()); let t = await l.say('Take Metformin every day at 22:00 and Move Metformin to 22:00', A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' }), A('move', { what: 'Metformin', time: '22:00' })); for (let i = 0; i < 4 && t.state === 'asking'; i++) t = await l.tap(t.id, t.question!.options[0].label); assert.deepEqual(await l.next(2), ['23T22:00', '24T20:00']); return l; };
  for (const at of ['10:00', '20:05']) for (const [words, fix] of [['No, 23:30', { time: '23:30' }], ['No, 23:30', { time: '23:30', repeat: 'daily' }], ['No, Metformin at 23:30', { what: 'Metformin', time: '23:30' }], ['No, today 23:30', { day: 'today', time: '23:30' }]] as [string, Partial<Act>][]) {
    const l = await once(at), t = await l.say(words, A('correct', fix)); assert.ok(t.change, t.line); assert.deepEqual(l.rules(), ['Metformin 20:00']); assert.deepEqual(await l.next(3), ['23T23:30', '24T20:00', '25T20:00'], words); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.next(2), ['23T22:00', '24T20:00']);
  }
  // "Every day" and another name are said of the medicine, and not of one evening.
  const e = await once('10:00'); await e.say('No, every day at 23:30', A('correct', { time: '23:30', repeat: 'daily' })); assert.deepEqual(e.rules(), ['Metformin 23:30']);
  const g = await once('10:00'); await g.say('No, Glycomet', A('correct', { what: 'Glycomet' })); assert.deepEqual(g.rules(), ['Glycomet 20:00']);
});
test('"No, today at 9 pm" after "every day": the button puts today there, and no other day (#86, row 40)', async () => {
  const today = A('correct', { day: 'today', time: '21:00' });
  const l = await life('10:00', ...OTHER()); await l.say('Take Metformin every day at 8 pm', A('task', { what: 'Metformin', time: '20:00', repeat: 'daily' })); const q = await l.say('No, today at 9 pm', today); assert.equal(q.state, 'asking'); const t = await l.tap(q.id, 'Metformin, 20:00');
  assert.equal(t.line, 'Metformin is now today at 21:00.'); assert.deepEqual(l.rules(), ['Metformin 20:00', 'Thyronorm 07:00']); assert.deepEqual((await l.next(5)).filter((x) => !x.endsWith('07:00')), ['23T21:00', '24T20:00', '25T20:00']); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual((await l.next(1)), ['23T20:00']);
  // Of two hours the one that is tapped goes, and the other stays.
  const m = await life('06:00', ...TWO()); await m.say('Move the evening Metformin to 10 pm', A('move', { what: 'evening Metformin', time: '22:00' })); const w = await m.say('No, today at 9 pm', today); await m.tap(w.id, 'Metformin, 22:00'); assert.deepEqual(m.rules(), ['Metformin 08:00', 'Metformin 22:00']); assert.deepEqual(await m.next(4), ['23T08:00', '23T21:00', '24T08:00', '24T22:00']);
  // The hour is over when the button is tapped: nothing is moved there.
  const o = await life('20:05', ...OTHER()); await o.say('Take Metformin every day at 9 pm', A('task', { what: 'Metformin', time: '21:00', repeat: 'daily' })); const x = await o.say('No, today at 8 pm', A('correct', { day: 'today', time: '20:00' })), was = o.open(); if (x.state === 'asking') await o.tap(x.id, 'Metformin, 21:00'); assert.deepEqual(o.open(), was); assert.deepEqual(o.rules(), ['Metformin 21:00', 'Thyronorm 07:00']);
});
test('"No, every day at 9 pm" gives a medicine no other name', async () => {
  for (const words of ['No, every day at 9 pm', 'No, Metformin every day at 9 pm']) { const l = await life('10:00', ...OTHER()); await l.say('Take Metformin every day at 10 pm', A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' })); await l.say(words, A('correct', { time: '21:00', repeat: 'daily' })); assert.deepEqual(l.rules(), ['Metformin 21:00', 'Thyronorm 07:00'], words); }
});
test('"No, every day at 9:30 pm" is said of the medicine and not of one evening that was moved: nothing is changed, and the hours that ring are named', async () => {
  for (const [recs, first, rules] of [[ONE(), 'Move Metformin to 10 pm today', ['Metformin 20:00']], [TWO(), 'Move the evening Metformin to 10 pm today', ['Metformin 08:00', 'Metformin 20:00']]] as [Rec[], string, string[]][]) {
    const l = await life('06:00', ...recs); await l.say(first, A('move', { what: recs.length > 2 ? 'evening Metformin' : 'Metformin', day: 'today', time: '22:00' })); const was = l.open(), t = await l.say('No, every day at 21:30', A('correct', { time: '21:30', repeat: 'daily' })); assert.equal(t.change, undefined, t.line); assert.match(t.line!, /I changed nothing.*Today it rings at .*22:00/); assert.deepEqual(l.rules(), rules); assert.deepEqual(l.open(), was);
    // A reader wrote "daily", and nobody said so: it is that evening's.
    await l.say('No, 21:30', A('correct', { time: '21:30', repeat: 'daily' })); assert.deepEqual(l.rules(), rules);
  }
});
test('"Today it stays at 22:00" is true after "No, every day at 9 am" too', async () => {
  const l = await life('10:00', ...ONE()); await l.say('Move Metformin to 10 pm', A('move', { what: 'Metformin', time: '22:00' })); const t = await l.say('No, every day at 9 am', A('correct', { time: '09:00', repeat: 'daily' })); assert.match(t.line!, /Today it stays at 22:00/); assert.deepEqual(await l.next(3), ['23T22:00', '24T09:00', '25T09:00']);
  const m = await life('10:00', ...ONE()), q = await m.say('Take Metformin every day at 22:00', A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' })); await m.tap(q.id, 'As well'); const w = await m.say('No, every day at 9 am', A('correct', { time: '09:00', repeat: 'daily' })); await m.tap(w.id, 'Instead of 20:00'); assert.deepEqual(await m.next(4), ['23T20:00', '23T22:00', '24T09:00', '24T22:00']);
});
test('"Instead of 20:00" moves the hour that was tapped, also with "every day" or its name', async () => {
  for (const [words, fix] of [['No, every day at 23:30', { time: '23:30', repeat: 'daily' }], ['No, Metformin at 23:30', { what: 'Metformin', time: '23:30' }]] as [string, Partial<Act>][]) {
    const l = await life('10:00', ...ONE()), q = await l.say('Take Metformin every day at 22:00', A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' })); await l.tap(q.id, 'As well'); assert.deepEqual(l.rules(), ['Metformin 20:00', 'Metformin 22:00']);
    const w = await l.say(words, A('correct', fix)); await l.tap(w.id, 'Instead of 20:00'); assert.deepEqual(l.rules(), ['Metformin 22:00', 'Metformin 23:30'], words);
  }
});
/** "Remind me to take Zorbix every day at 9 pm and buy milk", with what the tests of #86 do to it. */
async function zorbix(at = '10:00') {
  const l = await life(at), t = await l.say('Remind me to take Zorbix every day at 9 pm and buy milk'), hour = (to: string) => l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, at: to } }) as Rec))).at;
  const day = () => l.e.store.between(DAY, DAY).filter((h) => h.slot).map((h) => h.state).join(), tick = async (done = true) => (await l.e.run({ do: 'tick', id: l.e.store.between(DAY, DAY).find((h) => h.slot && (h.state === 'planned') === done)!.id, done })).change!, undo = async (change: string) => (await l.e.run({ do: 'undo', change })).change!, rules = () => l.e.store.things('rhythm').map((x) => `${x.name} ${x.rule!.at}`).join();
  return { ...l, id: t.id, told: l.e.store.causedBy(t.id)[0].at, no: async () => (await l.tap(t.id, 'No')).change!, hour, day, tick, undo, rules };
}
test('ticked, and "No" or its Undo comes after it: the day stays ticked, and with the tick taken back it is open again (#86, row 66)', async () => {
  // Another hour, "No", ticked, and "No" taken back. Then the tick is taken back and put back.
  const a = await zorbix(); a.hour('22:00'); const no = await a.no(), took = await a.tick(), back = await a.undo(no); assert.equal(a.rules(), 'Zorbix 22:00'); assert.equal(a.day(), 'done'); assert.deepEqual(await a.next(1), ['24T22:00']);
  const off = await a.undo(took); assert.equal(a.day(), 'planned', 'a tick that is taken back rings again'); assert.deepEqual(await a.next(1), ['23T22:00']); await a.undo(off); assert.equal(a.day(), 'done');
  await a.undo(back); assert.equal(a.rules(), 'Take Zorbix 22:00'); assert.equal(a.day(), 'done', 'one mark, and not one for each'); await a.tick(false); assert.equal(a.day(), 'planned', 'and with the button too');
  // The same, and it is unticked with the button on the one that came back.
  const b = await zorbix(); b.hour('22:00'); const n = await b.no(); await b.tick(); await b.undo(n); await b.tick(false); assert.equal(b.day(), 'planned'); assert.deepEqual(await b.next(1), ['23T22:00']);
  // Ticked, taken back, "No", and the tick put back.
  const c = await zorbix(), tick = await c.tick(), gone = await c.undo(tick); await c.no(); const u = await c.undo(gone); assert.equal(c.rules(), 'Take Zorbix 21:00'); assert.equal(c.day(), 'done'); await c.undo(u); assert.equal(c.day(), 'planned');
});
test('their days are taken back after "Only today" was: every day has its old hour (#86, row 67)', async () => {
  for (const between of [false, true]) {
    const l = await twice('10:00', {}), days = l.e.change(() => l.e.store.commit('me', l.e.store.things('rhythm').map((x) => ({ ...x, rule: { ...x.rule!, freq: 'week', on: [3, 5] } }) as Rec))), rule = () => l.e.store.things('rhythm').map((x) => `${x.rule!.freq} ${x.rule!.on ?? ''} ${x.rule!.at}`), only = await l.tap(l.t.id, 'Only today'), undo = async (change: string) => (await l.e.run({ do: 'undo', change })).change!;
    if (between) await undo(await undo(l.e.store.causedBy(l.t.id)[0].at)); await undo(only.change!); assert.deepEqual(rule(), ['week 3,5 20:00']); await undo(days.at); assert.deepEqual(rule(), ['day  20:00'], `${between}`);
  }
});
test('a sentence of more than a month ago is put back, and what "No" had replaced stays away (#86, row 68)', async () => {
  const l = await zorbix(); await l.no(); l.to('10:00', addDays(DAY, 20)); const gone = await l.undo(l.told); l.to('10:00', addDays(DAY, 35)); await l.undo(gone); assert.equal(l.rules(), 'Take Zorbix 21:00'); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk']);
});
test('"No" is taken back and nobody had touched the medicine: every hour of it rings again, and with "No" put back it rings once (#86, row 72)', async () => {
  for (const at of [['21:00'], ['09:00', '21:00']]) for (const between of [false, true]) {
    const l = await life('08:00'), t = await l.say(`Remind me to ${at.map((x) => `take Zorbix every day at ${x}`).join(' and ')} and buy milk`, ...at.map((time) => A('task', { what: 'take Zorbix', time, repeat: 'daily' })), A('task', { what: 'buy milk' })), told = l.e.store.causedBy(t.id)[0].at;
    const undo = async (change: string) => { const u = await l.e.run({ do: 'undo', change }); assert.ok(u.ok); assert.equal(u.line, undefined, 'nobody has changed it since'); return u.change!; }, is = (name: string, how: string) => { assert.deepEqual(l.e.store.things('rhythm').map((x) => `${x.name} ${x.rule!.at}`).sort(), at.map((x) => `${name} ${x}`), `${at}, ${between}, ${how}`); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk'], how); };
    is('Zorbix', 'said'); const no = (await l.tap(t.id, 'No')).change!; is('Take Zorbix', 'no medicine');
    // The sentence taken back and put back in between: what "No" had replaced was taken off once more then, and it is still "No" that took it off.
    if (between) { await undo(await undo(told)); is('Take Zorbix', 'the sentence put back'); }
    let last = no; for (let i = 0; i < 4; i++) { last = await undo(last); is(i % 2 ? 'Take Zorbix' : 'Zorbix', `${i}`); if (i % 2 === 0) assert.deepEqual(await l.next(at.length), at.map((x) => `23T${x}`), `${i}`); }
  }
});
test('set anew in the evening and then moved to an hour that is still to come: the line names the day it rings (#86, row 71)', async () => {
  const l = await life('20:10', ...ONE()), s = await l.say('Stop Metformin', A('drop', { what: 'Metformin' })); if (s.question) await l.tap(s.id, s.question.options.find((x) => /Stop it for good|^Yes/.test(x.label))!.label); await l.say('Metformin every day at 8 pm', A('task', { what: 'Metformin', repeat: 'daily', time: '20:00' })); assert.deepEqual(await l.next(1), ['24T20:00']);
  assert.equal((await l.say('Move Metformin to 9 pm every day', A('move', { what: 'Metformin', time: '21:00' }))).line, 'Metformin is now 21:00. It rings again on Thu 24 Dec.'); assert.deepEqual(await l.next(1), ['24T21:00']);
});
