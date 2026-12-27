// A medicine that rings already, and another hour for it: moved, or asked "instead, or as well?". Never two of one in silence, and never none (L1's find after #69).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), BP = () => medicine('BP tablet', '21:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life(at: string, ...recs: Rec[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at);
  const hours = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && isDose(e.store, x)).map((x) => x.rule!.at).sort(), next = async () => (await rings(e)).filter((x) => x.id.endsWith('/0')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(8, 16)).slice(0, 3);
  const tap = async (id: string, label: string) => { const v = await e.once('turn', { id }), o = v.question!.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question!.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  const today = () => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && isDose(e.store, h)).map((h) => `${h.when.start!.slice(11)} ${h.state}`).sort();
  /** The sentence with a reading given by hand, as a model would give it, or without one: then the phone reads it alone. */
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; if (by.length) await e.run({ do: 'connect', source: 'model', on: true }); return e.say(words); };
  return { e, hours, next, tap, today, say, to: (x: string) => { t.now = ms(x); } };
}
test('"Move my BP tablet to 8 am", without a service: it is moved and not doubled', async () => {
  for (const words of ['Move my BP tablet to 8 am', 'shift the BP tablet to 8 am', 'please change my BP tablet to 8 am', 'move my tablet to 8 am', 'BP ki goli subah 8 baje kar do']) { const l = life('06:00', ...BP()), t = await l.e.say(words); assert.deepEqual([t.state, l.hours()], ['done', ['08:00']], `${words}: ${t.line} ${t.question?.text}`); assert.deepEqual(await l.next(), ['22T08:00', '23T08:00', '24T08:00'], words); }
  const back = life('06:00', ...BP()), t = await back.e.say('Move my BP tablet to 8 am'); await back.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(back.hours(), ['21:00']);
  const today = life('06:00', ...BP()); await today.e.say('move the BP tablet to 10 pm today'); assert.deepEqual([today.hours(), await today.next()], [['21:00'], ['22T22:00', '23T21:00', '24T21:00']]);
  for (const words of ["don't move my BP tablet to 8 am", 'move my BP tablet to 8 am on Sundays', 'move Asha to 8 am']) { const l = life('06:00', ...BP()); await l.e.say(words); assert.deepEqual(l.hours(), ['21:00'], words); }
});
test('what is said of somebody else\'s tablet, or of one that is not on record, never moves or stops one\'s own', async () => {
  for (const words of ["move Papa's BP tablet to 7 pm", "Stop Papa's BP tablet", "skip Papa's BP tablet tonight", 'move Thyronorm to 7 pm', 'move the Thyronorm tablet to 7 pm', 'Stop Thyronorm', 'skip the Thyronorm tablet', 'move the tablet for the knee to 7 pm', 'Papa ki BP ki goli band karo', "cancel Amma's tablet", 'move Amma ki goli to 7 pm']) {
    const l = life('10:00', ...BP()); let t = await l.e.say(words) as Awaited<ReturnType<typeof l.tap>>; assert.doesNotMatch(t.question?.text ?? '', /for BP tablet\?|^BP tablet/, words); const o = t.question?.options.find((x) => /end|band/i.test(x.label)); if (o) t = await l.tap(t.id, o.label); assert.ok(l.hours().includes('21:00'), words); assert.deepEqual(l.today(), ['21:00 planned'], words);
  }
});
test('moved to an hour that is over today: today\'s stays where it was, it rings, and the line says so', async () => {
  const l = life('10:00', ...BP()), t = await l.e.say('Move my BP tablet to 8 am'); assert.equal(t.line, 'BP tablet is 08:00 from tomorrow. Today it stays at 21:00.'); assert.deepEqual(await l.next(), ['22T21:00', '23T08:00', '24T08:00']);
  const asked = life('10:00', ...BP()), q = await asked.e.say('BP tablet every day at 8 am'); assert.equal((await asked.tap(q.id, 'Instead of 21:00')).line, 'BP tablet is 08:00 from tomorrow. Today it stays at 21:00.'); assert.deepEqual(await asked.next(), ['22T21:00', '23T08:00', '24T08:00']);
  // One at night is of this night: with today's at nine as well it would be two in four hours.
  const night = life('10:00', ...BP()); await night.e.say('Move my BP tablet to 1 am'); assert.deepEqual(await night.next(), ['23T01:00', '24T01:00', '25T01:00']);
  // Taken already: nothing of today is left, and nothing rings again today.
  const had = life('21:10', ...BP()); await had.e.say('took the BP tablet'); await had.e.say('Move my BP tablet to 11 pm'); assert.deepEqual(await had.next(), ['23T23:00', '24T23:00', '25T23:00']);
});
test('another hour, and nobody said "move": instead, or as well?', async () => {
  for (const words of ['BP tablet every day at 8 am', 'BP tablet to 8 am', 'Remind me to take my BP tablet at 8 am']) {
    const l = life('06:00', ...BP()), t = await l.e.say(words); assert.equal(t.question?.text, 'BP tablet rings at 21:00 already. Shall it ring at 08:00 instead, or as well?', words); assert.deepEqual([t.question?.options.map((o) => o.label), l.hours()], [['Instead of 21:00', 'As well', 'Leave it'], ['21:00']]);
    await l.tap(t.id, 'As well'); assert.deepEqual(l.hours(), ['08:00', '21:00']);
    const a = life('06:00', ...BP()), b = await a.e.say(words); await a.tap(b.id, 'Instead of 21:00'); assert.deepEqual(a.hours(), ['08:00']); const c = life('06:00', ...BP()), d = await c.e.say(words); await c.tap(d.id, 'Leave it'); assert.deepEqual(c.hours(), ['21:00']);
  }
  const same = life('06:00', ...BP()); assert.equal((await same.e.say('BP tablet every day at 9 pm')).state, 'done'); assert.deepEqual(same.hours(), ['21:00']);
  const other = life('06:00', ...BP()); assert.equal((await other.e.say('Thyronorm every day at 6 am')).state, 'done'); assert.deepEqual(other.hours(), ['06:00', '21:00'], 'another medicine is none of its hours');
});
test('of two hours the near one moves, and in doubt it is asked which', async () => {
  const near = life('06:00', ...TWO()); await near.e.say('Move metformin to 9 am'); assert.deepEqual(near.hours(), ['09:00', '20:00']);
  const far = life('06:00', ...TWO()), t = await far.e.say('Move metformin to 2 in the afternoon'); assert.deepEqual([t.question?.text, far.hours()], ['Metformin rings at 08:00, 20:00. Which one shall ring at 14:00?', ['08:00', '20:00']]); await far.tap(t.id, 'Instead of 20:00'); assert.deepEqual(far.hours(), ['08:00', '14:00']);
  // An hour from each of them: near to both, and nobody can tell.
  const mid = life('06:00', ...medicine('Metformin', '08:00'), { ...medicine('Metformin', '10:00')[1], id: 'second' } as Rec), q = await mid.e.say('Move metformin to 9 am'); assert.deepEqual([q.state, mid.hours()], ['asking', ['08:00', '10:00']]);
});
// #73, number 3: of two doses the hour or the part of the day that was said chooses. Each with a reading by hand and with the phone alone, because one sentence has one answer.
const ROADS = (words: string, act: Act): [string, Act[]][] => [[`${words} (by hand)`, [act]], [`${words} (the phone)`, []]];
test('"Stop the morning metformin" stops that one, and the line says that the other rings on', async () => {
  // What a model reads is asked first as well since the LEAD's rule for step8c, so the button is not always "End it". The words of both stand in stop-sure.test.ts.
  for (const words of ['Stop the morning metformin', 'No more metformin at 8 am', 'Stop the metformin at 8 am']) for (const [name, by] of ROADS(words, A('drop', { what: 'metformin', ...(/8/.test(words) ? { time: '08:00' } : {}) }))) {
    const l = life('10:00', ...TWO()); let t = await l.say(words, ...by) as Awaited<ReturnType<typeof l.tap>>; if (t.question) t = await l.tap(t.id, t.question.options.find((o) => /^(?:End it|Stop it for good)$/.test(o.label))!.label); assert.deepEqual([l.hours(), t.line], [['20:00'], 'Metformin at 08:00 is off. 20:00 rings on.'], name);
  }
  // Taken already this morning: tonight's was left out for it.
  const had = life('08:10', ...TWO()); await had.say('took my metformin'); had.to('10:00'); const q = await had.say('No more metformin at 8 am', A('drop', { what: 'metformin', time: '08:00' })); await had.tap(q.id, 'Stop it for good'); assert.deepEqual([had.hours(), had.today()], [['20:00'], ['08:10 done', '20:00 planned']]);
  const all = life('10:00', ...TWO()); await all.say('Stop metformin', A('drop', { what: 'metformin' })); assert.deepEqual(all.hours(), [], 'with no hour it is the whole of it');
  const none = life('10:00', ...TWO()), t = await none.say('Stop the metformin at 2 in the afternoon', A('drop', { what: 'metformin', time: '14:00' })); assert.deepEqual([t.question?.options.map((o) => o.label), none.hours()], [['Metformin, 08:00', 'Metformin, 20:00', 'All of them', 'Leave it'], ['08:00', '20:00']]);
});
test('"I will skip it tonight", said in the morning, leaves out tonight\'s and not this morning\'s', async () => {
  for (const [name, by] of ROADS('I will skip metformin tonight', A('drop', { what: 'metformin', day: 'today' }))) { const l = life('07:30', ...TWO()), t = await l.say('I will skip metformin tonight', ...by); assert.deepEqual([l.today(), t.line], [['08:00 planned', '20:00 skipped'], 'Metformin, 20:00: left out today. 08:00 rings.'], name); }
  for (const [name, by] of ROADS('Skip metformin', A('drop', { what: 'metformin', day: 'today' }))) { const l = life('07:30', ...TWO()), t = await l.say('Skip metformin', ...by); assert.deepEqual([t.question?.options.map((o) => o.label), l.today()], [['Metformin, 08:00', 'Metformin, 20:00', 'Leave it'], ['08:00 planned', '20:00 planned']], name); }
  // The one that was said is taken. The other is offered, and never left out for it.
  const had = life('08:10', ...TWO()); await had.say('took my metformin'); const t = await had.say('Skip the metformin at 8 am', A('drop', { what: 'metformin', day: 'today', time: '08:00' })); assert.deepEqual([t.state, had.today()], ['asking', ['08:10 done', '20:00 planned']]);
  const did = life('20:30', ...TWO()); await did.say('I skipped metformin', A('log', { what: 'metformin', day: 'today' })); assert.deepEqual(did.today(), ['08:00 planned', '20:00 skipped'], 'what is over is about the last one that was due');
  const night = life('10:00', ...medicine('Telma', '00:30')); night.to('00:40'); await night.say('I skipped my Telma', A('log', { what: 'Telma', day: 'today' })); assert.deepEqual(night.e.store.between('2026-12-21', DAY).filter((h) => isDose(night.e.store, h)).map((h) => `${h.slot} ${h.state}`), ['2026-12-21 planned', `${DAY} skipped`], 'at 00:40 the one of 00:30, and not the one of the night before');
});
test('moved from one hour, it is that hour that moves; and "No, 9 pm" puts right the one that is near', async () => {
  for (const [name, by] of ROADS('Move metformin from 8 am to 11 am', A('move', { what: 'metformin', time: '11:00' }))) { const l = life('06:00', ...TWO()); await l.say('Move metformin from 8 am to 11 am', ...by); assert.deepEqual([l.hours(), l.e.store.things('line').length], [['11:00', '20:00'], 1], name); }
  // As far from the one as from the other, and only the words tell.
  const far = life('06:00', ...TWO()); await far.say('Move the evening metformin to 2 in the afternoon', A('move', { what: 'metformin', time: '14:00' })); assert.deepEqual(far.hours(), ['08:00', '14:00']);
  const day = life('06:00', ...TWO()); await day.say('Move the morning metformin to 2 in the afternoon today', A('move', { what: 'metformin', day: 'today', time: '14:00' })); assert.deepEqual([day.hours(), day.today()], [['08:00', '20:00'], ['14:00 planned', '20:00 planned']]);
  const fix = life('06:00'); await fix.say('Metformin at 8 am and 8 pm every day', A('task', { what: 'metformin', time: '08:00', repeat: 'daily' }), A('task', { what: 'metformin', time: '20:00', repeat: 'daily' })); assert.deepEqual(fix.hours(), ['08:00', '20:00']); await fix.say('No, 9 pm', A('correct', { time: '21:00' })); assert.deepEqual(fix.hours(), ['08:00', '21:00']);
});
test('"Stop the BP tablet at 9 pm", without a service: it is asked, it stops, and nobody is told that nothing rings while it does', async () => {
  for (const words of ['Stop the BP tablet at 9 pm', 'Stop my BP tablet', 'please cancel the BP tablet', 'BP ki goli band karo']) { const l = life('10:00', ...BP()), t = await l.say(words); assert.deepEqual([t.state, l.hours()], ['asking', ['21:00']], words); await l.tap(t.id, t.question!.options[0].label); assert.deepEqual(l.hours(), [], words); assert.deepEqual(await l.next(), [], words); }
  const no = life('10:00', ...BP()), t = await no.say('no BP tablet at 9 pm'); assert.deepEqual([t.line, no.hours()], ['I changed nothing. BP tablet rings at 21:00 as before.', ['21:00']]);
  const other = life('10:00', ...BP()); assert.equal((await other.say('no Thyronorm at 9 pm')).line, 'Kept. Nothing rings for this.');
});
test('a move is no name: whatever else stands in such a sentence, no medicine is made that is called "move metformin"', async () => {
  for (const words of ['Move metformin from 8 am to 11 am and 9 pm', 'Shift metformin 8 am 9 pm', 'move the metformin to 9 pm 10 pm', 'change metformin at 9 am and 9 pm']) { const l = life('06:00', ...TWO()); await l.say(words); assert.deepEqual([l.hours(), l.e.store.things('line').map((x) => x.name)], [['08:00', '20:00'], ['Metformin']], words); }
});
test('"All of them" is not asked again, and one that does not ring then is said to be so', async () => {
  const l = life('07:30', ...TWO()), t = await l.say('Stop metformin at 3 pm', A('drop', { what: 'metformin', time: '15:00' })), then = await l.tap(t.id, 'All of them'); assert.match(then.question?.text ?? '', /still rings\. Only this once, or for good\?$/); assert.deepEqual(l.hours(), ['08:00', '20:00']); await l.tap(t.id, 'Stop it for good'); assert.deepEqual(l.hours(), []);
  const two = life('10:00', ...medicine('Metformin', '20:00'), ...medicine('Thyronorm', '07:00')), q = await two.say('Skip my tablet tonight', A('drop', { what: 'tablet', day: 'today' })), one = await two.tap(q.id, 'Thyronorm'); assert.equal(one.question?.text, 'Thyronorm does not ring then. Do you mean this one?'); assert.deepEqual(two.today(), ['07:00 planned', '20:00 planned']);
});
test('"the evening one", where only a single evening has one: that one moves, and the daily one stays (#86, row 13)', async () => {
  const move = A('move', { what: 'Metformin', time: '21:00' });   // the phone alone does not read a sentence with two hours, and asks
  for (const words of ['Move the evening Metformin to 9 pm', 'Move my 8 pm Metformin to 9 pm']) for (const by of words.includes('8 pm') ? [[move]] : [[], [move]]) for (const [first, day, took] of [['Take Metformin at 8 pm today', '22', false], ['Take Metformin at 8 pm today', '22', true], ['Take Metformin at 8 pm tomorrow', '23', false]] as const) {
    const l = life('10:00', ...medicine('Metformin', '08:00')); if (took) await l.say('Took Metformin'); await l.say(first); const t = await l.say(words, ...by), what = `${first}, ${took}, ${words}, ${by.length}`;
    assert.equal(t.state, 'done', `${what}: ${t.question?.text}`); assert.match(t.line!, day === '22' ? /today at 21:00/ : /23 at 21:00/, what); assert.deepEqual((await l.next())[0], `${day}T21:00`, what); assert.ok(l.hours().includes('08:00') && !l.hours().includes('21:00'), `${what}: ${l.hours()}`); assert.ok(!(await l.next()).some((x) => x.endsWith('T20:00')), what);
    await l.e.run({ do: 'undo', change: t.change! }); assert.equal((await l.next()).filter((x) => x === `${day}T20:00`).length, 1, `${what}, undone`);
  }
  // Two single evenings: which one is asked, and nothing has moved.
  const two = life('10:00', ...medicine('Metformin', '08:00')); await two.say('Take Metformin at 8 pm today'); await two.say('Take Metformin at 8 pm tomorrow'); const q = await two.say('Move the evening Metformin to 9 pm'); assert.equal(q.state, 'asking'); assert.deepEqual((await two.next()).slice(0, 2), ['22T20:00', '23T20:00']);
  assert.deepEqual(q.question!.options.map((o) => o.label), ['Metformin, 20:00, today', 'Metformin, 20:00, Wed 23', 'Metformin, every day, 08:00', 'Leave it']); await two.tap(q.id, 'Metformin, 20:00, Wed 23'); assert.deepEqual([two.hours(), (await two.next()).slice(0, 2)], [['08:00'], ['22T20:00', '23T21:00']]);
  // The morning one rings every day, so it is the daily one that goes.
  const daily = life('10:00', ...medicine('Metformin', '08:00')); await daily.say('Take Metformin at 8 pm today'); await daily.say('Move the morning Metformin to 9 am', A('move', { what: 'Metformin', time: '09:00' })); assert.deepEqual([daily.hours(), (await daily.next())[0]], [['09:00'], '22T20:00']);
});
test('the evening one is asked about where it would fall silent, where "every day" was said, and where a daily one fits as well', async () => {
  const at = (time: string) => A('move', { what: 'Metformin', time });
  // The new hour is over: tonight's would be gone, and nobody told.
  for (const [now, words, act] of [['10:00', 'Move the evening Metformin to 9 am', at('09:00')], ['19:00', 'Move the evening Metformin to 6 pm', at('18:00')], ['10:00', 'Move the evening Metformin to 1 am', at('01:00')]] as const) {
    const l = life('10:00', ...medicine('Metformin', '08:00')); await l.say('Take Metformin at 8 pm today'); l.to(now); const t = await l.say(words, act); assert.equal(t.state, 'asking', `${words}: ${t.line}`); assert.deepEqual([l.hours(), (await l.next())[0]], [['08:00'], '22T20:00'], words);
  }
  for (const more of ['every day', 'from now on', 'for good', 'daily']) { const l = life('10:00', ...medicine('Metformin', '08:00')); await l.say('Take Metformin at 8 pm today'); const t = await l.say(`Move the evening Metformin to 9 pm ${more}`, at('21:00')); assert.equal(t.state, 'asking', more); assert.deepEqual(t.question!.options.map((o) => o.label), ['Metformin, 20:00, today', 'Metformin, every day, 08:00', 'Leave it'], more); assert.deepEqual([l.hours(), (await l.next())[0]], [['08:00'], '22T20:00'], more); }
  // It rang at eight and is not taken yet: that is when most people say it.
  for (const now of ['20:01', '20:40']) { const l = life('10:00', ...medicine('Metformin', '08:00')); await l.say('Take Metformin at 8 pm today'); l.to(now); const t = await l.say('Move the evening Metformin to 10 pm', at('22:00')); assert.equal(t.state, 'done'); assert.deepEqual([l.hours(), (await l.next())[0]], [['08:00'], '22T22:00'], now); }
  const both = life('10:00', ...medicine('Metformin', '17:00')); await both.say('Took Metformin'); await both.say('Take Metformin at 8 pm today'); const was = await both.next(), t = await both.say('Move the evening Metformin to 9 pm', at('21:00')); assert.equal(t.state, 'asking'); assert.deepEqual([both.hours().includes('17:00'), await both.next()], [true, was]);
});
test('a button for the evening one that is tapped when its hour is over moves nothing, and asks for another hour', async () => {
  const l = life('10:00', ...medicine('Metformin', '08:00')); await l.say('Took Metformin'); await l.say('Take Metformin at 8 pm today'); await l.say('Take Metformin at 8 pm tomorrow'); const q = await l.say('Move the evening Metformin to 9 pm'); l.to('21:30'); const doses = () => l.today(), was = doses();
  const t = await l.tap(q.id, 'Metformin, 20:00, today'); assert.deepEqual([t.state, t.question?.text], ['asking', 'At what time, for Metformin?']); assert.deepEqual(doses(), was);
  assert.deepEqual(t.question!.options.map((o) => o.label), ['22:00', '22:30', '23:00', 'Leave it']);
  const then = await l.tap(q.id, '22:00'); assert.equal(then.state, 'done', then.question?.text); assert.deepEqual([(await l.next()).slice(0, 2), l.hours().includes('22:00')], [['22T22:00', '23T20:00'], false]);
});
test('"every day" beside a daily one that was moved for one evening moves the daily one, and asks nothing', async () => {
  const l = life('10:00', ...medicine('Metformin', '20:00')); await l.say('move the Metformin tablet to 10 pm today'); assert.equal((await l.next())[0], '22T22:00'); const t = await l.say('Move the evening Metformin to 9 pm every day', A('move', { what: 'Metformin', time: '21:00' })); assert.deepEqual([t.state, l.hours(), (await l.next()).slice(0, 2)], ['done', ['21:00'], ['22T22:00', '23T21:00']], t.question?.text);
});
test('"Shaam wali Metformin raat 9 baje kar do" and "the 8 o\'clock Metformin": the evening one moves or it is asked, and the daily one stays (#86, rows 18 and 20)', async () => {
  const move = A('move', { what: 'Metformin', time: '21:00' });
  for (const words of ['Shaam wali Metformin raat 9 baje kar do', '8 baje wali Metformin raat 9 baje kar do', "Move the 8 o'clock Metformin to 9 pm"]) for (const by of [[], [move]]) {
    const l = life('10:00', ...medicine('Metformin', '08:00')); await l.say('Take Metformin at 8 pm today'); const t = await l.say(words, ...by), how = `${words}, ${by.length}: ${t.line} ${t.question?.text}`; assert.deepEqual(l.hours(), ['08:00'], how); if (by.length && words.startsWith('Shaam')) assert.equal(t.state, 'done', how); assert.equal((await l.next())[0], t.state === 'done' ? '22T21:00' : '22T20:00', how);
  }
  // Two that ring every day: "the 8 o'clock one" is either of them.
  const l = life('10:00', ...TWO()), t = await l.say("Move the 8 o'clock Metformin to 9 pm", move); assert.deepEqual([l.hours(), t.state], [['08:00', '20:00'], 'asking']);
});
test('"Move Metformin to 9" is nine in the morning or at night, and is asked whoever read it', async () => {
  for (const [words, at] of [['Move Metformin to 9', '09:00'], ['Metformin ko 9 baje kar do', '09:00']]) for (const now of ['06:00']) {
    const l = life(now, ...medicine('Metformin', '20:00')), t = await l.say(words, A('move', { what: 'Metformin', time: at })); assert.deepEqual([l.hours(), t.state, t.question?.options.slice(0, 2).map((o) => o.label)], [['20:00'], 'asking', ['09:00', '21:00']], `${words}, ${at} at ${now}: ${t.line}`); await l.tap(t.id, '21:00'); assert.deepEqual(l.hours(), ['21:00']);
  }
  // At ten nine in the morning is over, and the nine that is an hour away is the plain one.
  const late = life('10:00', ...medicine('Metformin', '20:00')); await late.say('Move Metformin to 9', A('move', { what: 'Metformin', time: '09:00' })); assert.deepEqual(late.hours(), ['21:00']);
  for (const words of ['Move Metformin to 9', 'Move Metformin to 9 pm', 'Move Metformin to 21:00', 'Move Metformin to 9 at night']) { const l = life('10:00', ...medicine('Metformin', '20:00')), t = await l.say(words, A('move', { what: 'Metformin', time: '21:00' })); assert.deepEqual([l.hours(), t.question], [['21:00'], undefined], words); }
});
test('"Nein, um 21 Uhr", "No, a las 21": a correction in every language we answer in is read, and one that is not filed names the hours that ring (#86, row 52)', async () => {
  for (const words of ['No, 9 pm', 'Nein, um 21 Uhr', 'No, a las 21', 'No, a las 9 de la noche', 'Não, às 21 horas', 'Non, à 21 heures', 'No, alle 21', 'Nahi, raat 9 baje', 'नहीं, रात 9 बजे']) { const l = life('10:00'); await l.say('Take Metformin every day at 8 pm', A('task', { what: 'Take Metformin', time: '20:00', repeat: 'daily' })); const t = await l.say(words, A('correct', { time: '21:00' })); assert.deepEqual([l.hours(), t.state], [['21:00'], 'done'], `${words}: ${t.line}`); }
  for (const [words, line] of [['Nein, um 21 Uhr und Milch kaufen', /klingelt wie bisher um 20:00/], ['No, the red one at 9 pm', /rings at 20:00 as before|which|changed/i]] as const) { const l = life('10:00'); await l.say('Take Metformin every day at 8 pm', A('task', { what: 'Take Metformin', time: '20:00', repeat: 'daily' })); const t = await l.say(words, A('correct', { time: '21:00' })); assert.match(`${t.line} ${t.question?.text ?? ''}`, line, words); assert.doesNotMatch(t.line ?? '', /^(?:Kept|Behalten)\.$/, words); }
});
test('a piece of its own name is no new name: Vitamin D stays Vitamin D, and Amma\'s stays hers (#86, rows 49 and 50)', async () => {
  for (const [name, words, what] of [['Vitamin D', 'No, Vitamin D at 9 pm', 'Vitamin'], ['Vitamin B12', 'No, Vitamin B12 at 9 pm', 'Vitamin'], ["Amma's Metformin", 'No, Metformin at 9 pm', 'Metformin']] as const) {
    const l = life('10:00'); await l.say(`${name} every day at 8 pm`, A('task', { what: name, time: '20:00', repeat: 'daily' })); const t = await l.say(words, A('correct', { what, time: '21:00' })); assert.deepEqual([l.hours(), l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => x.name)], [['21:00'], [name]], `${words}: ${t.line}`);
  }
});
test('the very first sentence says what became of the dose too, and not only of the bread (#86, rows 23 and 30)', async () => {
  const l = life('10:00', ...medicine('Metformin', '20:00')), t = await l.say('Move Metformin to 9 am today and buy bread', A('move', { what: 'Metformin', time: '09:00', day: 'today' }), A('task', { what: 'Buy bread' })); assert.match(t.line ?? '', /bread.*I changed nothing\. Metformin rings at 20:00 as before\./i); assert.deepEqual(l.hours(), ['20:00']);
  const m = life('10:00', ...medicine('Metformin', '20:00')), u = await m.say('Move Metformin to 10 pm today and buy milk', A('move', { what: 'Metformin', time: '22:00', day: 'today' }), A('task', { what: 'Buy milk' })); assert.match(u.line ?? '', /Two things|22:00/); assert.ok(m.today().includes('22:00 planned'));
});
test('taken at eight, or put to ten for today, and then "to 1 am": the night has one dose, so nothing is changed, and that is said (#95, e and f)', async () => {
  const to1 = A('move', { what: 'Metformin', time: '01:00' }), f = life('20:05', ...medicine('Metformin', '20:00')); await f.say('Took Metformin', A('log', { what: 'Metformin' })); f.to('22:00'); const t = await f.say('Move Metformin to 1 am', to1); assert.deepEqual([f.hours(), t.line], [['20:00'], 'I changed nothing. Metformin rings at 20:00 as before.']);
  const e = life('10:00', ...medicine('Metformin', '20:00')); await e.say('Move Metformin to 10 pm today', A('move', { what: 'Metformin', time: '22:00', day: 'today' })); const q = await e.say('Take Metformin at 9 pm', A('task', { what: 'Take Metformin', time: '21:00' })); await e.tap(q.id, 'Instead of 20:00'); await e.say('No, 1 am', A('correct', { time: '01:00' })); assert.deepEqual([e.hours(), (await e.next())[0]], [['21:00'], '22T22:00']);
  // In the morning nothing of that night is over, and it moves.
  const ok = life('10:00', ...medicine('Metformin', '20:00')); await ok.say('Move Metformin to 1 am', to1); assert.deepEqual(ok.hours(), ['01:00']);
});
test('ten today, and then every day at nine: today\'s stays where it was put, and the line says so (#95, d)', async () => {
  const l = life('10:00', ...medicine('Metformin', '20:00')); await l.say('Move Metformin to 10 pm today', A('move', { what: 'Metformin', time: '22:00', day: 'today' })); const q = await l.say('Take Metformin at 9 pm', A('task', { what: 'Take Metformin', time: '21:00' })), t = await l.tap(q.id, 'Instead of 20:00'); assert.equal(t.line, 'Metformin, every day at 21:00. Today it rings at 22:00.'); assert.deepEqual([l.hours(), (await l.next())[0]], [['21:00'], '22T22:00']);
  const own = life('10:00', ...medicine('Metformin', '20:00')), u = await own.say('Move Metformin to 9 pm', A('move', { what: 'Metformin', time: '21:00' })); assert.doesNotMatch(u.line ?? '', /Today/);
});
