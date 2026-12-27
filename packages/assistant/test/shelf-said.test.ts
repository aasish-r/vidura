// Which sentences are about what is shared, and which are not (docs/decisions/212). What is not named here plainly goes its usual way, so the second list matters as much as the first.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { own } from '../../../tools/safe/own-time.ts';
import type { SharedWith } from '../src/hands.ts';
import { mayGo, shelfSaid } from '../src/shelf-said.ts';

const thing = (id: string, name: string, o: object = {}) => ({ id, role: 'task' as const, name, done: false, made: '2026-12-26T09:00', ...o }), me = { id: 'who:me', name: 'Meera', me: true };
const FAMILY: SharedWith = { id: 'a', name: 'The family', people: [me, { id: 'who:arjun', name: 'Arjun' }, { id: 'who:kiran', name: 'Kiran' }], items: [thing('1', 'Milk'), thing('2', 'Car papers', { role: 'known', text: 'In the blue folder' }), thing('4', 'Bread', { done: true })] }, CAKE: SharedWith = { id: 'b', name: 'Birthday', people: [me, { id: 'who:arjun', name: 'Arjun' }], items: [thing('3', 'Order the cake')] };
const said = (s: string, all = [FAMILY, CAKE]): string => { const d = shelfSaid(s, all); if (!d) return ''; if (d.do === 'call') return `call ${d.on.name} ${d.as}`; if (d.do === 'list') return `list ${d.on.map((x) => x.name).join('/')}`; if (d.do === 'askone') return `ask${d.sure ? '' : '?'} ${d.ways.map((x) => `${x.name} in ${x.on.name}${x.thing ? `, ${x.thing.name}` : ''}`).join('/')}: ${d.what}`; return 'on' in d ? `${d.do}${d.on.sure ? '' : '?'} ${d.on.all.map((x) => x.name).join('/')}: ${'things' in d ? `${d.role} ${d.things.join('|')}` : 'what' in d ? d.what : ''}`.trim() : `${'how' in d ? d.how : d.do}: ${d.of.map((x) => x.thing.name).join('|')}`; };

test('what says with whom, or names what stands there, is about the shelf', () => {
  for (const [s, is] of [
    ['Add milk, eggs and bread to the family list', 'add The family: task Milk|Eggs|Bread'], ['add bread and butter to the family list.', 'add The family: task Bread and butter'], ['Add milk to my family list', 'add The family: task Milk'], ['Add candles to our list', 'add? The family/Birthday: task Candles'], ['Put a cake on the birthday list', 'add Birthday: task Cake'],
    ['Tell the family that the school is shut on Friday', 'add The family: known The school is shut on Friday'], ['Tell the family the school is shut', 'add The family: known The school is shut'], ['Tell Arjun to buy milk', 'add? The family/Birthday: task Buy milk'], ['Let Kiran know I am late', 'add? The family: known I am late'], ['Tell the birthday group the hall is booked', 'add Birthday: known The hall is booked'], ['By home I mean the family', 'call The family home'], ['I call the family home', 'call The family home'], ['Tell everyone dinner is at eight', 'add? The family/Birthday: known Dinner is at eight'],
    ['Share the plumber with the family', 'share The family: the plumber'], ["I'll take the milk", 'take: Milk'], ['I can’t get the milk', 'give: Milk'], ['Got the milk', 'done: Milk'], ['Milk is done', 'done: Milk'], ["What's on the family list?", 'list The family'], ['Who has the car papers?', 'ask: Car papers'], ['Where are the car papers', 'ask: Car papers'],
    ['family ko batao ki school band hai', 'add The family: known School band hai'], ['family ki list mein doodh daalo', 'add The family: task Doodh'],
  ] as const) assert.equal(said(s), is, s);
});
test('one group in all is "our", a group of two is meant by the other one\'s name, and a name that two groups have is asked', () => {
  assert.equal(said('Add milk to our list', [FAMILY]), 'add The family: task Milk'); assert.equal(said('Tell Arjun I am late', [CAKE]), 'add Birthday: known I am late'); assert.equal(said('Tell Arjun I am late', [FAMILY]), 'add? The family: known I am late', 'Kiran would read it too'); assert.equal(said('Tell the family I am late', [FAMILY, { ...CAKE, name: 'Family' }]), 'add? The family/Family: known I am late'); assert.equal(said('Tell home I am late', [{ ...FAMILY, called: 'home' }, CAKE]), 'add The family: known I am late');
});
test('everything else goes its usual way, and without a shelf all of it does', () => {
  for (const s of ['Add milk to my list', 'Add milk to the list', 'Buy milk', 'Tell Arjun about the party', 'Tell Asha I am late', 'Tell me what I have today', 'Remind me to tell Arjun about the bins', "I'll take the car", 'I bought milk for 40', 'I got bread', 'Who has the boat?', 'Take Metformin every day at 8 pm', 'What do I have today?', 'undo', 'Is it ok to share a flat with Arjun?', 'milk', '', '?'.repeat(500)]) assert.equal(said(s), '', s);
  for (const s of ['Add milk to our list', 'Tell the family that dinner is at eight', 'Who has the car papers?']) { assert.equal(said(s, []), ''); assert.equal(said(s, [{ ...FAMILY, over: 'out' }]), ''); }
});
test('what is about a body, about money or a secret is not for others, and a long sentence is read at once', () => {
  for (const s of ['Metformin is in the drawer', 'I take Metformin at 8', 'I take Xyzol every morning', 'my tablet is in the drawer', 'the rent is ₹20,000', 'my salary came', 'my sugar was 142', 'card 4111 1111 1111 1111']) assert.equal(mayGo(s), false, s); assert.equal(mayGo('Bring Zyx', [{ name: 'Zyx' }]), false); for (const s of ['The school is shut on Friday', 'Buy two litres of milk', 'The plumber comes at 9']) assert.equal(mayGo(s), true, s);
  for (const w of ['tell ', 'add ', 'to ', 'the family ', ' ', 'and ', ', ', 'family ko ', 'take ', 'milk ']) { const from = own(); shelfSaid(`Tell the family ${w.repeat(Math.floor(1100 / w.length))}`, [FAMILY, CAKE]); mayGo(w.repeat(Math.floor(1100 / w.length))); assert.ok(own() - from < 1000, w); }
});

test('"Ask Kiran to take the milk": one person, a thing that stands there or a new one, and never a guess in which group', () => {
  for (const [s, is] of [
    ['Ask Kiran to take the milk', 'ask Kiran in The family, Milk: Take the milk'], ['Ask Arjun to order the cake', 'ask Arjun in Birthday, Order the cake: Order the cake'], ['Please ask Arjun if he can get milk', 'ask Arjun in The family, Milk: Get milk'], ['Kiran ko bolo milk le aaye', 'ask Kiran in The family, Milk: Milk le aaye'],
    ['Ask Kiran to call the school', 'ask? Kiran in The family: Call the school'], ['Ask Arjun to book the hall', 'ask? Arjun in The family/Arjun in Birthday: Book the hall'],
    // Nobody in a group is called so, or nobody is asked for anything: it goes its usual way.
    ['Ask Neha to take the milk', ''], ['Ask the doctor about the milk', ''], ['Ask Kiran about the milk', ''], ['Did I ask Kiran to take the milk?', ''], ['Ask me to take the milk', ''],
  ] as const) assert.equal(said(s), is, s);
  assert.equal(said('Ask Arjun to book the hall', [CAKE]), 'ask Arjun in Birthday: Book the hall', 'a group of two is the two');
  const two = { ...FAMILY, people: [...FAMILY.people, { id: 'who:other', name: 'Kiran' }] }; assert.equal(said('Ask Kiran to take the milk', [two]), '', 'two of that name in one group: nobody is guessed');
});
