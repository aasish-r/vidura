// A tablet that somebody waits for, silent because a no stands beside it (#164). Each sentence was "Kept. Nothing rings for this." on Wednesday 23 December at 15:26, read by the phone alone and by a stand-in for the model.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

type Some = Partial<Act> & Pick<Act, 'what'>;
async function life(acts?: Some[], on: [string, string][] = []) {
  const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' && acts ? { ok: true, out: { acts: acts.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  for (const [name, at] of on) e.change(() => e.store.commit('meera', medicine(name, at)));
  await e.run({ do: 'connect', source: 'model', on: !!acts }); return e;
}
type E = Awaited<ReturnType<typeof life>>;
const ask = async (e: E, said: string) => { const { id } = await e.say(said); await e.idle(); const t = await e.once('turn', { id }); return { id, line: t.line ?? '', text: t.question?.text ?? '', labels: t.question?.options.map((o) => o.label) ?? [], first: t.question?.options[0]?.key }; };
const pill = (what: string, time = '21:00', m: Partial<Act> = {}): Some => ({ do: 'task', what, time, repeat: 'daily', ...m });
/** What is said, which one is wanted, what a reader makes of it, and the first button. */
const WANTED: [string, string, Some[], RegExp][] = [
  ['stop telma start ecosprin 9pm', 'ecosprin', [pill('ecosprin')], /^21:00, every day$/],
  ['Ecosprin 9 pm. Stopping Telma.', 'Ecosprin', [pill('Ecosprin')], /^21:00, every day$/],
  ['Stop Telma. Take Ecosprin at 9 pm.', 'Ecosprin', [pill('Ecosprin')], /^21:00, every day$/],
  ['Telma at 9 am without Metformin', 'Telma', [pill('Telma', '09:00')], /^09:00, every day$/],
  ['Telma 9 am until 5 Jan then stop', 'Telma', [pill('Telma', '09:00', { until: '2027-01-05' as Act['until'] })], /^09:00, every day until Tue 5 Jan$/],
  ['Take Ecosprin at 9 pm for 5 days then stop', 'Ecosprin', [pill('Ecosprin')], /^21:00, every day until Sun 27$/],
  ['Metformin not tonight, tomorrow at 8 pm', 'Metformin', [{ what: 'Metformin', time: '20:00', day: '2026-12-24' as Act['day'] }], /^Thu 24 at 20:00$/],
  ['Ecosprin at 9 pm, not tonight', 'Ecosprin', [pill('Ecosprin')], /^21:00, every day, from Thu 24$/],
  ['Metformin ki jagah doctor ne Telma di hai raat 9 baje', 'Telma', [pill('Telma')], /^21:00, every day$/],
  ['Take Telma at 9 pm without food', 'Telma', [pill('Telma')], /^21:00, every day$/],
];
test('a tablet that is wanted is asked about by its name, whatever is stopped beside it, and nothing rings before the answer', async () => {
  for (const [said, name, acts, first] of WANTED) for (const by of [undefined, acts]) {
    const e = await life(by), t = await ask(e, said), who = `${said} (${by ? 'read' : 'the phone alone'})`;
    assert.ok(t.text.toLowerCase().includes(name.toLowerCase()), `${who}: ${t.line} ${t.text}`); assert.match(t.labels[0], first, who); assert.equal(e.store.things('rhythm').length, 0, who);
    await e.run({ do: 'choose', turn: t.id, key: t.first! }); await e.idle(); const at = await rings(e); assert.ok(at.length > 0, `${who}: rings after the yes`);
    // The one that was stopped is none of them.
    assert.ok([...e.store.recs.values()].every((x) => !('role' in x) || x.role !== 'rhythm' || x.name.toLowerCase() === name.toLowerCase()), who);
  }
});
test('one that nobody knows is asked about too, and "not tonight" is not tonight', async () => {
  for (const [said, name, acts] of [['Take Zorvex at 9 pm but skip it tonight', 'Zorvex', [pill('Zorvex', '21:00', { day: '2026-12-24' as Act['day'] })]], ['Stop Zorvex. Take Xyzol at 9 pm.', 'Xyzol', [pill('Xyzol')]], ['Take Xyzol at 9 pm without Zorvex', 'Xyzol', [pill('Xyzol')]]] as [string, string, Some[]][]) {
    const t = await ask(await life(acts), said); assert.ok(t.text.includes(name), `${said}: ${t.line} ${t.text}`); assert.match(t.labels[0], name === 'Zorvex' ? /from Thu 24/ : /^21:00, every day$/, said);
  }
});
test('how it is taken is named with the question', async () => {
  assert.match((await ask(await life(), 'Take Telma at 9 pm without food')).text, /“without food”/);
});
test('what is refused stays silent: beside another no, for somebody else, and in every form of a no', async () => {
  for (const said of ['Do not take Ecosprin at 9 pm', 'Do not take Ecosprin at 9 pm without Telma', 'Stop Telma and never take Ecosprin at 9 pm', 'Never take Ecosprin at 9 pm, stop Telma', 'Telma ki jagah Ecosprin mat lena raat 9 baje', "Don't start Ecosprin at 9 pm", 'Skip Ecosprin at 9 pm tonight', 'No Telma or Ecosprin at 9 pm', 'The doctor said stop Telma, stop Ecosprin at 9 pm', 'Give Amma Ecosprin at 9 pm without Telma']) for (const by of [undefined, [pill('Ecosprin')]]) {
    const e = await life(by), t = await ask(e, said); assert.deepEqual(t.labels, [], `${said}: ${t.text}`); assert.equal((await rings(e)).length, 0, said);
  }
});
test('one that rings already is not offered a second time, and one that rings beside it is named', async () => {
  const twice = await ask(await life([pill('Telma', '09:00')], [['Telma', '09:00']]), 'Telma at 9 am without Metformin'); assert.equal(twice.text, ''); assert.match(twice.line, /Telma rings at 09:00 as before/);
  const beside = await ask(await life(undefined, [['Metformin', '08:00']]), 'Telma at 9 am without Metformin'); assert.match(beside.text, /Metformin rings at 08:00 as before.*“Telma”/);
});
test('"Metformin tonight" and not a word more is taken tonight, so its hour is asked; what is bought is not', async () => {
  for (const said of ['Metformin tonight', 'Metformin aaj raat', 'Telma this evening']) { const name = said.split(' ')[0], t = await ask(await life([{ what: name, day: '2026-12-23' as Act['day'] }]), said); assert.ok(t.text.includes(name), said); assert.match(t.labels[0], /\d\d:00/, said); }
  const bought = await ask(await life([{ what: 'Buy Metformin', day: '2026-12-23' as Act['day'] }]), 'Buy Metformin tonight'); assert.ok(!/time/.test(bought.text));
});
test('what an independent reader found: a ring that is refused, a day, a reason and an end that is none are offered to nobody', async () => {
  for (const said of ['Telma at 9 am without reminder', 'Telma at 9 am without Alarm', 'Telma at 9 am without notification', 'Telma at 9 am without weekends', 'Telma at 9 am without fever', 'Telma at 9 pm for 0 days then stop', 'Telma at 9 pm till yesterday then stop', 'Telma at 9 pm till 20 dec then stop', 'Telma not tonight, tomorrow at 12', 'Telma not today, tomorrow at 12 am']) assert.deepEqual((await ask(await life(), said)).labels, [], said);
  assert.match((await ask(await life(), 'Telma at 7 pm without Diwali')).text, /“without Diwali”/);
  // A day without a part of it stays what it was: it stands in the day.
  assert.match((await ask(await life([{ what: 'Metformin', day: '2026-12-24' as Act['day'] }]), 'Metformin tomorrow')).line, /tomorrow/);
  for (const [said, first] of [['Telma at 9 pm without fail', /^21:00, every day$/], ['Telma at 9 pm for one week then stop', /until Tue 29/]] as [string, RegExp][]) assert.match((await ask(await life(), said)).labels[0] ?? '', first, said);
});
