// What is said of a medicine is held against the records before anything is written, as for everything else (#88, proposal 038).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, doseName, isDose, type Rec } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], OTHER = () => medicine('Thyronorm', '07:00');
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(at: string, ...recs: Rec[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at); await e.run({ do: 'connect', source: 'model', on: true });   // the answer to the very first sentence has words of its own, so where more than the medicine counts another one goes before
  const next = async (n = 3) => (await rings(e)).filter((x) => x.id.endsWith('/0')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(8, 16)).slice(0, n);
  const rules = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && isDose(e.store, x)).map((x) => `${doseName(e.store, x)} ${x.rule!.at}`).sort();
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; const x = await e.say(words); await e.idle(); return e.once('turn', { id: x.id }); };
  const tap = async (id: string, label: string) => { const o = (await e.once('turn', { id })).question!.options.find((x) => x.label === label); assert.ok(o, label); await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); return e.once('turn', { id }); };
  /** Open doses of a medicine, day by day. */
  const open = (days = 9) => e.store.between(DAY, addDays(DAY, days)).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && isDose(e.store, h)).map((h) => `${doseName(e.store, h)} ${h.when.start}`).sort();
  return { e, next, rules, say, tap, open };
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
      const before = JSON.stringify(l.open()); let t = await l.say(acts.map(said).join(' and '), ...acts.map((a) => A(a.do!, a as Partial<Act>))); for (let i = 0; i < 3 && t.state === 'asking' && t.question?.options.length; i++) t = await l.tap(t.id, t.question.options[which % t.question.options.length].label);
      const open = l.open(), why = JSON.stringify({ two, at, turns, told, line: t.line, open: open.slice(0, 8) }); told.push(t.line ?? ''); if (/^(I changed nothing|Your words are kept)/.test(t.line ?? '')) assert.equal(JSON.stringify(open), before, `nothing was changed, and it was: ${why}`); assert.equal(new Set(open).size, open.length, `two at one minute: ${why}`);
      for (const [, x, hour] of (t.line ?? '').matchAll(/(Metformin|Thyronorm) is now (?:\S+ )*?(?:at )?(\d\d:\d\d)\./g)) assert.ok(open.some((o) => o.startsWith(`${x} `) && o.endsWith(hour)), `said, and it does not ring: ${why}`);
    }
  }), { numRuns: Number(process.env.RUNS ?? 40) });
});
