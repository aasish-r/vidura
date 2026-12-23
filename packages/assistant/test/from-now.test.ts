// Three things people say every day (hunt 2, numbers 2 and 6): so many minutes from now, an hour behind "after", and what was paid with a card. All on the phone alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromNow } from '../src/from-now.ts';
import { soonIn } from '../src/soon.ts';
import { sealed } from '../src/mask.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

const say = async (said: string, more = {}) => { const e = new Engine(); e.down = 'no'; return turn(said, e.hands('turn-1', more)); };
const filed = async (said: string) => { const a = await say(said), d = a.deeds[0]; return a.state === 'done' && a.deeds.length === 1 ? `${d.what.toLowerCase()} ${d.when.day} ${d.when.at ?? ''}`.trim() : a.state; };

test('so far from now is a day and an hour, in English and in Hindi, and past midnight it is the next day', () => {
  const now = '2026-12-17T16:40' as const, clock = (m: number) => `2026-12-17 ${String(Math.floor((1000 + m) / 60)).padStart(2, '0')}:${String((1000 + m) % 60).padStart(2, '0')}`;
  // English that is no reminder has its own reader, and all the rest one other. Where both read a sentence they say the same.
  const at = (s: string) => { const x = fromNow(s, now), y = soonIn(s), other = y?.now ? clock(y.minutes) : undefined; if (x && other && y!.minutes < 400) assert.equal(`${x.day} ${x.time}`, other, s); return x ? `${x.day} ${x.time}` : other; };
  for (const [said, is] of [['in 3 minutes', '16:43'], ['after 10 minutes', '16:50'], ['in half an hour', '17:10'], ['in an hour', '17:40'], ['in an hour and a half', '18:10'], ['in 1 hour 20 minutes', '18:00'], ['twenty minutes from now', '17:00'], ['10 minute baad', '16:50'], ['10 minute ke baad', '16:50'], ['aadhe ghante mein', '17:10'], ['dedh ghante baad', '18:10'], ['१० मिनट बाद', '16:50'], ['आधे घंटे में', '17:10']]) assert.equal(at(said), `2026-12-17 ${is}`, said);
  assert.equal(at('in 10 hours'), '2026-12-18 02:40');
  for (const said of ['20 minutes after lunch', 'in 10 minutes after the call', 'khane ke 10 minute baad', '3 baje ke 10 minute baad', 'har 2 ghante mein', 'after 10 minutes of yoga', 'खाने के 10 मिनट बाद', 'spent 10 minutes']) assert.equal(at(said), undefined, said);
});
test('a reminder so far from now is filed at that hour, and its name holds nothing of when', async () => {
  for (const [said, is] of [['remind me to drink water in 3 minutes', 'drink water 2026-12-17 16:43'], ['remind me in 1 hour 20 minutes to check the oven', 'check the oven 2026-12-17 18:00'], ['mujhe 10 minute baad yaad dilana paani peena', 'paani peena 2026-12-17 16:50'], ['aadhe ghante mein yaad dilana chai', 'chai 2026-12-17 17:10'], ['10 मिनट बाद याद दिलाना पानी पीना', 'पानी पीना 2026-12-17 16:50']]) assert.equal(await filed(said), is, said);
  const a = await say('remind me in 20 minutes'); assert.equal(a.state, 'asking'); assert.match(a.question!.text, /What shall I remind you of/);
});
test('a tablet so far from now is one dose, and the answer says so. Counted from a meal, or every so often, it is asked', async () => {
  for (const said of ['remind me to take my BP tablet in 20 minutes', 'BP tablet after 20 minutes', 'BP ki goli 20 minute baad', 'बीपी की गोली 20 मिनट बाद']) { const a = await say(said); assert.equal(a.state, 'done', said); assert.deepEqual(a.deeds.map((d) => [d.when, d.repeat]), [[{ day: '2026-12-17', at: '17:00' }, undefined]], said); assert.ok(a.deeds[0].dose, said); assert.match(a.line!, /this once|sirf ek baar/, said); }
  for (const said of ['BP tablet 20 minutes after lunch', 'remind me in 20 min to take the BP tablet after lunch', 'remind me to take my BP tablet in 20 minutes and every day', 'khane ke 10 minute baad BP ki goli']) assert.deepEqual((await say(said)).deeds, [], said);
});
test('"after 3 pm" is three, and the name of the thing ends before "after". Before three, or ten minutes past it, is asked', async () => {
  for (const said of ['Remind me to call the bank after 3 pm', 'Call the bank after 3 pm', 'remind me to call the bank around 3 pm', 'remind me to call the bank from 3 pm', 'remind me to call the bank after 3 pm tomorrow', 'remind me to call the bank at 3 pm tomorrow']) assert.equal(await filed(said), 'call the bank 2026-12-18 15:00', said);
  for (const said of ['Remind me to call the bank before 3 pm', 'remind me to call the bank 10 minutes after 3 pm', 'remind me to call the bank after 3 pm meeting', 'remind me to wait until 3 pm']) assert.equal(await filed(said), 'asking', said);
});
test('what was bought and paid with a card is a spend, and no code', async () => {
  for (const [said, what, minor] of [['Petrol 2000 on my HDFC card', 'petrol', 200000], ['petrol 500 on card', 'petrol', 50000], ['Groceries 1450 on my card', 'groceries', 145000], ['Paid 2000 for petrol on my HDFC card', 'petrol', 200000]] as const) { const a = await say(said); assert.deepEqual(a.deeds.map((d) => [d.do, d.what.toLowerCase(), d.money?.minor]), [['spend', what, minor]], said); }
  for (const said of ['Zudio 1499 on card', 'Swiggy 640 on ICICI card today', 'netflix 6,499 on my card']) assert.deepEqual(sealed(said), [], said);
});
test('and a figure that may be the PIN of a card still stops, whatever stands round it', () => {
  for (const said of ['use 4821 on my HDFC card', '4821 on my HDFC card', 'new 4821 on my card', 'mine 4821 on the card', 'it is 4821 on my card', 'HDFC 4821 on my card', 'remember 4821 on my card', 'Amma 4821 on her card', 'card 4821 on HDFC', 'petrol pin 2000 on my HDFC card', 'petrol 2000 on my HDFC card pin', 'ATM 2000 on card', 'my HDFC card is 2000', 'petrol 2000 on my card, code 4821', 'locker 4821 to open']) assert.ok(sealed(said).length > 0, said);
});
