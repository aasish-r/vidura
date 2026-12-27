// A medicine that is stopped or left out at another time than now (board, 7983456026). "Stop Metformin from February" ended it today, "No Metformin next week" left out tonight's, and "from 5 January to 7 January" left out one dose.
// The rule: it is said back with the first and the last day, and nothing ends before the yes. No native speaker has read the sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Day, isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const TODAY = '2026-12-22', A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: 'Metformin', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
/** Said on Tuesday 22 December at ten. `act`: a reading by hand, as a model gives it. Without one the phone is alone. */
async function life(recs: Rec[], act?: Act, at = '10:00') {
  const t = { now: Date.parse('2026-12-01T05:00:00+05:30') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (act && job === 'understand' ? { ok: true, out: { acts: [act], unsure: 'none' } } : { ok: false, why: 'offline' }) });
  e.change(() => e.store.commit(e.ctx().w.me, recs)); if (act) await e.run({ do: 'connect', source: 'model', on: true }); t.now = Date.parse(`${TODAY}T${at}:00+05:30`);
  /** The days on which one still rings, of the 120 that come, at this hour. */
  const on = (at = '20:00') => Array.from({ length: 120 }, (_, i) => addDays(TODAY, i)).filter((d) => e.store.between(d, d).some((h) => h.act === 'do' && isDose(e.store, h) && h.state === 'planned' && h.when.start?.endsWith(at)));
  return { e, on, off: (at?: string) => { const all = new Set(on(at)); return Array.from({ length: 120 }, (_, i) => addDays(TODAY, i)).filter((d) => !all.has(d)); }, pick: async (words: string, key: string) => { const q = await e.say(words); await e.run({ do: 'choose', turn: q.id, key }); return (await e.once('turn', { id: q.id })).line; } };
}
const days = (a: Day, b: Day) => { const out: Day[] = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; }, END = addDays(TODAY, 119);
const span = (first: string, last: string, next: string) => `Metformin: off from ${first} to ${last}. It rings again on ${next}.`, from = (last: string, first: string) => `Metformin: the last one is on ${last}. From ${first} on it does not ring.`;
const SAID: [string, string, Day, Day, Act?][] = [
  ['Stop Metformin from February', from('Sun 31 Jan 2027', 'Mon 1 Feb 2027'), '2027-02-01', END, A('drop')],
  ['Stop Metformin from tomorrow', from('Tue 22 Dec', 'Wed 23 Dec'), '2026-12-23', END, A('drop', { day: 'tomorrow' })],
  ['No more Metformin after 5 January', from('Tue 5 Jan 2027', 'Wed 6 Jan 2027'), '2027-01-06', END, A('drop', { day: '2027-01-05' })],
  ['No Metformin next week', span('Mon 28 Dec', 'Sun 3 Jan 2027', 'Mon 4 Jan 2027'), '2026-12-28', '2027-01-03', A('drop', { day: 'next-week' })],
  ['No Metformin from 5 January to 7 January', span('Tue 5 Jan 2027', 'Thu 7 Jan 2027', 'Fri 8 Jan 2027'), '2027-01-05', '2027-01-07', A('drop', { day: '2027-01-05' })],
  ['No Metformin from 28 to 30 December', span('Mon 28 Dec', 'Wed 30 Dec', 'Thu 31 Dec'), '2026-12-28', '2026-12-30', A('drop', { day: '2026-12-28' })],
  ['No Metformin 28-30 December', span('Mon 28 Dec', 'Wed 30 Dec', 'Thu 31 Dec'), '2026-12-28', '2026-12-30', A('drop', { day: '2026-12-28' })],
  ['No Metformin for 3 days', span('Tue 22 Dec', 'Thu 24 Dec', 'Fri 25 Dec'), TODAY, '2026-12-24', A('drop', { day: 'today' })],
  ['Pause Metformin for 5 days', span('Tue 22 Dec', 'Sat 26 Dec', 'Sun 27 Dec'), TODAY, '2026-12-26', A('drop')],
  ['Pause Metformin for a week', span('Tue 22 Dec', 'Mon 28 Dec', 'Tue 29 Dec'), TODAY, '2026-12-28', A('drop')],
  ['Stop Metformin until Monday', span('Tue 22 Dec', 'Mon 28 Dec', 'Tue 29 Dec'), TODAY, '2026-12-28', A('drop', { day: 'mon' })],
  ['skip Metformin tomorrow and Thursday', span('Wed 23 Dec', 'Thu 24 Dec', 'Fri 25 Dec'), '2026-12-23', '2026-12-24', A('log', { day: 'tomorrow' })],
  ['No Metformin on Friday', 'Metformin: off on Fri 25 Dec. It rings again on Sat 26 Dec.', '2026-12-25', '2026-12-25', A('drop', { day: 'fri' })],
  ['skip Metformin on Friday', 'Metformin: off on Fri 25 Dec. It rings again on Sat 26 Dec.', '2026-12-25', '2026-12-25', A('log', { day: 'fri' })],
  ['repu nunchi Metformin vaddu', from('Tue 22 Dec', 'Wed 23 Dec'), '2026-12-23', END, A('drop')],
  ['nalaiku Metformin vendam', 'Metformin: off on Wed 23 Dec. It rings again on Thu 24 Dec.', '2026-12-23', '2026-12-23', A('drop')],
];

test('a stop or a pause that is not simply now is said back with its days, and nothing changes before the yes', async () => {
  for (const [words, line, a, b, act] of SAID) for (const by of [undefined, act]) {
    const l = await life(ONE(), by), name = `${words} (${by ? 'a reader' : 'the phone'})`, was = await rings(l.e), t = await l.e.say(words); assert.equal(t.question?.text, `${line} Is that right?`, name); assert.deepEqual(t.question?.options.map((o) => o.label), ['Yes', 'Leave it'], name); assert.deepEqual(l.off(), [], `${name}: before the yes`); assert.deepEqual((await rings(l.e)).map((x) => x.id), was.map((x) => x.id), name);
    await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.equal((await l.e.once('turn', { id: t.id })).line, line, name); assert.deepEqual(l.off(), days(a, b), name);
    await l.e.say('undo'); assert.deepEqual(l.off(), [], `${name}: Undo`);
    const no = await life(ONE(), by); await no.pick(words, 'leave'); assert.deepEqual(no.off(), [], `${name}: leave it`);
  }
});
test('a yes in words is a yes, and in Hindi and the five it is asked in their own words', async () => {
  const l = await life(ONE()); await l.e.say('No Metformin next week'); await l.e.say('yes'); assert.deepEqual(l.off(), days('2026-12-28', '2027-01-03'));
  for (const [words, a, b] of [['Metformin band karo February se', '2027-02-01', END], ['agle hafte Metformin nahi', '2026-12-28', '2027-01-03'], ['kal se Metformin band', '2026-12-23', END], ['फरवरी से मेटफॉर्मिन बंद', '2027-02-01', END], ['do hafte Metformin nahi', TODAY, '2027-01-04'], ['Kein Metformin nächste Woche', '2026-12-28', '2027-01-03'], ['Sin Metformin la semana que viene', '2026-12-28', '2027-01-03'], ['Pas de Metformin la semaine prochaine', '2026-12-28', '2027-01-03'], ['Arrête Metformin à partir de février', '2027-02-01', END], ['Sem Metformin semana que vem', '2026-12-28', '2027-01-03'], ['Niente Metformin la settimana prossima', '2026-12-28', '2027-01-03'], ['Metformin 500 mg band karo February se', '2027-02-01', END]] as [string, Day, Day][]) {
    const x = await life(ONE()), t = await x.e.say(words); assert.equal(t.state, 'asking', `${words}: ${t.line}`); assert.deepEqual(x.off(), [], words); await x.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.deepEqual(x.off(), days(a, b), words);
  }
});
test('what can be two is two buttons with their days, and what nobody understood is asked and never now', async () => {
  const l = await life(ONE()), t = await l.e.say('Stop Metformin in February'); assert.deepEqual(t.question?.options.map((o) => o.label), ['Metformin: off from Mon 1 Feb 2027 to Sun 28 Feb 2027. It rings again on Mon 1 Mar 2027.', from('Sun 31 Jan 2027', 'Mon 1 Feb 2027'), 'Leave it']); assert.deepEqual(l.off(), []); await l.e.run({ do: 'choose', turn: t.id, key: 'p1' }); assert.deepEqual(l.off(), days('2027-02-01', '2027-02-28'));
  // Two days with one between them: each is a button of its own.
  const two = await (await life(ONE(), A('drop'))).e.say('no Metformin on 28 and 30 December, sir'); assert.deepEqual(two.question?.options.map((o) => o.label.slice(0, 27)), ['Metformin: off on Mon 28 De', 'Metformin: off on Wed 30 De', 'Leave it']);
  const back = await life(ONE(), A('drop')), turned = await back.e.say('Stop Metformin from 7 January to 5 January'); assert.ok(!/Jan/.test(JSON.stringify(turned.question))); assert.deepEqual(back.off(), []);
  // Until step8c a question of its own asked "When?". Now the rule for every stop asks, the mild answer first, and no day is offered that nobody read for certain (the LEAD, 7990323329).
  for (const [words, by] of [['Stop Metformin when the strip is over please, says the doctor'], ['no Metformin while I am fasting, all right'], ['stop Metformin from next month, says the doctor'], ['no Metformin this week except Friday, sir'], ['no Metformin during the trip please', { day: '2027-01-05', until: '2027-01-07' }], ['Stop Metformin for a few days'], ['Stop Metformin until 20 November'], ['Stop Metformin in two weeks'], ['I stopped Metformin on Monday'], ['Stop Metformin', { day: '2027-02-01' }], ['Stop Metformin from Monday and Thyronorm from February']] as [string, Partial<Act>?][]) {
    const x = await life(ONE(), A('drop', by)), q = await x.e.say(words); assert.match(q.question?.text ?? '', /^Metformin(?:, 20:00)? still rings\. Only this once, or for good\?$/, words); assert.deepEqual(q.question?.options.map((o) => o.label), ['Leave out today, 20:00', 'Stop it for good', 'Leave it'], words); assert.deepEqual(x.off(), [], words);
  }
});
test('one of two hours goes only where it is named, and the other rings on', async () => {
  for (const [words, line, at, other] of [['No evening Metformin next week', 'Metformin, 20:00: off from', '20:00', '08:00'], ['Stop the 8 am Metformin from February', 'Metformin, 08:00: the last one', '08:00', '20:00']] as const) { const l = await life(TWO()); assert.ok((await l.pick(words, 'end'))!.startsWith(line), words); assert.ok(l.off(at).length >= 7, words); assert.deepEqual(l.off(other), [], words); }
  const both = await life(TWO()); await both.pick('No Metformin next week', 'end'); for (const at of ['08:00', '20:00']) assert.deepEqual(both.off(at), days('2026-12-28', '2027-01-03'));
});
test('a day that is taken out when a medicine is set is named, and is never the day that is offered', async () => {
  for (const [words, but] of [['BP tablet every day at 9 am except 25 December', 'except 25 December'], ['BP tablet every day at 9 am but not on 25 December', 'but not on 25 December'], ['BP tablet every day at 9 am except from 28 to 30 December', 'except from 28 to 30 December']]) for (const act of [undefined, A('task', { what: 'BP tablet', time: '09:00', repeat: 'daily' }), A('task', { what: 'BP tablet', time: '09:00', repeat: 'daily', day: '2026-12-25' })]) {
    const l = await life([], act), t = await l.e.say(words); assert.ok(t.question?.text.includes(`“${but}”`), `${words}: ${t.question?.text}`); assert.ok(t.question!.options.every((o) => !/25|28|30|Fri/.test(o.label)), t.question!.options.map((o) => o.label).join()); assert.equal((await rings(l.e)).filter((x) => /BP|Medicine, 09/.test(x.title)).length, 0, 'nothing rings before it is said');
  }
});
test('the strength in a name is no day', async () => {
  for (const words of ['Stop Telma 25 from February', 'Stop Telma from February', 'Telma 25 band karo February se']) { const l = await life(medicine('Telma 25', '20:00')), t = await l.e.say(words); assert.match(t.question?.text ?? '', /Telma 25: (?:the last one is on|aakhri) Sun 31 Jan 2027/, words); await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.deepEqual(l.off(), days('2027-02-01', END), words); }
});
test('stopping adds no day: a last day that stands is never put later, and days without a dose are said', async () => {
  const until = () => medicine('Metformin', '20:00', { rule: { freq: 'day', from: '2026-12-01', until: '2027-01-10', at: '20:00' } }), weekly = () => medicine('Metformin', '20:00', { rule: { freq: 'week', on: [1], from: '2026-12-07', at: '20:00' } });
  const l = await life(until()), was = l.on(), t = await l.e.say('Stop Metformin from February'); assert.match(t.question!.text, /^Metformin does not ring on those days\./); assert.deepEqual(l.on(), was);
  const two = await life(until()); assert.match((await two.pick('No Metformin from 9 January to 15 January', 'end'))!, /off from Sat 9 Jan 2027 to Sun 10 Jan 2027\. After that nothing more is due\.$/); assert.deepEqual(two.on(), days(TODAY, '2027-01-08'));
  const w = await life(weekly()); assert.equal(await w.pick('No Metformin next week', 'end'), 'Metformin: off on Mon 28 Dec. It rings again on Mon 4 Jan 2027.'); assert.match((await (await life(weekly())).e.say('No Metformin on Friday')).question!.text, /does not ring on those days/);
});
test('now stays now, what was left out is no plan, and what is no stop stops nothing', async () => {
  const now = await life(ONE()); assert.equal((await now.e.say('Stop Metformin today')).line, 'Metformin is off today.'); assert.deepEqual(now.off(), [TODAY]); assert.match((await (await life(ONE())).e.say('Stop Metformin')).question!.text, /^Shall I end the reminder for Metformin\?/);
  const past = await life(ONE(), A('log', { day: 'last-mon' })); assert.equal((await past.e.say('skipped Metformin on Monday, was travelling')).question, undefined); assert.deepEqual(past.off(), []);
  for (const words of ["Don't stop Metformin from February", 'No Metformin left, buy it on Friday', 'Do not forget Metformin tomorrow', 'Did I stop Metformin from February?', 'Metformin band mat karna February se']) { const l = await life(ONE()), t = await l.e.say(words); assert.equal(t.question, undefined, words); assert.deepEqual(l.off(), [], words); }
});
test('today is the last one, or today and tomorrow: what is said back is what goes', async () => {
  for (const by of [undefined, A('drop', { day: 'today' })]) {
    const l = await life(ONE(), by); assert.equal(await l.pick('Stop Metformin after today', 'end'), from('Tue 22 Dec', 'Wed 23 Dec')); assert.deepEqual(l.off(), days('2026-12-23', END));
    const two = await life(ONE(), by); assert.equal(await two.pick('No Metformin today and tomorrow', 'end'), span('Tue 22 Dec', 'Wed 23 Dec', 'Thu 24 Dec')); assert.deepEqual(two.off(), days(TODAY, '2026-12-23'));
    // Tonight's rings already. It goes with a yes, so its day is named.
    const late = await life(ONE(), by, '20:05'); assert.equal(await late.pick('Stop Metformin for two days', 'end'), span('Tue 22 Dec', 'Wed 23 Dec', 'Thu 24 Dec')); assert.deepEqual(late.off(), days(TODAY, '2026-12-23'));
    const next = await life(ONE(), by, '20:05'); await next.pick('Stop Metformin from tomorrow', 'end'); assert.deepEqual(next.on(), [TODAY], 'and one that is not in it rings on');
  }
});
test('after "Which one?" the days that were said are said back, and are not lost', async () => {
  const l = await life([...ONE(), ...medicine('Thyronorm', '07:00')], A('drop', { what: 'tablet' })), t = await l.e.say('Stop my tablet from February'), key = t.question!.options.find((o) => o.label === 'Metformin')!.key; await l.e.run({ do: 'choose', turn: t.id, key });
  assert.equal((await l.e.once('turn', { id: t.id })).question?.text, `${from('Sun 31 Jan 2027', 'Mon 1 Feb 2027')} Is that right?`); assert.deepEqual(l.off(), []); await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); assert.deepEqual(l.off(), days('2027-02-01', END)); assert.deepEqual(l.off('07:00'), []);
});
test('set again or started again, the days that were left out ring, once each, and a course is not made longer', async () => {
  for (const [words, a] of [['Metformin every day at 8 pm', TODAY], ['Start it again', TODAY], ['Resume Metformin', TODAY], ['Metformin phir se shuru karo', TODAY]] as const) {
    const l = await life(ONE()); await l.pick('No Metformin next week', 'end'); const t = await l.e.say(words); if (t.question) await l.e.run({ do: 'choose', turn: t.id, key: 'right' }); assert.deepEqual(l.off(), [], `${words}, ${a}`);
    assert.ok(l.on().every((d) => l.e.store.between(d, d).filter((h) => h.act === 'do' && h.state === 'planned' && isDose(l.e.store, h)).length === 1), `${words}: once each`);
  }
  const later = await life(ONE()); await later.pick('No Metformin for 3 days', 'end'); const t = await later.e.say('Metformin every day at 8 pm from Thursday'); if (t.question) await later.e.run({ do: 'choose', turn: t.id, key: 'right' }); assert.deepEqual(later.off(), days(TODAY, '2026-12-23'), 'from the day that is said, and not before');
  const feb = await life(ONE()); await feb.pick('Stop Metformin from February', 'end'); await feb.e.say('Metformin every day at 8 pm'); assert.deepEqual(feb.off(), []); assert.ok(feb.on().every((d) => feb.e.store.between(d, d).filter((h) => h.act === 'do' && h.state === 'planned' && isDose(feb.e.store, h)).length === 1));
  const course = await life(medicine('Metformin', '20:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-30', at: '20:00' } })), was = course.on(); assert.equal((await course.e.say('Start Metformin again')).question?.text, 'Metformin rings until Wed 30 Dec. Shall it go on after that?', 'asked, and never made longer by itself'); assert.deepEqual(course.on(), was);
  const plain = await life(ONE()); assert.equal((await plain.e.say('Start Metformin again')).line, 'I changed nothing. Metformin rings at 20:00 as before.');
});
test('an answer that names an hour names the first ring and an end that stands as well', async () => {
  // An end: it goes, or it is named.
  for (const words of ['Start Metformin again', 'Resume Metformin', 'Do not stop Metformin in February after all']) {
    const l = await life(ONE()); await l.e.say('Paid 300 for milk'); await l.pick('Stop Metformin from February', 'end'); const t = await l.e.say(words); assert.equal(t.question?.text, 'Metformin rings until Sun 31 Jan 2027. Shall it go on after that?', words); assert.deepEqual(l.off(), days('2027-02-01', END), words);
    await l.e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.equal((await l.e.once('turn', { id: t.id })).line, 'Metformin, every day at 20:00.', words); assert.deepEqual(l.off(), [], words);
  }
  const no = await life(ONE(), A('drop')); await no.pick('Stop Metformin from February', 'end'); assert.equal((await no.e.say('Do not stop Metformin')).line, 'I changed nothing. Metformin rings at 20:00 as before. The last one is on Sun 31 Jan 2027.');
  // Days that are left out: another hour does not end them, and it is said.
  const said = async (words: string, key?: RegExp, at?: string) => { const l = await life(ONE(), undefined, at); await l.e.say('Paid 300 for milk'); await l.pick('No Metformin for 5 days', 'end'); let t: { id: string; line?: string; question?: { options: { key: string }[] } } = await l.e.say(words); if (key) { await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => key.test(o.key))!.key }); t = await l.e.once('turn', { id: t.id }); } return t.line; };
  assert.equal(await said('Metformin every day at 9 pm', /^i/), 'Metformin, every day at 21:00. It rings again on Sun 27 Dec.'); assert.equal(await said('Move Metformin to 9 pm'), 'Metformin is now 21:00. It rings again on Sun 27 Dec.');
  // Tonight's hour is over, so tonight's stays left out.
  for (const words of ['Start Metformin again', 'Metformin every day at 8 pm']) assert.match((await said(words, undefined, '20:05'))!, /It rings again on Wed 23 Dec\.$/, words);
  assert.equal(await said('Metformin every day at 8 pm'), 'Metformin, every day at 20:00.', 'and nothing more where the next one rings');
  const two = await life(TWO()); await two.pick('No evening Metformin next week', 'end'); assert.equal((await two.e.say('Start Metformin again')).line, 'Metformin, every day, 08:00; every day, 20:00.');
});
test('nobody said which tablet, and a reader wrote one of two: it is asked, also when the other is taken already', async () => {
  // With one of them taken, "Stop the tablet" ended the other one for good, and nobody was asked.
  for (const [a, b] of [['Metformin', 'Thyronorm'], ['BP tablet', 'Thyroid tablet']]) for (const taken of [false, true]) for (const words of ['Skip the tablet today', 'Stop the tablet', 'Stop my tablet']) for (const by of [a, b, 'tablet']) {
    const l = await life([...medicine(a, '20:00'), ...medicine(b, '07:00')], A('drop', { what: by, ...(/today/.test(words) ? { day: 'today' } : {}) }), '20:05'), name = `${words}, read as ${by}${taken ? `, ${a} taken` : ''}`;
    if (taken) l.e.change(() => l.e.store.commit(l.e.ctx().w.me, l.e.store.between(TODAY, TODAY).filter((h) => h.act === 'do' && h.when.start?.endsWith('20:00')).map((h) => ({ ...h, state: 'done' as const }))));
    const was = [l.on('07:00'), l.on()], t = await l.e.say(words); assert.equal(t.question?.text, 'Which one?', `${name}: ${t.line}`); assert.deepEqual([l.on('07:00'), l.on()], was, name);
    const tap = t.question!.options.find((o) => o.label === b)!; await l.e.run({ do: 'choose', turn: t.id, key: tap.key }); const then = await l.e.once('turn', { id: t.id }); assert.notEqual(then.question?.text, 'Which one?', `${name}: and not a second time`); assert.deepEqual(l.on(), was[1], `${name}: the other one rings on`);
  }
});
