// "Every Monday except 28 December" leaves out that day and says so, and a dentist that moves to next week has days to tap (C4's 1 and 5).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Day } from '@vidura/core';
import { createEngine } from '../src/host.ts';

/** Thursday 17 December 2026, ten in the morning in India. `acts`: what a model would have read, by hand. Without them the device reads alone. */
async function person() {
  let acts: object[] = []; const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never });
  const say = async (words: string, act?: object) => { await e.run({ do: 'connect', source: 'model', on: !!act }); acts = act ? [{ ...blank, ...act }] : []; return e.say(words); }, days = (until: Day = '2027-01-20') => e.ctx().s.between('2026-12-17', until).filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.day.slice(5));
  return { e, say, days };
}
const BINS = { do: 'task', what: 'put the bins out', day: 'mon', repeat: 'weekly' }, MONDAYS = ['12-21', '12-28', '01-04', '01-11', '01-18'], YOGA = { do: 'event', what: 'yoga', day: 'mon', time: '19:00', repeat: 'weekly' };
test('a day that is left out is left out and said, also when the reader took it for the first one, and an hour that is tapped keeps it', async () => {
  for (const act of [BINS, { ...BINS, day: '2026-12-28' }, undefined]) {
    const { e, say, days } = await person(), t = await say('Remind me to put the bins out every Monday except 28 December', act); assert.match(t.question!.text, /^Except Mon 28\. This page cannot ring/); assert.deepEqual(days(), MONDAYS.filter((d) => d !== '12-28')); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.deepEqual(days(), MONDAYS.filter((d) => d !== '12-28'), 'with its hour'); assert.match((await e.once('turn', { id: t.id })).line!, /[Ee]xcept Mon 28/);
    const rings = await new Promise<string[]>((yes) => { const stop = e.agenda((a) => { yes(a.entries.filter((x) => /bins/i.test(x.title)).map((x) => new Date(x.at + 19_800_000).toISOString().slice(5, 10))); queueMicrotask(() => stop()); }); }); assert.ok(rings.includes('12-21') && rings.includes('01-04') && !rings.includes('12-28'), rings.join()); e.stop();
  }
});
test('several days, a week, a month, and this one: each is left out, and the answer names it', async () => {
  for (const [words, act, gone, line] of [
    ['Yoga every Monday at 7 pm but not on 4 January', YOGA, ['01-04'], /except Mon 4 Jan/], ['Yoga every Monday at 7 pm except in January', YOGA, ['01-04', '01-11', '01-18'], /except Mon 4 Jan to Mon 25 Jan/], ['Yoga every Monday but not this Monday', YOGA, ['12-21'], /except Mon 21/], ['Yoga every Monday at 7 pm, not next week', YOGA, ['12-21'], /except Mon 21/], ['Yoga every Monday at 7 pm except on 28 December and 4 January', YOGA, ['12-28', '01-04'], /except Mon 28 and Mon 4 Jan/],
  ] as const) { const { e, say, days } = await person(), t = await say(words, act); assert.deepEqual(days(), MONDAYS.filter((d) => !(gone as readonly string[]).includes(d)), words); assert.match(t.line!, line, words); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(days(), [], 'one Undo for all of it'); e.stop(); }
  const { say, days } = await person(); await say('Yoga every day at 7 pm except on 24 and 25 December', { ...YOGA, day: '', repeat: 'daily' }); assert.ok(!days().includes('12-24') && !days().includes('12-25') && days().includes('12-23') && days().includes('12-26'));
  const second = await person(); await second.say('Remind me to call the bank tomorrow'); const t = await second.say('Yoga every Monday at 7 pm but not on 4 January', YOGA); assert.match(t.line!, /Except Mon 4 Jan\./, 'also when it is not the first sentence');
});
test('an exception that is not understood is said back, also where the hour is asked', async () => {
  const { say } = await person(); await say('Remind me to call the bank tomorrow'); const t = await say('Remind me to put the bins out every Monday except in the holidays', BINS); assert.match(t.question!.text, /I did not understand “except[^”]*holidays”\. This page cannot ring/);
});
test('another hour on one day is no day off: nothing is left out, and it is said that it was not understood', async () => {
  const { say, days } = await person(); await say('Remind me to call the bank tomorrow'); const t = await say('Yoga every Monday at 7 pm but on 4 January at 8 pm', YOGA); assert.deepEqual(days().filter((d) => MONDAYS.includes(d)), MONDAYS); assert.doesNotMatch(t.line!, /[Ee]xcept/); assert.match(`${t.line} ${t.question?.text}`, /did not understand/);
});
test('every day but Sunday is a rule as before, and "every Monday" alone leaves nothing out', async () => {
  const { e, say } = await person(); await say('Water the plants every day except Sunday'); assert.deepEqual(e.store.things('rhythm')[0].rule!.on, [1, 2, 3, 4, 5, 6]); assert.equal([...e.store.recs.values()].filter((r) => 'act' in r && r.state === 'skipped').length, 0); const b = await person(); await b.say('Yoga every Monday at 7 pm', YOGA); assert.deepEqual(b.days(), MONDAYS);
});
test('to next week, or into January: its days can be tapped, its own weekday first, and the hour stays', async () => {
  for (const [words, day, labels, at] of [['Move the dentist to next week', 'next-week', ['Sat 26', 'Mon 21', 'Tue 22', 'Wed 23', 'Thu 24', 'Leave it'], '2026-12-26T16:00'], ['Move the dentist to next week', '', ['Sat 26', 'Mon 21', 'Tue 22', 'Wed 23', 'Thu 24', 'Leave it'], '2026-12-26T16:00'], ['Move the dentist to January', '2027-01', ['Sat 2 Jan', 'Sat 9 Jan', 'Sat 16 Jan', 'Sat 23 Jan', 'Sat 30 Jan', 'Leave it'], '2027-01-02T16:00']] as const) {
    const { e, say } = await person(); await say('Dentist on Saturday at 4', { do: 'event', what: 'dentist', day: 'sat', time: '16:00' }); const t = await say(words, { do: 'move', what: 'dentist', day }); assert.deepEqual(t.question!.options.map((o) => o.label), labels); await e.run({ do: 'choose', turn: t.id, key: 'd1' });
    assert.deepEqual(e.ctx().s.between('2026-12-17', '2027-02-10').filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.start), [at]); e.stop();
  }
});
test('an exception only leaves days out: the start and the day of the month stay as they were said (the hourly session, 7988767608)', async () => {
  const RENT = { do: 'task', what: 'pay the rent', time: '09:00', repeat: 'monthly' };
  for (const [words, act, until, stand] of [
    ['Pay the rent on the 1st of every month at 9 am except 1 January', { ...RENT, day: '2027-01-01' }, '2027-04-30', ['02-01', '03-01', '04-01']], ['Pay the rent on 5 of every month at 9 am except 5 January', { ...RENT, day: '2027-01-05' }, '2027-03-31', ['02-05', '03-05']],
    ['Insurance every year on 4 January except 4 January 2027', { do: 'task', what: 'insurance', day: '2027-01-04', repeat: 'yearly' }, '2028-12-31', ['01-04']], ['Yoga every Monday at 7 pm starting 4 January except 4 January', { ...YOGA, day: '2027-01-04' }, '2027-01-25', ['01-11', '01-18', '01-25']], ['Yoga every Monday at 7 pm except 28 December', { ...YOGA, day: '2026-12-28' }, '2027-01-12', ['12-21', '01-04', '01-11']],
  ] as const) { const { e, say, days } = await person(); await say(words, act); assert.deepEqual(days(until as Day), stand, words); e.stop(); }
  // The reader has only the day that is left out, and nobody said another one: it is asked, and nothing is filed.
  const { say, days } = await person(), t = await say('Pay the rent every month at 9 am except 28 December', { ...RENT, day: '2026-12-28' }); assert.match(t.question!.text, /Which day/); assert.deepEqual(days('2027-06-30'), []);
});
test('two dates that are joined are all the days between them, or the words are said back', async () => {
  const DAILY = { ...YOGA, day: '', repeat: 'daily' }, all = Array.from({ length: 23 }, (_, i) => new Date(Date.UTC(2026, 11, 17 + i)).toISOString().slice(5, 10)), xmas = ['12-24', '12-25', '12-26'], turn = ['12-28', '12-29', '12-30', '12-31', '01-01', '01-02', '01-03', '01-04'];
  for (const [words, gone] of [
    ['Yoga every day at 7 pm except 28 December - 4 January', turn], ['Yoga every day at 7 pm except 28 December – 4 January', turn], ['Yoga every day at 7 pm except 28 December to 4 January', turn], ['28 December se 4 January tak chhodkar har roz yoga', turn], ['Yoga every day at 7 pm except from 24 to 26 December', xmas], ['Yoga every day at 7 pm except 24-26 December', xmas],
    ['Yoga todos los días excepto del 24 al 26 de diciembre', xmas], ['Jeden Tag Yoga außer vom 24. bis 26. Dezember', xmas], ['Yoga every day at 7 pm except 24 and 26 December', ['12-24', '12-26']],
  ] as const) { const { e, say, days } = await person(), t = await say(words, DAILY); assert.deepEqual(days('2027-01-08'), all.filter((d) => !(gone as readonly string[]).includes(d)), words); assert.doesNotMatch(`${t.line}`, /did not understand/, words); e.stop(); }
  for (const back of ['except 4 January - 28 December', 'except 4 January to 28 December']) { const { e, say, days } = await person(), t = await say(`Yoga every day at 7 pm ${back}`, DAILY); assert.deepEqual(days('2027-01-08'), all); assert.ok(t.line!.includes(`did not understand “${back}”`), t.line); e.stop(); }
});
test('the year that is said counts, and no stretch is said across a day that stands', async () => {
  const far = await person(); await far.say('Yoga every Tuesday at 7 pm except 28 December 2027', { ...YOGA, day: 'tue' }); const s = far.e.ctx().s, on = (d: Day) => s.between(d, d).some((h) => h.act === 'do' && h.state === 'planned'); assert.deepEqual([on('2026-12-29'), on('2027-12-21'), on('2027-12-28'), on('2028-01-04')], [true, true, false, true]);
  const { say } = await person(), t = await say('Yoga every Monday at 7 pm except 28 December, 4 January, 18 January and 25 January', YOGA); assert.match(t.line!, /except Mon 28, Mon 4 Jan, Mon 18 Jan and Mon 25 Jan/);
});
test('a day that is left out and was none of its days is said back, and the ones that were are still left out (the keeper, 7989422179)', async () => {
  for (const [words, stand, back] of [['Yoga every Monday at 7 pm except 28 December 2027', MONDAYS, 'except 28 December 2027'], ['Yoga every Monday at 7 pm but not on 29 December', MONDAYS, 'but not on 29 December'], ['Yoga every Monday at 7 pm except 28 December and 5 January', MONDAYS.filter((d) => d !== '12-28'), 'except 28 December and 5 January']] as const) { const { e, say, days } = await person(), t = await say(words, YOGA); assert.deepEqual(days(), stand, words); assert.ok(t.line!.includes(`did not understand “${back}”`), t.line); e.stop(); }
});
const skipped = (e: Awaited<ReturnType<typeof person>>['e']) => [...e.store.recs.values()].flatMap((r) => ('act' in r && r.state === 'skipped' ? [`${e.store.find(r.thing)?.name} ${r.slot}`] : []));
test('an exception belongs to the thing it was said of, and where nobody can tell it is said back (the keeper, 7989909656)', async () => {
  const PLANTS = { do: 'task', what: 'water the plants', time: '08:00', repeat: 'daily' }, blank = { gloss: '', who: '', amount: '', day: '', until: '' };
  const WALK = { do: 'event', what: 'morning walk', day: '', time: '06:00', repeat: 'daily' }, LATE = { ...WALK, what: 'evening walk', time: '18:00' }, DAWN = { ...YOGA, day: '', time: '07:00', repeat: 'daily' }, GYM = { ...DAWN, what: 'gym', time: '18:00' };
  for (const [words, left, two] of [
    ['Water the plants every day at 8. Yoga every Monday at 7 except 28 December.', ['Yoga 2026-12-28']], ['Water the plants every day at 8 am and yoga every Monday at 7 pm except 28 December', ['Yoga 2026-12-28']], ['Yoga every Monday at 7 pm except 28 December and water the plants every day at 8 am', ['Yoga 2026-12-28']], ['Yoga every Monday at 7. Water the plants every day at 8 except 28 December.', ['Water the plants 2026-12-28']],
    ['Exercise every Monday and flowers every day except 28 December', []],
    ['Morning walk every day at 6 am and evening walk every day at 6 pm except 28 December', ['Evening walk 2026-12-28'], [WALK, LATE]], ['Morning walk every day at 6 am except 28 December and evening walk every day at 6 pm', ['Morning walk 2026-12-28'], [WALK, LATE]],
    ['Yoga every day at 7 am and gym every day at 6 pm, both except 28 December', ['Yoga 2026-12-28', 'Gym 2026-12-28'], [DAWN, GYM]], ['Yoga roz 7 baje aur gym roz 6 baje, dono 28 December ko chhodkar', ['Yoga 2026-12-28', 'Gym 2026-12-28'], [DAWN, GYM]],
  ] as const) {
    let acts: object[] = (two ?? [PLANTS, YOGA]).map((x) => ({ ...blank, ...x })); const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
    const t = await e.say(words); acts = []; assert.deepEqual(skipped(e).sort(), [...left].sort(), `${words} -> ${t.line}`); if (!left.length) assert.match(t.line!, /did not understand “except 28 December”/); e.stop();
  }
});
test('only a day on which it comes is left out, and one entry for it', async () => {
  const RENT = { do: 'task', what: 'pay the rent', time: '09:00', repeat: 'monthly', day: '2027-01-01' };
  for (const [words, act, left] of [
    ['Pay the rent on the 1st of every month at 9 am except in January', RENT, ['Pay the rent 2027-01-01']], ['Pay the rent on the 1st of every month at 9 am except 28 December', RENT, []], ['Yoga every Monday at 7 pm from 11 January except 28 December', { ...YOGA, day: '2027-01-11' }, []], ['Yoga every two weeks on Monday at 7 pm except 28 December', YOGA, []], ['Yoga every two weeks on Monday at 7 pm except 4 January', YOGA, ['Yoga 2027-01-04']],
    ['Yoga har Monday, 28 December se 4 January tak nahi', YOGA, ['Yoga 2026-12-28', 'Yoga 2027-01-04']], ['Yoga every day at 7 pm except Friday 1 January', { ...YOGA, day: '', repeat: 'daily' }, ['Yoga 2027-01-01']], ['Yoga todos los días a las 7 excepto el viernes 1 de enero', { ...YOGA, day: '', repeat: 'daily' }, ['Yoga 2027-01-01']], ['Jeden Tag Yoga außer Freitag, 1. Januar', { ...YOGA, day: '', repeat: 'daily' }, ['Yoga 2027-01-01']], ['Yoga every day at 7 pm except Fridays and 28 December', { ...YOGA, day: '', repeat: 'daily' }, ['Yoga 2026-12-28']],
  ] as const) { const { e, say } = await person(), t = await say(words, act); assert.deepEqual(skipped(e), left, `${words} -> ${t.line}`); if (!left.length) assert.match(t.line!, /did not understand “except 28 December”/, words); else assert.doesNotMatch(t.line!, /did not understand/, words); e.stop(); }
});
test('beside another thing, too, a day that was none of its days is said back, and only those words', async () => {
  const both = [{ ...YOGA }, { do: 'event', what: 'gym', time: '07:00', repeat: 'daily' }].map((x) => ({ gloss: '', who: '', amount: '', day: '', until: '', ...x })), e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts: both, unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say('Yoga every Monday at 7 pm except 29 December, gym every day at 7 am'); assert.deepEqual(skipped(e), []); assert.match(t.line!, /did not understand “except 29 December”/); e.stop();
});
