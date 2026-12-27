// The first minute of somebody who does not live in India (#138): their money, their dates, and examples as somebody there would say them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const at = (locale: string, zone: string, now = Date.UTC(2026, 11, 17, 15, 30)) => createEngine({ rules: true, medicines: false, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale });
const everything = async (e: ReturnType<typeof at>): Promise<string[]> => { const all = [await e.once('begin', {}), await e.once('entries', {}), await e.once('health', {}), await e.once('couldSay', { here: { to: 'entries' } }), await e.once('track', { page: 'money' } as never)]; const t = await e.say('What can you do?'); return JSON.stringify([all, t.could]).match(/"(?:[^"\\]|\\.)*"/g)!.map((x) => JSON.parse(x) as string); };
for (const [locale, zone, dinner, day, weight] of [['en-US', 'America/New_York', '$60', 'Tuesday, December 22, 16:00', 'Weight 141 lb'], ['en-GB', 'Europe/London', '£60', 'Tuesday 22 December, 16:00', 'Weight 64.1 kg'], ['en-IN', 'Asia/Kolkata', '₹600', 'Tuesday 22 December, 16:00', 'Weight 64.1']] as const) test(`the first minute in ${zone}: every example is read here, in the money and the dates of that place`, async () => {
  const e = at(locale, zone), { could } = await e.once('begin', {}); assert.ok(could.length >= 4);
  for (const said of could) { const x = at(locale, zone), t = await x.say(said); assert.notEqual(t.state, 'kept', said); if (/dinner/.test(said)) assert.equal(t.became[0].name, 'Dinner'); if (/dinner/.test(said)) assert.ok(JSON.stringify(t).includes(dinner), JSON.stringify(t)); if (/^Dentist/.test(said)) assert.equal(t.became[0].note, day); x.stop(); }
  const all = await everything(e); assert.ok(all.includes('Track my weight')); assert.ok(!all.some((x) => /64|141/.test(x)), 'no weight that could be somebody’s own'); const w = await at(locale, zone).say(weight); assert.equal(w.state, 'done');
  if (locale !== 'en-IN') { for (const x of all) assert.doesNotMatch(x, /₹|\b[46]00\b|22,000|lakh|crore|PAN|Aadhaar|UPI|tablet/i, x); assert.equal((await e.once('hello', {})).ways[0].label, 'By my name'); } e.stop();
});
test('no example on a page of Track carries a weight that could be somebody’s own, with a yes to a model or without one', async () => {
  for (const on of [false, true]) { const e = createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 15, 30), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: false, why: 'late' }) }); await e.run({ do: 'connect', source: 'model', on }); for (const page of ['goals', 'money', 'body', 'time'] as const) { const { could: examples } = await e.once('couldSay', { here: { to: 'track', page } }); assert.ok(examples.length, page); for (const x of examples) assert.doesNotMatch(x, /weight.*\d/i, `${page}, ${on}`); } e.stop(); }
});
test('the clock says where they are, and not the language of the phone; the day is theirs', async () => {
  const e = at('en-US', 'Asia/Kolkata'); assert.ok((await e.once('begin', {})).could.includes('Paid 600 for dinner')); e.stop();
  const late = at('en-US', 'America/New_York', Date.UTC(2026, 11, 18, 2, 0)); const t = await late.say('Paid 60 for dinner'); assert.equal((late.store.get(t.id) as { when: { day: string } }).when.day, '2026-12-17', 'nine in the evening in New York is still Thursday'); late.stop();
});
