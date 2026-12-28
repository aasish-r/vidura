// The first minute of somebody who does not live in India (#138): their money, their dates, and examples as somebody there would say them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

const at = (locale: string, zone: string, now = Date.UTC(2026, 11, 17, 15, 30), relay = hands().relay) => createEngine({ medicines: false, relay, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale });
const everything = async (e: ReturnType<typeof at>): Promise<string[]> => { const all = [await e.once('begin', {}), await e.once('entries', {}), await e.once('health', {}), await e.once('couldSay', { here: { to: 'entries' } }), await e.once('track', { page: 'money' } as never)]; return JSON.stringify(all).match(/"(?:[^"\\]|\\.)*"/g)!.map((x) => JSON.parse(x) as string); };
const said = async (locale: string, zone: string, words: string, a: Told, now?: number) => { const h = hands(), e = at(locale, zone, now, h.relay); h.hear(a); const t = await e.say(words); return { e, t }; };
for (const [locale, zone, dinner, day] of [['en-US', 'America/New_York', '$60', 'Tuesday, December 22, 16:00'], ['en-GB', 'Europe/London', '£60', 'Tuesday 22 December, 16:00'], ['en-IN', 'Asia/Kolkata', '₹60', 'Tuesday 22 December, 16:00']] as const) test(`the first minute in ${zone}: a sum, a day and every example stand in the money and the dates of that place`, async () => {
  const e = at(locale, zone), { could } = await e.once('begin', {}); assert.ok(could.length >= 4);
  const paid = await said(locale, zone, 'Paid 60 for dinner', { do: 'spend', what: 'Dinner', sum: '60' }); assert.equal(paid.t.became[0].name, 'Dinner'); assert.ok(JSON.stringify(paid.t).includes(dinner), JSON.stringify(paid.t)); paid.e.stop(); const tooth = await said(locale, zone, 'Dentist on Tuesday at four', { do: 'event', what: 'Dentist', day: '2026-12-22', time: '16:00' }); assert.equal(tooth.t.became[0].note, day); tooth.e.stop();
  const all = await everything(e); assert.ok(all.includes('Track my weight')); assert.ok(!all.some((x) => /64|141/.test(x)), 'no weight that could be somebody’s own');
  if (locale !== 'en-IN') { for (const x of all) assert.doesNotMatch(x, /₹|\b[46]00\b|22,000|lakh|crore|PAN|Aadhaar|UPI|tablet/i, x); assert.equal((await e.once('hello', {})).ways[0].label, 'By my name'); } e.stop();
});
test('no example on a page of Track carries a weight that could be somebody’s own, with a yes to a model or without one', async () => {
  for (const on of [false, true]) { const e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 15, 30), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: false, why: 'late' }) }); await e.run({ do: 'connect', source: 'model', on }); for (const page of ['goals', 'money', 'body', 'time'] as const) { const { could: examples } = await e.once('couldSay', { here: { to: 'track', page } }); assert.equal(examples.length > 0, on, page); for (const x of examples) assert.doesNotMatch(x, /weight.*\d/i, `${page}, ${on}`); } e.stop(); }
});
test('the clock says where they are, and not the language of the phone; the day is theirs', async () => {
  const e = at('en-US', 'Asia/Kolkata'); assert.ok((await e.once('begin', {})).could.includes('Paid 600 for dinner')); e.stop();
  const { e: late, t } = await said('en-US', 'America/New_York', 'Paid 60 for dinner', { do: 'spend', what: 'Dinner', sum: '60' }, Date.UTC(2026, 11, 18, 2, 0)); assert.equal((late.store.get(t.id) as { when: { day: string } }).when.day, '2026-12-17', 'nine in the evening in New York is still Thursday'); late.stop();
});
