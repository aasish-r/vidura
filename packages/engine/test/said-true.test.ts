// An answer is made from what stands in the records after it was filed, never from what the sentence seemed to say (#75, numbers 22, 24, 25, 26 and 28).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
/** Monday 28 December 2026, ten in the morning. The reading of a sentence is given by hand, in place of a model. */
async function life() {
  let acts: object[] = []; const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-28T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (x: string) => { const t = await e.say(x); await e.idle(); return e.once('turn', { id: t.id }); };
  const as = async (x: string, ...a: readonly object[]) => { acts = a.map((y) => ({ ...blank, ...y })); return say(x); };
  const day = (d: string) => e.store.between(d as never, d as never).filter((h) => h.act === 'do' && h.state !== 'skipped').map((h) => `${e.store.find(h.thing)?.name ?? h.text} ${h.when.start?.slice(11) ?? ''}`.trim());
  return { e, say, as, day };
}
const alone = async (x: string) => { const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-28T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); return { e, t: await e.say(x) }; };
const spent = (e: Awaited<ReturnType<typeof life>>['e']) => e.store.between('2026-12-01', '2027-01-31').flatMap((h) => (h.act === 'do' && h.state === 'done' ? h.effects.filter((f) => f.kind === 'moves' && f.n! > 0).map((f) => [h.when.day, f.n]) : []));
const DENTIST = ['Dentist on Thursday at 10', { do: 'event', what: 'dentist', day: 'thu', time: '10:00' }] as const, BANK = ['Remind me to call the bank on Thursday at 10', { do: 'task', what: 'call the bank', day: 'thu', time: '10:00' }] as const;

test('what has an hour is not moved to a week without a day: the day is asked, and "Tuesday" is the Tuesday of that week', async () => {
  const { as, say, day } = await life(); await as(...DENTIST); const t = await as('Move the dentist to next week', { do: 'move', what: 'the dentist', day: 'next-week' });
  assert.deepEqual([t.state, t.line, t.question?.text], ['asking', undefined, 'Which day, for the dentist?']); assert.deepEqual(day('2026-12-31'), ['Dentist 10:00'], 'nothing moved yet');
  assert.equal((await say('Tuesday')).state, 'done'); assert.deepEqual([day('2026-12-29'), day('2026-12-31'), day('2027-01-05')], [[], [], ['Dentist 10:00']]);
});
test('a thing to do can wait for a week, and beside something that cannot be done the rest is kept', async () => {
  const a = await life(); await a.as(...BANK); assert.equal((await a.as('Move the bank to next week', { do: 'move', what: 'call the bank', day: 'next-week' })).line, 'Call the bank is now next week.'); assert.deepEqual(a.day('2026-12-31'), []);
  const b = await life(); await b.as(...DENTIST); const t = await b.as('Move the dentist to next week and buy milk', { do: 'move', what: 'the dentist', day: 'next-week' }, { do: 'task', what: 'buy milk' }); assert.deepEqual([t.state, t.line, t.became.map((x) => x.name)], ['asking', 'The rest is kept.', ['Buy milk']]);
});
test('"No, it was Arjun": the other one owes nothing any more, and an undo turns it back', async () => {
  const { e, as, say } = await life(), have = async () => (await e.once('haveOwe', {})).have.map((x) => `${x.name} ${x.right}`); await as('Asha owes me 500', { do: 'lend', who: 'Asha', amount: '500' }); await as('No, it was Arjun', { do: 'correct', who: 'Arjun' });
  assert.deepEqual(await have(), ['Arjun owes you ₹500']); assert.ok(e.store.between('2026-12-28', '2026-12-28').some((h) => h.text === 'Arjun owes you'), 'nobody said that it was lent (decision 148), and the name goes with the debt'); await say('undo'); assert.deepEqual(await have(), ['Asha owes you ₹500']);
});
test('a reminder for a day that is over is asked about, because it could never ring', async () => {
  const { e, as, say, day } = await life(), t = await as('Remind me to call the bank on 20 December at 10', { do: 'task', what: 'call the bank', day: '2026-12-20', time: '10:00' }); assert.deepEqual([t.state, t.question?.text], ['asking', 'Sun 20 is past. Which day, for calling the bank?']); assert.deepEqual(t.question?.options.map((o) => o.label), ['20 Dec 2027 at 10:00'], 'no button for a day that is over'); assert.equal([...e.store.things('task')].length, 0);
  await say('tomorrow'); assert.deepEqual(day('2026-12-29'), ['Call the bank 10:00']);
});
test('"Actually every Friday" makes it every Friday, a task, an event and something that repeats already, and an undo turns it back', async () => {
  for (const [first, verb] of [[BANK, 'correct'], [DENTIST, 'correct'], [DENTIST, 'move']] as [readonly [string, object], string][]) {
    const { as, say, day } = await life(), name = first === BANK ? 'Call the bank 10:00' : 'Dentist 10:00'; await as(...first); const t = await as('Actually every Friday', { do: verb, what: verb === 'move' ? 'dentist' : '', day: 'fri', repeat: 'weekly' }); assert.match(t.line!, /every Friday/);
    assert.deepEqual([day('2026-12-31'), day('2027-01-01'), day('2027-01-08')], [[], [name], [name]]); await say('undo'); assert.deepEqual([day('2026-12-31'), day('2027-01-08')], [[name], []]);
  }
  const { as, day } = await life(); await as('Gym every Monday at 7', { do: 'event', what: 'gym', repeat: 'weekly', day: 'mon', time: '07:00' }); const t = await as('No, every Friday', { do: 'correct', day: 'fri', repeat: 'weekly' }); assert.equal(t.line, 'That was wrong. It is every Friday, and I have changed it.'); assert.deepEqual([day('2027-01-01'), day('2027-01-04')], [['Gym 07:00'], []]);
});
test('"by Friday" is a last day: it stands so in the records and in the answer', async () => {
  const { e, as, day } = await life(); await as(...BANK); const t = await as('Finish the form by Friday', { do: 'task', what: 'finish the form', until: 'fri' }), form = [...e.store.things('task')].find((x) => x.name === 'Finish the form');
  assert.equal(t.line, 'Finish the form, by Fri 1 Jan.'); assert.equal(form?.due?.day, '2027-01-01'); assert.deepEqual(day('2027-01-01'), []);
});
test('paid on a day still to come: paid, or still to pay, and until the tap nothing is counted', async () => {
  for (const [key, sums, planned] of [['paid', [['2026-12-28', 60000]], []], ['to-pay', [], ['Dinner']]] as const) { const { e, t } = await alone('Paid 600 for dinner tomorrow'); assert.equal(t.question?.text, '₹600, dinner: is it paid already?'); assert.deepEqual(spent(e), []); await e.run({ do: 'choose', turn: t.id, key }); assert.deepEqual(spent(e), sums); assert.deepEqual(e.store.between('2026-12-29', '2026-12-29').map((h) => e.store.find(h.thing)?.name), planned); }
});
test('"1.200" is a thousand or one and a bit, and both are offered; "120.50" is neither', async () => {
  const { e, t } = await alone('Paid 1.200 for shoes'); assert.deepEqual([t.state, t.question?.options.map((o) => o.label)], ['asking', ['₹1,200', '₹1.20']]); assert.deepEqual(spent(e), []); assert.deepEqual(spent((await alone('Paid 120.50 for shoes')).e), [['2026-12-28', 12050]]);
});
test('a reminder not to do something says so in its name', async () => {
  for (const x of ['Remind me to not call Asha at 5 pm', 'Remind me not to call Asha at 5 pm']) assert.deepEqual([...(await alone(x)).e.store.things('task')].map((y) => y.name), ['Do not call Asha'], x);
});
