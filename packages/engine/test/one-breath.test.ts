// Days and hours in one sentence, what was left after #149 (#155). Every row twice: read by the phone alone, and with a model. Thursday 17 December 2026 at 14:00. English; no native speaker has read other languages here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';

type Some = Partial<Act>;
async function life(acts?: Some[]) {
  let next: Some[] = [{ do: 'note', what: 'a first line' }]; const act = (x: Some) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-17T14:00:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (acts && job === 'understand' ? { ok: true, out: { acts: next.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: !!acts }); if (acts) { await e.say('Note: a first line'); next = acts; }
  const at = () => [...e.store.haps()].flatMap((h) => (h.act === 'do' && h.state === 'planned' ? [`${e.store.find(h.thing)?.name} ${(h.when.start ?? h.when.day ?? '').slice(5)}`] : [])).sort(), rules = () => e.store.things('rhythm').map((x) => `${x.name} ${x.rule?.freq} ${x.rule?.monthDay} ${x.rule?.at ?? '-'}`).sort();
  return { e, at, rules, async say(said: string) { const t = await e.say(said); return e.once('turn', { id: t.id }); }, async tap(id: string, key: string, when?: { day?: string; at: string }) { assert.ok((await e.run({ do: 'choose', turn: id, key, ...(when ? { when } : {}) } as never)).ok); return e.once('turn', { id }); } };
}
const labels = (t: { question?: { options: { label: string }[] } }) => t.question?.options.map((o) => o.label) ?? [];

test('a second thing with an hour and no day, behind one of tomorrow, is asked for its day and never put on today', async () => {
  const BANK = 'Remind me to call the bank tomorrow at 11 am and pick up Kiran at 4 pm';
  for (const acts of [undefined, [{ what: 'Call the bank', day: 'tomorrow', time: '11:00' }, { what: 'Pick up Kiran', time: '16:00' }], [{ what: 'Call the bank', day: 'tomorrow', time: '11:00' }, { what: 'Pick up Kiran', day: 'today', time: '16:00' }]]) {
    const l = await life(acts), t = await l.say(BANK); assert.deepEqual([t.state, l.at(), labels(t)], ['asking', ['Call the bank 12-18T11:00'], ['Fri 18', 'Today', 'Leave it']]); await l.tap(t.id, 'd1'); assert.deepEqual(l.at(), ['Call the bank 12-18T11:00', 'Pick up Kiran 12-18T16:00']);
  }
  // Where the day of the second is said, and where the first is today's, nothing is asked.
  for (const [said, second, days] of [['Remind me to call the bank tomorrow at 11 am and pick up Kiran today at 4 pm', { day: 'today' }, ['Call the bank 12-18T11:00', 'Pick up Kiran 12-17T16:00']], ['Remind me to call the bank at 3 pm and pick up Kiran at 4 pm', {}, ['Call the bank 12-17T15:00', 'Pick up Kiran 12-17T16:00']]] as const) {
    const l = await life([{ what: 'Call the bank', day: /tomorrow/.test(said) ? 'tomorrow' : '', time: /11/.test(said) ? '11:00' : '15:00' }, { what: 'Pick up Kiran', time: '16:00', ...second }]), t = await l.say(said); assert.deepEqual([t.state, l.at()], ['done', days], said);
  }
});
test('one thing at two hours on two days is kept twice, also where a model gave one of them back', async () => {
  for (const acts of [undefined, [{ what: 'Call Amma', day: 'tomorrow', time: '09:00' }], [{ what: 'Call Amma', day: '', time: '17:00' }]]) { const l = await life(acts), t = await l.say('Remind me to call Amma at 5 pm and tomorrow at 9 am'); assert.deepEqual([t.state, l.at()], ['done', ['Call Amma 12-17T17:00', 'Call Amma 12-18T09:00']], JSON.stringify(acts)); }
  // Two readings of the hours, or two things: nothing is made up.
  const l = await life([{ what: 'Call Arjun', day: 'tomorrow', time: '19:00' }]); await l.say('Call Arjun today at 6 and tomorrow at 7'); assert.ok(l.at().every((x) => /Call Arjun 12-1[78]T/.test(x)), l.at().join()); const alone = await life(); await alone.say('Call Arjun today at 6 and tomorrow at 7'); assert.deepEqual(alone.at(), []);
});
test('two days of every month are both kept, and an hour goes to both', async () => {
  for (const [said, acts, rules] of [['Pay the EMI on the 15th and 30th of every month', [{ what: 'Pay the EMI', repeat: 'monthly', day: '2027-01-15' }], ['Pay the EMI month 15 -', 'Pay the EMI month 30 -']], ['Pay the EMI on the 1st and the 16th of every month at 9 am', [{ what: 'Pay the EMI', repeat: 'monthly', day: '2027-01-01', time: '09:00' }], ['Pay the EMI month 1 09:00', 'Pay the EMI month 16 09:00']]] as const) { const l = await life(acts as unknown as Some[]), t = await l.say(said); assert.deepEqual([t.state, l.rules()], ['done', rules], `${said}: ${t.question?.text}`); }
  for (const acts of [undefined, [{ what: 'Check the gas', repeat: 'monthly' as const, day: '2027-01-01' }]]) for (const way of ['tap', 'time']) {
    const l = await life(acts), t = await l.say('Remind me to check the gas on the first and last day of every month'); assert.equal(t.state, 'asking'); assert.match(t.question!.text, /does not ring yet/); const o = t.question!.options; await l.tap(t.id, way === 'tap' ? o[0].key : 'other', way === 'tap' ? undefined : { at: '09:00' }); assert.deepEqual(l.rules(), ['Check the gas month 1 09:00', 'Check the gas month 31 09:00'], `${way} ${JSON.stringify(acts)}`);
  }
});
test('a day of the month that no rule can say is never every week: the next three dates are offered', async () => {
  for (const [said, act, days] of [['Pay the EMI on the last Friday of every month', { what: 'Pay the EMI', repeat: 'monthly', day: 'fri' }, ['Fri 25', 'Fri 29 Jan', 'Fri 26 Feb']], ['Remind me to send the timesheet on the last working day of every month', { what: 'Send the timesheet', repeat: 'monthly' }, ['Thu 31', 'Fri 29 Jan', 'Fri 26 Feb']], ['Remind me to call Asha on the second Monday of every month', { what: 'Call Asha', repeat: 'monthly', day: 'mon' }, ['Mon 11 Jan', 'Mon 8 Feb', 'Mon 8 Mar']]] as const)
    for (const acts of [undefined, [act as Some]]) { const l = await life(acts), t = await l.say(said); assert.deepEqual([t.state, l.rules(), l.at(), labels(t)], ['asking', [], [], [...days, 'Leave it']], `${said}: ${t.question?.text}`); }
});
test('a medicine takes none of these ways: two days of a month, and a day beside another thing, are asked by its own rules', async () => {
  for (const [said, acts] of [['Take Methotrexate on the 1st and 15th of every month at 9 am', [{ what: 'Methotrexate', repeat: 'monthly', day: '2027-01-01', time: '09:00' }]], ['Take Methotrexate on the last Friday of every month at 9 am', [{ what: 'Methotrexate', repeat: 'monthly', day: 'fri', time: '09:00' }]], ['Remind me to call the bank tomorrow at 11 am and take Methotrexate at 9 pm', [{ what: 'Call the bank', day: 'tomorrow', time: '11:00' }, { what: 'Methotrexate', time: '21:00' }]]] as const)
    for (const read of [undefined, acts as unknown as Some[]]) { const l = await life(read), t = await l.say(said); assert.equal(t.state, 'asking', said); assert.deepEqual([l.rules(), l.at().filter((x) => /Methotrexate/.test(x))], [[], []], said); }
  // Tonight, tomorrow or every day: each is a button, and until then the question rings at its hour.
  const l = await life([{ what: 'Call the bank', day: 'tomorrow', time: '11:00' }, { what: 'Methotrexate', time: '21:00' }]), t = await l.say('Remind me to call the bank tomorrow at 11 am and take Methotrexate at 9 pm'); assert.deepEqual(labels(t), ['21:00, every day', 'Fri 18', 'Today', 'Leave it']); assert.deepEqual(l.at(), ['Call the bank 12-18T11:00']);
  const rings = (await agenda(l.e)).entries.filter((x) => x.about?.startsWith('hour@')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(5, 16)); assert.ok(rings.includes('12-17T21:00'), rings.join());
  await l.tap(t.id, 'd1'); const r = l.e.store.things('rhythm').find((x) => x.name === 'Methotrexate')?.rule; assert.deepEqual([r?.from, r?.until, r?.at], ['2026-12-18', '2026-12-18', '21:00'], 'that evening, once');
});
