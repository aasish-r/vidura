// The owner's own example (#142, #143): work is taken on in a sentence, and money said for it stands with it. Nothing is put on record by hand here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

const EUR = { currency: 'EUR' }, site = (sum: string, more: Partial<Told> = EUR): Told => ({ do: 'spend', what: 'Meridian website', sum, of: 'Meridian website', ...more }), much: Told = { do: 'ask_records', kind: 'spent', of: 'Meridian website' };
async function empty() {
  let now = Date.parse('2026-12-28T09:00:00+05:30'); const h = hands();
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay });
  const say = async (text: string, ...a: Told[]) => { h.hear(...a); const t = await e.say(text); await e.idle(); return e.once('turn', { id: t.id }); };
  /** Work that is weighed, looked at in the days, and kept. */
  const took = async (hours: number) => { const t = await say(`Should I take on the Meridian website, ${hours} hours, due the 20th?`, { do: 'choice', what: 'Meridian website', n: hours, unit: 'h', kind: 'go', until: '2027-01-20' }), v = await e.once('ahead', { turn: t.id }); await e.run({ do: 'choose', turn: t.id, key: v.keep!.key }); await e.idle(); };
  return { e, say, took, work: () => e.store.things('task').find((t) => /website/i.test(t.name))! };
}

test('money said for work that was taken on in a sentence stands on its page, is put right, taken back and asked for', async () => {
  const l = await empty(); await l.took(14);
  const spent = async () => (await l.e.once('task', { id: l.work().id })).facts.find((f) => f.label === 'Spent')?.value;
  assert.equal(await spent(), undefined, 'nothing told: nothing said, and no zero');
  assert.equal((await l.say('Spent 200 euros on the Meridian website', site('200'))).line, '€200 for Meridian website, today.'); assert.equal(await spent(), '€200');
  const t = await l.say('It was 250, not 200', { do: 'correct', sum: '250' }); assert.equal(await spent(), '€250'); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(await spent(), '€200');
  assert.match(JSON.stringify(await l.say('How much have I spent on the Meridian website?', much)), /€200/);
  assert.equal(l.work().state, 'open', 'a payment finishes nothing');
});

test('from an empty app and only by speaking: work is taken on and kept, money is spent on it twice, it is asked for, and one of the two is forgotten', async () => {
  const l = await empty(); await l.took(14); await l.say('Spent 200 euros on the Meridian website', site('200')); await l.say('Spent 40 euros on fonts for the Meridian website', site('40', { ...EUR, what: 'Fonts for the Meridian website' }));
  const page = async () => { const v = await l.e.once('task', { id: l.work().id }); return [v.facts.find((f) => f.label === 'Spent')?.value, (v.given ?? []).map((r) => [r.name, r.right])]; }, ask = async () => { const t = await l.say('How much have I spent on the Meridian website?', much); return JSON.stringify([t.line, t.lists]); };
  assert.deepEqual(await page(), ['€240', [['Fonts for the Meridian website', '€40, today'], ['Meridian website', '€200, today']]]); assert.match(await ask(), /€240/);
  const fonts = (await l.e.once('task', { id: l.work().id })).given![0]; assert.deepEqual(fonts.go, { to: 'line', id: fonts.id }); const own = await l.e.once('line', { id: fonts.id }); assert.match(own.text, /^€40/); assert.deepEqual(own.parent?.go, { to: 'task', id: l.work().id });
  assert.ok((await l.e.run({ do: 'delete', id: own.del![0].id })).ok); assert.deepEqual(await page(), ['€200', [['Meridian website', '€200, today']]]); { const now = await ask(); assert.match(now, /€200/); assert.doesNotMatch(now, /€2?40/); } assert.equal(l.work().state, 'open');
});
test('work of one hour is work as well, and two currencies are never added up', async () => {
  const l = await empty(); await l.took(1); await l.say('Spent 200 euros on the Meridian website', site('200')); await l.say('Spent 300 rupees on the Meridian website', site('300', {})); assert.equal((await l.e.once('task', { id: l.work().id })).facts.find((f) => f.label === 'Spent')?.value, '₹300, €200');
});
test('an errand is no plan: what was paid for it hangs on nothing', async () => {
  const l = await empty(); await l.say('Call the bank on Wednesday', { do: 'task', what: 'Call the bank', in: 2 }); await l.say('Spent €20 at the bank', { do: 'spend', what: 'The bank', sum: '20', ...EUR });
  assert.equal([...l.e.store.haps()].filter((h) => h.effects.some((x) => x.kind === 'serves')).length, 0);
});
