// Two things people say every day (hunt 2, numbers 2 and 6): an hour behind "after", and what was paid with a card. All on the phone alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sealed } from '../src/mask.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

const say = async (said: string, more = {}) => { const e = new Engine(); e.down = 'no'; return turn(said, e.hands('turn-1', more)); };
const filed = async (said: string) => { const a = await say(said), d = a.deeds[0]; return a.state === 'done' && a.deeds.length === 1 ? `${d.what.toLowerCase()} ${d.when.day} ${d.when.at ?? ''}`.trim() : a.state; };

test('"after 3 pm" is three, and the name of the thing ends before "after". Before three, or ten minutes past it, is asked', async () => {
  for (const said of ['Remind me to call the bank after 3 pm', 'Call the bank after 3 pm', 'remind me to call the bank around 3 pm', 'remind me to call the bank from 3 pm', 'remind me to call the bank after 3 pm tomorrow', 'remind me to call the bank at 3 pm tomorrow']) assert.equal(await filed(said), 'call the bank 2026-12-18 15:00', said);
  for (const said of ['Remind me to call the bank before 3 pm', 'remind me to call the bank 10 minutes after 3 pm', 'remind me to call the bank after 3 pm meeting', 'remind me to wait until 3 pm']) assert.equal(await filed(said), 'asking', said);
});
test('an hour of today that is over is not filed for "after"', async () => { for (const said of ['call the bank after 9 am today', 'remind me to call the bank after 9 am today']) assert.deepEqual((await say(said)).deeds.filter((d) => d.when.at), [], said); });
test('what was bought and paid with a card is a spend, and no code', async () => {
  for (const [said, what, minor] of [['Petrol 2000 on my HDFC card', 'petrol', 200000], ['petrol 500 on card', 'petrol', 50000], ['Groceries 1450 on my card', 'groceries', 145000], ['Paid 2000 for petrol on my HDFC card', 'petrol', 200000]] as const) { const a = await say(said); assert.deepEqual(a.deeds.map((d) => [d.do, d.what.toLowerCase(), d.money?.minor]), [['spend', what, minor]], said); }
  for (const said of ['Amazon 1499 on card', 'Lunch and coffee 640 on my card', 'Swiggy 640 on ICICI card today', 'netflix 6,499 on my card']) assert.deepEqual(sealed(said), [], said);
});
test('and a figure that may be the PIN of a card still stops, whatever stands round it', () => {
  for (const said of ['use 4821 on my HDFC card', '4821 on my HDFC card', 'new 4821 on my card', 'mine 4821 on the card', 'it is 4821 on my card', 'HDFC 4821 on my card', 'remember 4821 on my card', 'Amma 4821 on her card', 'Kiran 4821 on my card', 'Meera 4821 on the HDFC card', 'Zudio 1499 on card', 'phone 4821 on my card', 'blue 4821 on my card', 'office 4821 on card', 'petrol Kiran 4821 on my card', 'lunch use 4821 on my card', 'card 4821 on HDFC', 'petrol pin 2000 on my HDFC card', 'petrol 2000 on my HDFC card pin', 'ATM 2000 on card', 'my HDFC card is 2000', 'petrol 2000 on my card, code 4821', 'locker 4821 to open']) assert.ok(sealed(said).length > 0, said);
});
