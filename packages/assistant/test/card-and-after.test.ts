// Two things people say every day (hunt 2, numbers 2 and 6): an hour behind "after", and what was paid with a card. All on the phone alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from '../src/acts.ts';
import { sealed } from '../src/mask.ts';
import { othersCard } from '../src/numbers.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

const say = async (said: string, more = {}) => { const e = new Engine(); e.down = 'no'; return turn(said, e.hands('turn-1', more)); };
const filed = async (said: string) => { const a = await say(said), d = a.deeds[0]; return a.state === 'done' && a.deeds.length === 1 ? `${d.what.toLowerCase()} ${d.when.day} ${d.when.at ?? ''}`.trim() : a.state; };

test('"after 3 pm" is three, and the name of the thing ends before "after". Before three, or ten minutes past it, is asked', async () => {
  for (const said of ['Remind me to call the bank after 3 pm', 'Call the bank after 3 pm', 'remind me to call the bank around 3 pm', 'remind me to call the bank from 3 pm', 'remind me to call the bank after 3 pm tomorrow', 'remind me to call the bank at 3 pm tomorrow']) assert.equal(await filed(said), 'call the bank 2026-12-18 15:00', said);
  for (const said of ['Remind me to call the bank before 3 pm', 'remind me to call the bank 10 minutes after 3 pm', 'remind me to call the bank after 3 pm meeting', 'remind me to wait until 3 pm']) assert.equal(await filed(said), 'asking', said);
});
test('an hour of today that is over is not filed for "after"', async () => { for (const said of ['call the bank after 9 am today', 'remind me to call the bank after 9 am today']) assert.deepEqual((await say(said)).deeds.filter((d) => d.when.at), [], said); });
test('what was bought and paid with a card is kept as a note, and is no code', async () => {
  for (const said of ['Petrol 2000 on my HDFC card', 'petrol 500 on card', 'Groceries 1450 on my card', 'Paid 2000 for petrol on my HDFC card']) { const a = await say(said); assert.notEqual(a.state, 'stopped', said); assert.deepEqual(a.deeds.map((d) => [d.do, d.what, d.money]), [['note', said, undefined]], said); }
  for (const said of ['Amazon 1499 on card', 'Lunch and coffee 640 on my card', 'Swiggy 640 on ICICI card today', 'netflix 6,499 on my card']) assert.deepEqual(sealed(said), [], said);
});
test('and a figure that may be the PIN of a card still stops, whatever stands round it', () => {
  for (const said of ['use 4821 on my HDFC card', '4821 on my HDFC card', 'new 4821 on my card', 'mine 4821 on the card', 'it is 4821 on my card', 'HDFC 4821 on my card', 'remember 4821 on my card', 'Amma 4821 on her card', 'Kiran 4821 on my card', 'Meera 4821 on the HDFC card', 'Zudio 1499 on card', 'phone 4821 on my card', 'blue 4821 on my card', 'office 4821 on card', 'petrol Kiran 4821 on my card', 'card 4821 on HDFC', 'petrol pin 2000 on my HDFC card', 'petrol 2000 on my HDFC card pin', 'ATM 2000 on card', 'my HDFC card is 2000', 'petrol 2000 on my card, code 4821', 'locker 4821 to open']) assert.ok(sealed(said).length > 0, said);
});
const THEIRS = ['Kiran paid 500 on her card', 'Kiran bought groceries 900 on her card', 'Kiran paid 500 from her account', 'Asha paid for lunch 400 from her account', 'Paid 2000 from her account', 'Lunch 400 on Kiran card', "Lunch 400 on kiran's card", 'Lunch 400 from Amma account', "Lunch 400 on my wife's card", 'Lunch 400 on my husband card', 'lunch 400 on Asha HDFC card', 'Lunch 400 on their card', 'Kiran ke card se 400 ka lunch'];
test('what was paid with a card or from an account that may be somebody else\'s is never counted unasked, by the phone or after a model read it', async () => {
  for (const said of THEIRS) {
    assert.ok(othersCard(said), said); assert.ok((await say(said)).deeds.every((d) => d.do === 'note' && !d.money), said);
    const e = new Engine({ understand: { acts: [act('spend', { what: 'lunch', amount: '400', day: 'today' })], unsure: 'none' } }), a = await turn(said, e.hands()); assert.ok(e.live.flatMap((x) => x.deeds).every((d) => d.do === 'note' && !d.money), said); assert.equal(a.question, undefined, said);
    // For a plan it would be counted, so whose money it was is still asked.
    if (/lunch/i.test(said)) { const p = new Engine({ understand: { acts: [act('spend', { what: 'lunch', amount: '400', day: 'today' })], unsure: 'none' } }), h = p.hands(), b = await turn(said, { ...h, me: { ...h.me, plans: [{ id: 'l', name: 'Lunch' }] } }); assert.deepEqual(p.live, [], said); assert.deepEqual(b.question?.options.map((o) => [o.key, !!o.deeds?.length]), [['yes', true], ['no', false]], said); }
  }
  for (const said of ['Lunch 400 on my card', 'lunch 400 on HDFC credit card', 'petrol 500 on card', 'paid 400 from my savings account', 'Spent 200 on a birthday card', 'recharged 200 on my metro card', 'HDFC ke card se 400 ka lunch', 'mere card se 400 ka lunch']) assert.equal(othersCard(said), false, said);
});
test('"just after", "only after" and "the day after" are not that hour: nothing is filed with the small word in its name', async () => {
  for (const said of ['call the bank just after 5 pm', 'call the bank only after 5 pm', 'call the bank shortly after 5 pm', 'call the bank a bit after 5 pm', 'call the bank the day after 5 pm', 'call the bank soon after 5 pm']) assert.deepEqual((await say(said)).deeds, [], said);
});
