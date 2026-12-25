// The first minute of somebody who does not live in India (#138): their money, their dates, and examples as somebody there would say them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const at = (locale: string, zone: string, now = Date.UTC(2026, 11, 17, 15, 30)) => createEngine({ medicines: false, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale });
const everything = async (e: ReturnType<typeof at>): Promise<string[]> => { const all = [await e.once('begin', {}), await e.once('entries', {}), await e.once('health', {}), await e.once('couldSay', { here: { to: 'entries' } }), await e.once('track', { page: 'money' } as never)]; const t = await e.say('What can you do?'); return JSON.stringify([all, t.could]).match(/"(?:[^"\\]|\\.)*"/g)!.map((x) => JSON.parse(x) as string); };
for (const [locale, zone, day, weight] of [['en-US', 'America/New_York', 'Tuesday, December 22, 16:00', 'Weight 141 lb'], ['en-GB', 'Europe/London', 'Tuesday 22 December, 16:00', 'Weight 64.1 kg'], ['en-IN', 'Asia/Kolkata', 'Tuesday 22 December, 16:00', 'Weight 64.1']] as const) test(`the first minute in ${zone}: every example is read here, in the money and the dates of that place`, async () => {
  const e = at(locale, zone), { could } = await e.once('begin', {}); assert.ok(could.length >= 4);
  for (const said of could) { const x = at(locale, zone), t = await x.say(said); assert.notEqual(t.state, 'kept', said); if (/^Dentist/.test(said)) assert.equal(t.became[0].note, day); x.stop(); }
  const all = await everything(e); assert.ok(all.some((x) => x.includes(weight))); const w = await at(locale, zone).say(weight); assert.equal(w.state, 'done');
  if (locale !== 'en-IN') { for (const x of all) assert.doesNotMatch(x, /₹|\b[46]00\b|22,000|lakh|crore|PAN|Aadhaar|UPI|tablet/i, x); assert.equal((await e.once('hello', {})).ways[0].label, 'By my name'); } e.stop();
});
test('the clock says where they are, and not the language of the phone; the day is theirs', async () => {
  const e = at('en-US', 'Asia/Kolkata'); assert.ok((await everything(e)).includes('Weight 64.1'), 'kilograms, as in India'); e.stop();
  for (const [zone, sum] of [['Asia/Kolkata', '₹600'], ['America/New_York', '$600'], ['Europe/London', '£600']] as const) {
    const x = at('en-US', zone); x.change(() => x.store.commit(x.ctx().w.me, [{ id: 'site', role: 'project', name: 'Website', by: x.ctx().w.me, via: 'said' }]));
    assert.ok((await x.say('paid 600 for the website')).line?.startsWith(sum), `${zone}: ${sum}`); x.stop();
  }
  const late = at('en-US', 'America/New_York', Date.UTC(2026, 11, 18, 2, 0)); const t = await late.say('Paid 60 for dinner'); assert.equal((late.store.get(t.id) as { when: { day: string } }).when.day, '2026-12-17', 'nine in the evening in New York is still Thursday'); late.stop();
});
