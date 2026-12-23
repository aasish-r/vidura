// "Every Monday except 28 December" leaves out that day and says so, and a dentist that moves to next week has days to tap (C4's 1 and 5).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

/** Thursday 17 December 2026, ten in the morning in India. `acts`: what a model would have read, by hand. Without them the device reads alone. */
async function person() {
  let acts: object[] = []; const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  const e = createEngine({ clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never });
  const say = async (words: string, act?: object) => { await e.run({ do: 'connect', source: 'model', on: !!act }); acts = act ? [{ ...blank, ...act }] : []; return e.say(words); }, days = () => e.ctx().s.between('2026-12-17', '2027-01-20').filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.day.slice(5));
  return { e, say, days };
}
const BINS = { do: 'task', what: 'put the bins out', day: 'mon', repeat: 'weekly' }, MONDAYS = ['12-21', '12-28', '01-04', '01-11', '01-18'], YOGA = { do: 'event', what: 'yoga', day: 'mon', time: '19:00', repeat: 'weekly' };
test('a day that is left out is left out and said, also when the reader took it for the first one, and an hour that is tapped keeps it', async () => {
  for (const act of [BINS, { ...BINS, day: '2026-12-28' }, undefined]) {
    const { e, say, days } = await person(), t = await say('Remind me to put the bins out every Monday except 28 December', act); assert.match(t.question!.text, /^Except Mon 28\. This does not ring yet/); assert.deepEqual(days(), MONDAYS.filter((d) => d !== '12-28')); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.deepEqual(days(), MONDAYS.filter((d) => d !== '12-28'), 'with its hour'); assert.match((await e.once('turn', { id: t.id })).line!, /[Ee]xcept Mon 28/);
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
  const { say } = await person(); await say('Remind me to call the bank tomorrow'); const t = await say('Remind me to put the bins out every Monday except in the holidays', BINS); assert.match(t.question!.text, /I did not understand “except[^”]*holidays”\. This does not ring yet/);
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
