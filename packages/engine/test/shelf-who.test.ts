// "Ask Amma to prepare tea" (the owner, 2 January 2027): who Amma is in the group is asked once and remembered, and the task goes to the group that both share. Whole engines, real keys, the server in memory.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Done } from '../../assistant/src/acting.ts';
import type { Out } from '../src/api.ts';
import { BASE, items, type Person, Town } from './shelf-town.ts';

/** As the instructions say: a task for somebody is the ordinary act, and `shared` beside it. */
const asks = (who: string, thing = 'Prepare tea', more: Partial<Done> = {}): Partial<Done>[] => [{ do: 'task', what: `Ask ${who} to ${thing.toLowerCase()}`, who, ...more, shared: { how: 'ask', asks: who, things: [thing] } }];
const tasks = (d: Person) => [...d.e.store.things('task')].filter((x) => !x.gone).map((x) => x.name), people = (d: Person) => d.e.store.things('person').filter((x) => !x.gone && x.id !== d.e.ctx().w.me);
const comes = async (t: Town, host: Person, guest: Person, sid: string, name: string) => { const { link, meeting } = await (await host.e.shelves())!.invite(sid, BASE), [a, b] = await Promise.all([meeting, (await guest.e.shelves())!.join(link, name)]); await Promise.all([a.yes(), b.yes()]); await t.round(host, guest); };
/** Meera and her mother, who is called Divya in the group. `mother`: Meera's records know an Amma already. */
async function home(mother = true) {
  const t = new Town(), meera = await t.person(), divya = await t.person(), sid = await (await meera.e.shelves())!.make('Family', 'Meera'); await comes(t, meera, divya, sid, 'Divya'); const me = meera.e.ctx().w.me;
  if (mother) meera.e.change(() => meera.e.store.commit(me, [{ id: 'amma', role: 'person', name: 'Amma', text: 'mother', by: me, via: 'said' } as never]));
  const say = (text: string, acts: Partial<Done>[], ...signed: string[]) => { for (const x of [text, ...signed]) t.acts[x] = acts; return t.say(meera, text); }, tap = async (a: Awaited<ReturnType<typeof say>>, label: string) => { const o = a.question?.options.find((x) => x.label === label); assert.ok(o, `${label} in ${JSON.stringify(a.question?.options.map((x) => x.label))}`); return meera.e.run({ do: 'choose', turn: a.id, key: o.key }); };
  const asked = async () => (await divya.e.shelves())!.all().flatMap((g) => g.items.filter((i) => i.asked?.me).map((i) => `${i.name} in ${g.name}`)); return { t, meera, divya, sid, say, tap, asked };
}

test('the owner\'s three sentences: who Amma is is asked once, the tea goes to the family on her name, and every word for her leads there', async () => {
  const { t, meera, divya, say, tap, asked } = await home();
  let a = await say('Create a task to mom to prepare tea', asks('P1')); assert.equal(a.state, 'asking'); assert.equal(a.question!.text, 'Who is Amma? “Prepare tea” waits for your answer.'); assert.deepEqual(a.question!.options.map((o) => o.label), ['Divya', 'Amma is not in a group yet', 'Nobody here']); assert.deepEqual([tasks(meera), await items(meera)], [[], []], 'nothing before the answer');
  const d = await tap(a, 'Divya'); assert.equal(d.line, 'Prepare tea: in Family now, Amma is asked. I know Divya as “Amma” now. Only you do.'); await t.round(meera, divya); assert.deepEqual(await asked(), ['Prepare tea in Family']); assert.deepEqual(tasks(meera), []);
  // Nothing lands on her own day or list: it stands in the group until she takes it.
  assert.deepEqual(tasks(divya), []); assert.equal([...divya.e.store.haps()].filter((h) => h.act === 'do').length, 0);
  // One person, and not two: the Amma who was on record is the one in the group.
  assert.deepEqual(people(meera).map((p) => [p.id, p.name]), [['amma', 'Amma']]);
  let n = 1; for (const [s, who, signed] of [['Ask Amma to buy milk', 'P1', 'Ask P1 to buy milk'], ['Ask Divya to buy bread', 'P1', 'Ask P1 to buy bread'], ['My mother should buy eggs', 'my mother'], ['task for mom: call the school', 'mom']] as const) { a = await say(s, asks(who, `Thing ${++n}`), ...(signed ? [signed] : [])); const q = a.question; if (q) { assert.match(q.text, /^“Thing \d”/); const r = await meera.e.run({ do: 'choose', turn: a.id, key: q.options[0].key }); assert.equal(r.line, `Thing ${n}: in Family now, Amma is asked.`, s); } else assert.equal(a.line, `Thing ${n}: in Family now, Amma is asked.`, s); }
  // And not for tasks alone: money that mom got is hers.
  a = await say('Lent mom 500', [{ do: 'lend', sum: '500', who: 'mom' }]); assert.match(a.line!, /Amma owes you/); assert.equal(people(meera).length, 1);
  // What she is called stays with Meera: nobody in the group sees it, and the AI hears no name.
  await t.round(meera, divya); assert.doesNotMatch(JSON.stringify([(await divya.e.shelves())!.all(), [...divya.e.store.things()]]), /Amma|mom\b/); for (const x of t.asked) assert.doesNotMatch(x, /Divya|Amma/);
});
test('Undo takes back both what was asked and who it is; it is seen and changed where the people of the group stand, and on the page of that person', async () => {
  const { t, meera, divya, sid, say, tap } = await home(false), one = async () => (await meera.e.shelves())!.all()[0].people.find((p) => !p.me)!;
  let a = await say('Ask Amma to prepare tea', asks('Amma')); let d = await tap(a, 'Divya'); assert.equal((await one()).name, 'Amma'); assert.ok((await meera.e.run({ do: 'undo', change: d.change! })).ok); assert.equal((await one()).name, 'Divya'); assert.equal((await one()).calls, undefined); assert.deepEqual([await items(meera), people(meera).length], [[], 0]);
  a = await say('Ask Amma to prepare tea!', asks('Amma')); assert.equal(a.state, 'asking', 'taken back, it is asked again'); d = await tap(a, 'Divya'); const [amma] = people(meera); assert.equal(amma.name, 'Amma');
  let page = await meera.e.once('person', { id: amma.id }) as Out<'person'>; assert.deepEqual(page.called, [{ group: sid, who: (await one()).id, title: 'Family', name: 'Divya', as: 'Amma' }]);
  assert.ok((await meera.e.run({ do: 'personName', group: sid, who: (await one()).id, as: 'Amma, Chintu' })).ok); page = await meera.e.once('person', { id: amma.id }) as Out<'person'>; assert.equal(page.called![0].as, 'Amma, Chintu');
  a = await say('Ask Chintu to buy milk', asks('P1', 'Milk'), 'Ask P1 to buy milk'); assert.equal(a.line, 'Milk: in Family now, Amma is asked.');
  assert.ok((await meera.e.run({ do: 'personName', group: sid, who: (await one()).id, as: '' })).ok); assert.equal((await one()).name, 'Divya'); assert.equal((await meera.e.once('person', { id: amma.id }) as Out<'person'>).called, undefined); a = await say('Ask Amma to buy rice', asks('P1', 'Rice'), 'Ask P1 to buy rice'); assert.equal(a.state, 'asking'); await t.round(meera, divya);
});
test('several groups with her: it is asked once which one, and not when the sentence or the page names it; who and where are one question', async () => {
  const { t, meera, divya, sid, say, tap, asked } = await home(), flat = await (await meera.e.shelves())!.make('Flat 402', 'Meera'); await comes(t, meera, divya, flat, 'Divya');
  let a = await say('Ask Amma to prepare tea', asks('P1'), 'Ask P1 to prepare tea'); assert.deepEqual(a.question!.options.map((o) => o.label), ['Divya (Family)', 'Divya (Flat 402)', 'Amma is not in Family yet', 'Amma is not in Flat 402 yet', 'Nobody here']); let d = await tap(a, 'Divya (Family)'); assert.match(d.line!, /^Prepare tea: in Family now, Amma is asked/); assert.ok(!(await meera.e.once('turn', { id: a.id }) as { question?: unknown }).question, 'no second question');
  a = await say('Ask Amma to buy milk', asks('P1', 'Milk'), 'Ask P1 to buy milk'); assert.equal(a.question!.text, '“Milk”: for which group? Nothing is shared until you choose.'); assert.deepEqual(a.question!.options.map((o) => o.label), ['Family', 'Flat 402', 'Only mine']); d = await tap(a, 'Flat 402'); assert.equal(d.line, 'Milk: in Flat 402 now, Amma is asked.'); assert.deepEqual((await meera.e.shelves())!.all().map((g) => g.people.find((p) => !p.me)!.name), ['Amma', 'Amma'], 'she is Amma there too from now on');
  a = await say('Ask mom on the family list to buy rice', asks('mom', 'Rice')); assert.equal(a.line, 'Rice: in Family now, Amma is asked.'); t.acts['Ask mom to buy eggs'] = asks('mom', 'Eggs'); a = await meera.e.say('Ask mom to buy eggs', { to: 'group', id: flat }); await meera.e.idle(); assert.match(a.line!, /^Eggs: in Flat 402 now/);
  await t.round(meera, divya); assert.deepEqual((await asked()).sort(), ['Eggs in Flat 402', 'Milk in Flat 402', 'Prepare tea in Family', 'Rice in Family']); assert.ok(sid);
});
test('she is not in a group yet: the thing waits in the group with the invite beside it, and is not asked about again; nobody here: it is one\'s own, and that is remembered too', async () => {
  const { meera, sid, say, tap } = await home(false); let a = await say('My sister should book the hall', asks('my sister', 'Book the hall')); assert.deepEqual([a.question!.text, a.question!.options.map((o) => o.label)], ['Who is your sister? “Book the hall” waits for your answer.', ['Divya', 'She is not in a group yet', 'Nobody here']]);
  let d = await tap(a, 'She is not in a group yet'); assert.equal(d.line, 'Book the hall: with Family now, for your sister. She is not in Family yet.'); a = await meera.e.once('turn', { id: a.id }) as typeof a; assert.deepEqual(a.leads, { go: { to: 'groupInvite', id: sid, turn: a.id }, label: 'Invite her' }); a = await say('My sister should buy candles', asks('my sister', 'Candles')); assert.equal(a.state, 'done'); assert.match(a.line!, /^Candles: with Family now, for your sister/); assert.equal(a.leads?.label, 'Invite her');
  a = await say('Ask Neha to fix the tap', asks('Neha', 'Fix the tap')); d = await tap(a, 'Nobody here'); assert.deepEqual(tasks(meera), ['Ask Neha to fix the tap']); a = await say('Ask Neha to come on Friday', asks('P1', 'Come on Friday'), 'Ask P1 to come on Friday'); assert.equal(a.question, undefined); assert.equal(tasks(meera).length, 2);
  // A slip: Undo takes back the task, and it is asked again.
  a = await say('Ask Kiran to fix the lamp', asks('Kiran', 'Fix the lamp')); d = await tap(a, 'Nobody here'); await meera.e.run({ do: 'undo', change: d.change! }); a = await say('Ask Kiran to fix the lamp.', asks('Kiran', 'Fix the lamp'), 'Ask P2 to fix the lamp.'); assert.equal(a.state, 'asking');
});
test('without a group it is a task of one\'s own, and that they could have a group is said once; a day goes along', async () => {
  const t = new Town(), meera = await t.person(); t.acts['Ask Amma to prepare tea'] = asks('Amma'); let a = await t.say(meera, 'Ask Amma to prepare tea'); assert.deepEqual(tasks(meera), ['Ask Amma to prepare tea']); assert.match(a.line!, /If you had a group together, Amma could see it there\.$/); assert.deepEqual(a.leads, { go: { to: 'groups' }, label: 'Make a group' });
  t.acts['Ask P1 to buy milk'] = asks('P1', 'Milk'); a = await t.say(meera, 'Ask Amma to buy milk'); assert.equal(a.leads, undefined); assert.doesNotMatch(a.line!, /group/);
  const h = await home(), day = { day: '2026-12-29' as const }; a = await h.say('Ask Divya to fetch Theo tomorrow', asks('Divya', 'Fetch Theo', day)); assert.match(a.line!, /^Fetch Theo, Tue 29: in Family now, Divya is asked\.$/); assert.equal((await h.meera.e.shelves())!.all()[0].items[0].day, '2026-12-29');
});
test('a friend who has the same name as the mother has in the group stays somebody else', async () => {
  const { meera, say, tap } = await home(), me = meera.e.ctx().w.me; meera.e.change(() => meera.e.store.commit(me, [{ id: 'friend', role: 'person', name: 'Divya', text: 'a friend', by: me, via: 'said' } as never])); const a = await say('Create a task to mom to prepare tea', asks('mom')); await tap(a, 'Divya');
  await say('Lent Divya 700', [{ do: 'lend', sum: '700', who: 'Divya' }], 'Lent P2 700'); assert.ok([...meera.e.store.things('line')].some((l) => l.about === 'friend') && ![...meera.e.store.things('line')].some((l) => l.about === 'amma')); assert.equal(people(meera).length, 2); assert.deepEqual(people(meera).find((p) => p.id === 'amma')!.callWords ?? [], ['mom']);
});
