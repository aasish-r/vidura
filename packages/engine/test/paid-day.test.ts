// "Paid 500 on 3 April" stood under today, and so in the wrong month's sum (#170). What was paid is on the day that was said. Where a date has two readings it is asked once. Sunday 27 December 2026.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { paidDay } from '../../assistant/src/paid-day.ts';
import { createEngine } from '../src/host.ts';

const ZONES = { IN: ['+05:30', 'Asia/Kolkata'], US: ['-05:00', 'America/New_York'], GB: ['+00:00', 'Europe/London'] } as const;
async function life(country: keyof typeof ZONES, model: boolean, today = '2026-12-27') {
  let next: Partial<Act>[] = [{ do: 'note', what: 'a first line' }]; const [off, zone] = ZONES[country], act = (x: Partial<Act>) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse(`${today}T15:26:00${off}`), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: `en-${country}`, place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (model && job === 'understand' ? { ok: true, out: { acts: next.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: model }); if (model) await e.say('Note: a first line');
  const paid = () => [...e.store.haps()].flatMap((h) => (h.act !== 'said' && h.effects.some((f) => f.n === -50_000) ? [h.when.day ?? h.when.start?.slice(0, 10) ?? ''] : []));
  return { e, paid, async say(said: string, ...acts: Partial<Act>[]) { next = acts; const t = await e.say(said); return e.once('turn', { id: t.id }); } };
}
const PETROL = { do: 'spend' as const, what: 'petrol', amount: '500' };

test('what was paid is on the day that was said, also where the reader left it out or wrote one to come', async () => {
  for (const [when, day] of [['on 3 April', '2026-04-03'], ['on April 3', '2026-04-03'], ['on the 3rd', '2026-12-03'], ['on the 29th', '2026-11-29'], ['on 13/4', '2026-04-13'], ['on 2026-12-24', '2026-12-24'], ['on 24.12.', '2026-12-24'], ['yesterday', '2026-12-26'], ['the day before yesterday', '2026-12-25'], ['two days ago', '2026-12-25'], ['a week ago', '2026-12-20'], ['on Friday', '2026-12-25'], ['last Sunday', '2026-12-20'], ['on 5 January 2025', '2025-01-05']] as const)
    for (const read of ['', 'today', '2027-04-03']) { const l = await life('IN', true), t = await l.say(`Paid 500 for petrol ${when}`, { ...PETROL, day: read }); assert.deepEqual([t.state, l.paid()], ['done', [day]], `${when} (${read}): ${t.line ?? t.question?.text}`); }
  for (const [said, day] of [['Paid 500 on 3 April', '2026-04-03'], ['Paid 500 on 13/4', '2026-04-13'], ['Paid 500 on Friday', '2026-12-25']] as const) { const l = await life('IN', false), t = await l.say(said); assert.deepEqual([t.state, l.paid()], ['done', [day]], `${said}: ${t.line}`); assert.ok(![...l.e.store.things()].some((x) => /april|friday|13.4/i.test(x.name)), 'the day is no name'); }
});
test('3/4 is asked once, with both days that were, the way of the country first, and each button files its own', async () => {
  for (const [country, first] of [['IN', '2026-04-03'], ['GB', '2026-04-03'], ['US', '2026-03-04']] as const) for (const model of [true, false]) {
    const l = await life(country, model), t = await l.say(model ? 'Paid 500 for petrol on 3/4' : 'Paid 500 on 3/4', PETROL); assert.deepEqual([t.state, l.paid(), t.question?.options.length], ['asking', [], 3], country); await l.e.run({ do: 'choose', turn: t.id, key: 'd1' }); assert.deepEqual(l.paid(), [first], country); assert.equal((await l.e.once('turn', { id: t.id })).state, 'done', 'and no second question');
  }
});
test('"did you spend it?" files the day that was said', async () => {
  for (const [said, day] of [['Paid 500 two days ago', '2026-12-25'], ['Paid 500 the day before yesterday', '2026-12-25'], ['Paid 500 yesterday', '2026-12-26']] as const) { const l = await life('IN', false), t = await l.say(said); assert.equal(t.state, 'asking', said); await l.e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.deepEqual(l.paid(), [day], said); }
});
test('a day that comes again within weeks is asked, and never filed a year back without a word', async () => {
  for (const when of ['on 30 December', 'on 13/1', 'on January 5']) for (const day of ['', '2026-12-30']) { const l = await life('IN', true), t = await l.say(`Paid 500 for petrol ${when}`, { ...PETROL, day }); assert.deepEqual([t.state, l.paid(), t.question?.options.length], ['asking', [], 3], `${when}: ${t.line}`); }
  assert.deepEqual(paidDay('Paid 500 on 30 December 2025', { today: '2026-12-27' }), { day: '2025-12-30' }); assert.deepEqual(paidDay('Paid 500 on 1 March', { today: '2026-12-27' }), { day: '2026-03-01' }); assert.deepEqual(paidDay('Paid 500 on 3 December', { today: '2027-01-05' }), { day: '2026-12-03' });
});
test('what is still to pay, and what only looks like a day, is left as it was', () => {
  for (const said of ['Rent 22000 is due on 5 January', 'Paid 500, and 300 is due on 3 April', 'I will have paid 500 on 3 April', 'Paid 500 for 3/4 kg of cashews', 'Paid 500 for flat 3/4', 'Paid 500 by 3 April', 'Paid 500 from 3 April to 5 April', 'Paid 500 on Monday and 200 on Tuesday', 'Paid 500 on the 3rd floor', 'Remind me that I paid 500 on 3 April', 'Paid 1.500 for shoes', 'Lunch 400', 'Paid 500 every Friday']) assert.equal(paidDay(said, { today: '2026-12-27', country: 'IN' }), undefined, said);
  assert.deepEqual(paidDay('Paid 500 on 29 February', { today: '2026-12-27' }), { day: '2024-02-29' }); assert.deepEqual(paidDay('Paid 500 on 3/3', { today: '2026-12-27' }), { day: '2026-03-03' });
});
