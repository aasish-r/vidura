// What the model says of others, laid beside the groups there are (docs/decisions/212, 228). The group is found here and never by the model, and what names none is done as it stands, so the second list matters as much as the first.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { own } from '../../../tools/safe/own-time.ts';
import type { Done, ToOthers } from '../src/acting.ts';
import type { SharedWith } from '../src/hands.ts';
import { forGroups, mayGo } from '../src/shelf-said.ts';
import { called as calledSo } from '../src/shelf-whom.ts';

const thing = (id: string, name: string, o: object = {}) => ({ id, role: 'task' as const, name, done: false, made: '2026-12-26T09:00', ...o }), me = { id: 'who:me', name: 'Meera', me: true };
const FAMILY: SharedWith = { id: 'a', name: 'The family', people: [me, { id: 'who:arjun', name: 'Arjun' }, { id: 'who:kiran', name: 'Kiran' }], items: [thing('1', 'Milk'), thing('2', 'Car papers', { role: 'known', text: 'In the blue folder' }), thing('4', 'Bread', { done: true })] }, CAKE: SharedWith = { id: 'b', name: 'Birthday', people: [me, { id: 'who:arjun', name: 'Arjun' }], items: [thing('3', 'Order the cake')] };
/** `P1` is Kiran, as a person on record goes under a sign. Every word counts as said, but for those that begin with a star. */
const is = (a: Partial<Done>, all = [FAMILY, CAKE]): string => {
  const d = forGroups({ do: 'task', what: 'x', ...a }, all, { text: '', name: (x) => (x === 'P1' ? 'Kiran' : x), stands: (x) => x[0] !== '*' }); if (!d) return ''; if (d.do === 'call') return `call ${d.on.name} ${d.as}`; if (d.do === 'list') return `list ${d.on.map((x) => x.name).join('/')}`; if (d.do === 'askone') return `ask${d.sure ? '' : '?'} ${d.ways.map((x) => `${x.name} in ${x.on.name}${x.thing ? `, ${x.thing.name}` : ''}`).join('/')}: ${d.what}`; if (d.do === 'stays') return 'stays'; if (d.do === 'who') return `who is ${d.name}: ${d.of.map((x) => `${x.thing.name} in ${x.on.name}`).join('|')}`;
  if (d.do === 'whois') return `who is ${d.name}? ${d.what}${d.among ? `, of ${d.among.length}` : ''}`;
  return 'on' in d ? `${d.do}${d.on.sure ? '' : '?'} ${d.on.all.map((x) => x.name).join('/')}: ${'things' in d ? `${d.role} ${d.things.join('|')}` : d.what}` : `${'how' in d ? d.how : d.do}: ${d.of.map((x) => x.thing.name).join('|')}`;
}, to = (how: ToOthers['how'], things: string | string[], more: Partial<ToOthers> = {}): Partial<Done> => ({ shared: { how, things: [things].flat(), ...more } });

test('what says with whom, or names what stands there, is about the group', () => {
  for (const [a, want] of [
    [to('put', ['Milk', 'eggs'], { with: 'family' }), 'add The family: task Milk|Eggs'], [to('put', 'Candles', { with: 'our' }), 'add? The family/Birthday: task Candles'], [to('put', 'Cake', { with: 'birthday' }), 'add Birthday: task Cake'], [to('tell', 'Dinner is at eight', { with: 'everyone' }), 'add? The family/Birthday: known Dinner is at eight'],
    [to('tell', 'I am late', { with: 'P1' }), 'add? The family: known I am late'], [to('call', 'home', { with: 'The family' }), 'call The family home'], [to('copy', 'The plumber', { with: 'family' }), 'share The family: The plumber'], [to('take', 'Milk'), 'take: Milk'], [to('give', 'the milk'), 'give: Milk'], [to('done', 'Milk'), 'done: Milk'],
    [{ do: 'ask_records', kind: 'open', ...to('list', [], { with: 'family' }) }, 'list The family'], [{ do: 'ask_records', kind: 'open', what: 'Car papers' }, 'ask: Car papers'], [{ do: 'ask_words', what: 'The papers of the car' }, 'ask: Car papers'], [{ do: 'ask_known', what: 'Car papers', who: 'family' }, 'ask: Car papers'],
  ] as [Partial<Done>, string][]) assert.equal(is(a), want, JSON.stringify(a));
});
test('one group in all is "our", a group of two is meant by the other one\'s name, and a name that two groups have is asked', () => {
  const late = (w: string) => to('tell', 'I am late', { with: w }); assert.equal(is(to('put', 'Milk', { with: 'our' }), [FAMILY]), 'add The family: task Milk'); assert.equal(is(late('Arjun'), [CAKE]), 'add Birthday: known I am late'); assert.equal(is(late('Arjun'), [FAMILY]), 'add? The family: known I am late', 'Kiran would read it too'); assert.equal(is(late('family'), [FAMILY, { ...CAKE, name: 'Family' }]), 'add? The family/Family: known I am late'); assert.equal(is(late('home'), [{ ...FAMILY, called: 'home' }, CAKE]), 'add The family: known I am late');
});
test('everything else is done as it stands, and without a group all of it is', () => {
  for (const a of [{}, to('put', 'Milk'), to('put', 'Milk', { with: '*family' }), to('put', [], { with: 'our' }), to('tell', 'I am late', { with: 'Asha' }), to('take', 'The car'), to('done', 'Bread'), to('done', ['Milk', 'Car papers']), to('list', 'Milk', { with: 'our' }), { do: 'ask_records', kind: 'open', what: 'The boat' }, { do: 'ask_records', kind: 'day', what: 'Milk' }, { do: 'ask_records', kind: 'when', id: 'T1', what: 'Milk' }, { do: 'ask_records', kind: 'spent', what: 'Milk' }, { do: 'choice', what: 'Milk', ...to('done', 'Milk') }, { do: 'spend', what: 'Milk', sum: '40', ...to('done', 'Milk') }, { do: 'done', medicine: 'yes', name: 'Milk', ...to('done', 'Milk') }] as Partial<Done>[]) assert.equal(is(a), '', JSON.stringify(a));
  for (const a of [to('put', 'Milk', { with: 'our' }), { do: 'ask_records', what: 'Car papers' }] as Partial<Done>[]) { assert.equal(is(a, []), ''); }
});
test('a group is known with "group" or "list" behind its name, and one that is none of theirs is asked about, with nothing shared', () => {
  for (const w of ['family group', 'the family list', 'Family Group']) assert.equal(is(to('put', 'Milk', { with: w })), 'add The family: task Milk', w); for (const w of ['our group', 'our list']) assert.equal(is(to('put', 'Milk', { with: w }), [FAMILY]), 'add The family: task Milk', w);
  assert.equal(is(to('put', 'Milk', { with: 'office' })), 'add? The family/Birthday: task Milk'); assert.equal(is(to('put', 'Milk', { with: 'office' }), []), ''); assert.equal(is(to('tell', 'I am late', { with: 'office' })), '');
});
test('a thing for one person: whom the act names beside it, and not whom the thing names itself, the group, or oneself', () => {
  const whom = (a: Partial<Done>, text = '') => { const d = forGroups({ do: 'task', what: 'x', ...a }, [FAMILY, CAKE], { text, name: (x) => x, stands: (x) => x[0] !== '*' }); return d && 'whom' in d ? d.whom : undefined; }, put = to('put', 'Milk', { with: 'family' });
  for (const [a, want] of [[{ ...put, who: 'my sister' }, 'my sister'], [{ ...put, whose: 'Neha' }, 'Neha'], [to('put', 'Milk', { with: 'family', asks: 'sister' }), 'sister'], [put, undefined], [{ ...put, who: 'family' }, undefined], [{ ...put, who: 'me' }, undefined], [{ ...put, who: 'Meera' }, undefined], [{ ...put, who: '*sister' }, undefined], [{ ...to('put', 'Gift for Amma', { with: 'family' }), who: 'Amma' }, undefined]] as [Partial<Done>, string | undefined][]) assert.equal(whom(a), want, JSON.stringify(a));
  const ask = to('ask', 'Report', { asks: 'the doctor' }); assert.equal(whom(ask, 'Ask the family doctor about the report'), undefined, 'the family doctor is no group'); assert.equal(whom(to('ask', 'Milk', { asks: 'my sister' }), 'Add milk to family group for my sister'), 'my sister');
});
test('somebody is called as they were called, and nobody is "she" or "he" who was not called so', () => {
  for (const [name, want] of [['my sister', ['sister', 'your sister', 'She', 'her']], ['Sister', ['Sister', 'your sister', 'She', 'her']], ['my little brother', ['little brother', 'your little brother', 'He', 'him']], ["my sister's husband", ["sister's husband", "your sister's husband", 'He', 'him']], ['my cousin', ['cousin', 'your cousin', 'Your cousin', 'your cousin']], ['Neha', ['Neha', 'Neha', 'Neha', 'Neha']], ['neha', ['neha', 'neha', 'Neha', 'neha']], ['Amma', ['Amma', 'Amma', 'Amma', 'Amma']]] as const) { const c = calledSo(name); assert.deepEqual([c.as, c.who, c.they, c.whom], want, name); }
});
test('a medicine and a sum of money stay with their own act, and it is said that they did not go', () => {
  for (const a of [{ do: 'task', medicine: 'yes', name: 'Telma', ...to('tell', 'Telma at 8', { with: 'family' }) }, { do: 'task', medicine: 'unsure', ...to('put', 'Zorvex', { with: 'our' }) }, { do: 'note', sum: '20000', ...to('tell', 'The rent', { with: 'family' }) }, { do: 'task', medicine: 'yes', ...to('ask', 'Zorvex', { asks: 'Kiran' }) }] as Partial<Done>[]) assert.equal(is(a), 'stays', JSON.stringify(a)); assert.equal(is({ do: 'task', medicine: 'yes', name: 'Telma', ...to('tell', 'Telma at 8', { with: 'Asha' }) }), '');
});
test('what is about a body, about money or a secret is not for others, and a long text is read at once', () => {
  for (const s of ['Metformin is in the drawer', 'I take Metformin at 8', 'I take Xyzol every morning', 'my tablet is in the drawer', 'the rent is ₹20,000', 'my salary came', 'my sugar was 142', 'card 4111 1111 1111 1111']) assert.equal(mayGo(s), false, s); assert.equal(mayGo('Bring Zyx', [{ name: 'Zyx' }]), false); for (const s of ['The school is shut on Friday', 'Buy two litres of milk', 'The plumber comes at 9']) assert.equal(mayGo(s), true, s);
  for (const w of ['to ', 'the family ', ' ', 'and ', ', ', 'take ', 'milk ']) { const long = w.repeat(Math.floor(1100 / w.length)), from = own(); is(to('tell', long, { with: long })); is(to('put', Array(30).fill(long), { with: 'our' })); mayGo(long); assert.ok(own() - from < 1000, w); }
});
test('"Ask Kiran to take the milk": one person, a thing that stands there or a new one, and never a guess in which group', () => {
  const ask = (who: string, what: string) => to('ask', what, { asks: who });
  for (const [a, want] of [
    [ask('Kiran', 'Milk'), 'ask Kiran in The family, Milk: Milk'], [ask('P1', 'Milk'), 'ask Kiran in The family, Milk: Milk'], [ask('Arjun', 'Order the cake'), 'ask Arjun in Birthday, Order the cake: Order the cake'], [ask('Kiran', 'Call the school'), 'ask Kiran in The family: Call the school'], [ask('Arjun', 'Book the hall'), 'ask? Arjun in The family/Arjun in Birthday: Book the hall'],
    // Nobody in a group is called so, as far as the phone knows: who that is is asked (the owner, 2 January 2027: "Vidura should have asked me who is Amma").
    [ask('Neha', 'Bread'), 'who is Neha? Bread'], [ask('my sister', 'Call the school'), 'who is sister? Call the school'], [ask('Amma', 'Prepare tea'), 'who is Amma? Prepare tea'],
    // Nobody said the name, it is an office and no person of theirs, or it is oneself: it is a task of one's own.
    [ask('family doctor', 'Report'), ''], [ask('the doctor', 'Call about the report'), ''], [ask('*Kiran', 'Milk'), ''], [ask('Meera', 'Milk'), ''], [to('ask', 'Milk'), ''],
  ] as [Partial<Done>, string][]) assert.equal(is(a), want, JSON.stringify(a));
  // Until 31 December this became a task "Milk sister" of one's own: the thing stands in the group, and nobody there is called so. Who is meant is asked, once.
  for (const [a, want] of [[ask('sister', 'Milk'), 'who is sister: Milk in The family'], [ask('my sister', 'the milk'), 'who is sister: Milk in The family'], [ask('Neha', 'Milk'), 'who is Neha: Milk in The family']] as [Partial<Done>, string][]) assert.equal(is(a), want, JSON.stringify(a));
  const hers = { ...FAMILY, people: [me, { id: 'who:arjun', name: 'Arjun' }, { id: 'who:kiran', name: 'sister', own: 'Kiran' }] }; for (const w of ['sister', 'my sister', 'Kiran']) assert.equal(is(ask(w, 'Milk'), [hers]), 'ask sister in The family, Milk: Milk', w);
  assert.equal(is(ask('Arjun', 'Book the hall'), [CAKE]), 'ask Arjun in Birthday: Book the hall', 'a group of two is the two');
  const two = { ...FAMILY, people: [...FAMILY.people, { id: 'who:other', name: 'Kiran' }] }; assert.equal(is(ask('Kiran', 'Milk'), [two]), '', 'two of that name in one group: nobody is guessed'); assert.equal(is(ask('Kiran', 'Call the school'), [two]), 'who is Kiran? Call the school, of 2');
  // Once it was said who Amma is, every word for her leads there, and somebody else who goes by Amma in another group is not her.
  const amma = (o: object = {}) => ({ id: 'who:divya', name: 'Amma', own: 'Divya', calls: ['amma', 'mother', 'mom', 'divya'], ...o }), home = { ...FAMILY, people: [me, amma()] }, flat = { ...CAKE, name: 'Flat', people: [me, { id: 'who:x', name: 'Amma' }] };
  for (const w of ['Amma', 'mom', 'my mother', 'Divya']) assert.equal(is(ask(w, 'Prepare tea'), [home, flat]), 'ask Amma in The family: Prepare tea', w);
  assert.equal(is(ask('mom', 'Prepare tea'), [home, { ...flat, people: [me, { id: 'who:y', name: 'Divya' }] }]), 'ask? Amma in The family/Divya in Flat: Prepare tea', 'she may be in both, so it is asked where');
  const no = (g: SharedWith, is_: 'none' | 'yet') => ({ ...g, unmet: [{ name: 'Neha', is: is_ }] }); assert.equal(is(ask('Neha', 'Call the school'), [no(FAMILY, 'none'), no(CAKE, 'none')]), '', 'nobody here: asked once'); assert.equal(is(ask('Neha', 'Call the school'), [no(FAMILY, 'yet'), CAKE]), 'add The family: task Call the school');
});
