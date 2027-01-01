// What Vidura knows, as the person sees it (docs/decisions/260): the list under Memory, one of them opened, a person's page, and the tags that lead there. Each test begins on an empty app, and what is on record was said or tapped.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT, type Id, linksOf, memories, type Rec, type Thing } from '@vidura/core';
import { type Act, life, type Life } from './acted.ts';
import { town } from './town.ts';

const TEN = '2027-03-04T10:00', list = (l: Life, filter = 'tag:memory') => l.e.once('notes', { filter }), rows = async (l: Life, filter?: string) => ((await list(l, filter)).memories?.rows ?? []).map((r) => r.name), page = (l: Life, id: Id) => l.e.once('note', { id });
const tell = (l: Life, words: string, what: string, whose?: string) => l.say(words, [{ do: whose && /allerg|must not/i.test(words) ? 'avoid' : 'remember', what, ...(whose ? { whose, who: whose } : {}) } as Act]);
const named = (l: Life, name: string): Thing => [...l.e.store.things()].find((t) => t.name === name && t.state !== 'dropped')!, know = (l: Life, re: RegExp): Thing => memories(l.e.store).find((t) => re.test(t.name) && t.state !== 'dropped')!;
const put = (l: Life, recs: object[]) => { const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, recs.map((r) => ({ by: me, via: 'said', made: TEN, ...r }) as Rec))); };
const warned = async (l: Life, who: string) => (await l.say(`What is ${who} allergic to?`, [{ do: 'ask_known', what: 'allergic', whose: who }])).line ?? '';

test('told, it stands under Memory with the day it was said and whom it is about, and the ordinary list only says how many there are', async () => {
  const l = await life(TEN); await tell(l, 'Amma would rather be called than messaged', 'Would rather be called than messaged', 'Amma'); await l.e.run({ do: 'write', text: 'Pots for the balcony' });
  const all = await l.e.once('notes', {}), v = await list(l), [r] = v.memories!.rows; assert.deepEqual(all.items.map((x) => x.title), ['Pots for the balcony']); assert.equal(all.kept!.name, '1 thing I remember'); assert.deepEqual(all.kept!.go, { to: 'notes', filter: 'tag:memory' }); assert.ok(all.filters.some((f) => f.name === 'Memory'));
  assert.equal(r.note, 'You said, today. Amma'); assert.equal(v.items.length, 0); const p = await page(l, r.id); assert.equal(p.memory!.source, 'You said, today:'); assert.deepEqual(p.memory!.from.map((x) => x.name), ['“Amma would rather be called than messaged”']); assert.equal(p.memory!.judge, undefined, 'what was said needs no approval');
});
test('a person has a page: what is known, their own notes with the tag, and what is coming; her name on a memory leads there', async () => {
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); await l.e.run({ do: 'write', text: 'Rasam, her way' }); const note = named(l, 'Rasam, her way'), amma = named(l, 'Amma'); assert.ok((await l.e.run({ do: 'tag', id: note.id, name: 'amma', on: true })).ok); assert.deepEqual(l.e.store.thing(note.id).linkWords, [amma.id]); assert.equal(l.e.store.thing(note.id).tagWords, undefined);
  put(l, [{ id: 'visit', act: 'do', about: amma.id, text: 'Physiotherapy', state: 'planned', effects: [], when: { day: '2027-03-11', start: '2027-03-11T17:00' } }]);
  const p = await l.e.once('person', { id: amma.id }); assert.equal(p.title, 'Amma'); assert.match(p.note, /Two notes carry this tag\./); assert.deepEqual([p.memories!.rows.map((r) => r.name), p.notes.map((r) => r.name), p.coming.map((r) => [r.name, r.note])], [['Likes lilies'], ['Rasam, her way'], [['Physiotherapy', '11 March, 17:00']]]);
  const tag = (await page(l, know(l, /lilies/).id)).tags!.find((t) => t.name === 'Amma')!; assert.deepEqual([tag.on, tag.fixed, tag.go], [true, true, { to: 'person', id: amma.id }]);
  // Under another name the tag is the same one.
  put(l, [{ ...l.e.store.thing(amma.id), name: 'Lakshmi' }]); assert.deepEqual((await page(l, note.id)).tags!.filter((t) => t.on).map((t) => t.name), ['Lakshmi']);
});
test('two Ashas: nothing is written until it is said which, and then the tag stays with that one', async () => {
  const l = await life(TEN); put(l, [{ id: 'a1', role: 'person', name: 'Asha', text: 'a friend' }, { id: 'a2', role: 'person', name: 'Asha', text: 'a cousin' }]); await l.e.run({ do: 'write', text: 'The folding shelf' }); const { id } = named(l, 'The folding shelf');
  const d = await l.e.run({ do: 'tag', id, name: 'Asha', on: true }); assert.equal(d.ok, false); assert.equal(d.line, 'Which Asha do you mean?'); assert.deepEqual(d.which, [{ id: 'a1', name: 'Asha', note: 'a friend' }, { id: 'a2', name: 'Asha', note: 'a cousin' }]); assert.equal(l.e.store.thing(id).linkWords, undefined); assert.equal(l.e.store.thing(id).tagWords, undefined);
  assert.ok((await l.e.run({ do: 'tag', id, name: 'Asha', on: true, of: 'a2' })).ok); assert.equal((await l.e.once('person', { id: 'a1' })).notes.length, 0); assert.equal((await l.e.once('person', { id: 'a2' })).notes.length, 1);
  await l.e.run({ do: 'tag', id, name: 'Asha', on: false, of: 'a2' }); assert.equal(l.e.store.thing(id).linkWords, undefined);
});
test('a plain word lists everything with it, a goal and a note open their own page, and each tag says where it leads', async () => {
  const l = await life(TEN); await l.say('I want to go to Goa', [{ do: 'goal', what: 'Goa trip' }]); await tell(l, 'The dentist said June', 'The dentist said June'); await l.e.run({ do: 'write', text: 'Questions for the dentist' }); const m = know(l, /June/), n = named(l, 'Questions for the dentist'), on = async (id: Id) => (await page(l, id)).tags!.filter((t) => t.on);
  for (const id of [m.id, n.id]) assert.ok((await l.e.run({ do: 'tag', id, name: 'Health', on: true })).ok); await l.e.run({ do: 'tag', id: m.id, name: 'Goa trip', on: true }); await l.e.run({ do: 'tag', id: m.id, name: 'Questions for the dentist', on: true, of: n.id });
  const h = await list(l, 'tag:health'); assert.deepEqual([h.items.map((x) => x.title), h.memories!.rows.map((r) => r.name)], [['Questions for the dentist'], ['The dentist said June']]); assert.deepEqual((await on(m.id)).map((t) => [t.name, t.go!.to]), [['Memory', 'notes'], ['Goa trip', 'goal'], ['Questions for the dentist', 'note'], ['Health', 'notes']]);
  assert.deepEqual((await l.e.once('goal', { id: named(l, 'Goa trip').id })).memories!.rows.map((r) => r.name), ['The dentist said June']);
});
test('rewritten, it is theirs: the old words are history, it says so, and one Undo brings them back', async () => {
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); const was = know(l, /lilies/), d = await l.e.run({ do: 'edit', id: was.id, set: { name: 'Likes marigolds' } }), now = know(l, /marigolds/); assert.ok(now.own); assert.equal((await list(l)).memories!.rows[0].note, 'You wrote, today. Amma');
  const p = await page(l, now.id); assert.match(p.memory!.foot, /These are your words\. I do not change them\./); assert.deepEqual(p.memory!.before.map((r) => r.name), ['Likes lilies']); assert.deepEqual(await rows(l, 'memory:ended'), ['Likes lilies']); assert.equal((await list(l)).more!.find((r) => r.id === 'ended')!.name, '1 ended');
  await l.undo(d); assert.deepEqual(await rows(l), ['Likes lilies']);
});
test('what Vidura concluded: it shows what it stands on, "Right" keeps it, "Wrong" ends it, and neither is offered for what was said', async () => {
  const l = await life(TEN); const a = await l.say('Not on a Thursday, let’s say Friday', [{ do: 'words' }]), b = await l.say('Told Divya another day', [{ do: 'words' }]), me = l.e.ctx().w.me, made = (id: Id) => put(l, [{ id, role: 'note', via: 'worked', by: 'vidura', about: me, tagWords: ['Memory'], name: 'You keep Thursday evenings free.', from: [a, b].map((x) => ({ id: x.id, as: 'said' })) }]); made('c1');
  const p = await page(l, 'c1'); assert.equal(p.memory!.source, 'I concluded this today from 2 things you said:'); assert.equal(p.memory!.from.length, 2); assert.ok(p.memory!.judge); assert.equal((await list(l)).memories!.rows[0].note, 'I concluded this from 2 things you said');
  assert.ok((await l.e.run({ do: 'memory', id: 'c1', how: 'right' })).ok); const q = await page(l, 'c1'); assert.equal(q.memory!.judge, undefined); assert.match(q.memory!.source, /and you said it is right/);
  made('c2'); const d = await l.e.run({ do: 'memory', id: 'c2', how: 'wrong' }); assert.equal(d.line, 'Noted. I will not use it again.'); assert.deepEqual(await rows(l), ['You keep Thursday evenings free.']); assert.equal(l.e.store.find('c2')!.state, 'dropped'); await l.undo(d); assert.equal((await rows(l)).length, 2);
});
test('"Don’t bring up": it is on no list but its own, in no answer, on no card, and an older version leaves it alone', async () => {
  const l = await life(TEN); await tell(l, 'Arjun’s interview went badly', 'The interview went badly', 'Arjun'); const m = know(l, /interview/); await l.e.run({ do: 'always', id: m.id, on: true }); const d = await l.e.run({ do: 'memory', id: m.id, how: 'quiet' }); assert.ok(d.ok); const q = l.e.store.thing(m.id); assert.deepEqual([q.quiet, q.format, q.always], [true, FORMAT, undefined]);
  assert.deepEqual(await rows(l), []); assert.deepEqual(await rows(l, 'memory:quiet'), ['The interview went badly']); assert.equal((await list(l)).more![0].name, '1 you asked me not to bring up'); assert.equal((await l.e.once('card', {})).rows.length, 0); const p = await l.e.once('person', { id: q.about! }); assert.equal(p.memories, undefined); assert.equal(p.more.length, 1);
  l.sent.length = 0; for (const a of [{ do: 'ask_known', what: 'interview', whose: 'Arjun' }, { do: 'ask_words', what: 'interview' }, { do: 'ask_known', whose: 'Arjun' }] as Act[]) { const t = await l.say('What do you know about Arjun?', [a]); assert.ok(!/interview went badly/i.test(JSON.stringify([t.lists, t.line])), JSON.stringify(t.lists)); }
  assert.ok(l.sent.length >= 3); assert.ok(!/interview went badly/i.test(JSON.stringify(l.sent)), 'nor the sentence that it came from'); assert.equal((await l.e.run({ do: 'always', id: m.id, on: true })).ok, false);
  await l.e.run({ do: 'memory', id: m.id, how: 'loud' }); assert.equal(l.e.store.thing(m.id).format, undefined); assert.deepEqual(await rows(l), ['The interview went badly']);
});
test('what is not to be brought up is never on the card, whatever another device had set, and goes along with no later sentence', async () => {
  const l = await life(TEN); await tell(l, 'Arjun’s interview went badly', 'The interview went badly', 'Arjun'); const m = know(l, /interview/); l.sent.length = 0; await l.say('Buy milk', [{ do: 'task', what: 'Buy milk' }]); assert.match(JSON.stringify(l.sent), /interview went badly/, 'the last half hour goes along');
  await l.e.run({ do: 'memory', id: m.id, how: 'quiet' }); l.sent.length = 0; await l.say('Buy bread', [{ do: 'task', what: 'Buy bread' }]); assert.ok(l.sent.length); assert.doesNotMatch(JSON.stringify(l.sent), /interview went badly/);
  // Put on the card on another device, before the two had met.
  put(l, [{ ...l.e.store.thing(m.id), always: true }]); assert.equal((await l.e.once('card', {})).rows.length, 0); l.sent.length = 0; await l.say('Should I go to the film tomorrow at 7 pm?', [{ do: 'choice', what: 'The film', kind: 'go', day: '2027-03-05', time: '19:00' }]); assert.ok(l.sent.some((x) => x.job === 'weigh'), 'a choice is weighed with what goes along'); await l.say('What did I say about Arjun?', [{ do: 'ask_words', what: 'Arjun' }]); assert.ok(l.sent.length >= 2); assert.doesNotMatch(JSON.stringify(l.sent), /interview went badly/);
});
test('what warns is never kept quiet and never ended by one tap; deleting it is asked about first, and only then it is silent, until an Undo', async () => {
  const l = await life(TEN); await tell(l, 'Amma is allergic to penicillin', 'Penicillin', 'Amma'); const m = know(l, /penicillin/i), p = await page(l, m.id); assert.equal(p.memory!.quiet, undefined, 'it is not offered'); assert.equal(p.del![0].ask, 'This warns of something somebody must not have. Delete it all the same?');
  for (const how of ['quiet', 'wrong'] as const) { const d = await l.e.run({ do: 'memory', id: m.id, how }); assert.equal(d.ok, false); assert.match(d.line!, /This warns/); } assert.equal((await l.e.run({ do: 'wrong', answer: m.id, id: m.id, how: 'untrue' })).ok, false); const bare = await l.e.run({ do: 'delete', id: m.id }); assert.equal(bare.ok, false); assert.match(bare.line!, /Delete it all the same\?/); assert.match(await warned(l, 'Amma'), /penicillin/i);
  const d = await l.e.run({ do: 'delete', id: p.del![0].id }); assert.ok(d.ok); assert.doesNotMatch(await warned(l, 'Amma'), /penicillin/i); await l.undo(d); assert.match(await warned(l, 'Amma'), /penicillin/i);
});
test('a warning in a note of their own is asked about as well, and in a memory that is kept quiet and then rewritten it is quiet no more', async () => {
  const l = await life(TEN); await l.e.run({ do: 'write', text: 'Asha is allergic to cashews' }); const n = named(l, 'Asha is allergic to cashews'); assert.ok((await page(l, n.id)).del![0].ask); assert.equal((await l.e.run({ do: 'delete', id: n.id })).ok, false);
  await tell(l, 'Arjun dislikes cashews', 'Dislikes cashews', 'Arjun'); await l.e.run({ do: 'memory', id: know(l, /Dislikes/).id, how: 'quiet' }); await l.e.run({ do: 'edit', id: know(l, /Dislikes/).id, set: { name: 'Allergic to cashews' } }); const now = know(l, /^Allergic/); assert.deepEqual([now.quiet, now.format], [undefined, undefined]); assert.match(await warned(l, 'Arjun'), /cashews/i);
});
test('deleted like a note: at once, with Undo; the sentence stays and can go too', async () => {
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); const m = know(l, /lilies/), d = await l.e.run({ do: 'delete', id: m.id }); assert.ok(d.ok && d.change); assert.deepEqual(await rows(l), []); assert.ok([...l.e.store.haps()].some((h) => h.text === 'Amma likes lilies'), 'their own words stay'); assert.ok(d.too); await l.undo(d); assert.deepEqual(await rows(l), ['Likes lilies']);
});
test('a note of their own with the tag Memory stays among their notes, and the page says it may be used; off again, it is private', async () => {
  const l = await life(TEN); await l.e.run({ do: 'write', text: 'I sleep badly after coffee' }); const n = named(l, 'I sleep badly after coffee'); await l.e.run({ do: 'tag', id: n.id, name: 'memory', on: true }); assert.deepEqual(l.e.store.thing(n.id).tagWords, ['Memory']); assert.ok((await l.e.once('notes', {})).items.some((x) => x.id === n.id)); assert.deepEqual(await rows(l), ['I sleep badly after coffee']);
  await l.e.run({ do: 'tag', id: n.id, name: 'Memory', on: false }); assert.deepEqual(await rows(l), []);
});
test('said on her page: "She" is her, and "I" is still oneself', async () => {
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); const amma = named(l, 'Amma'), here = { to: 'person' as const, id: amma.id };
  await l.on(here, 'She is up by five', [{ do: 'remember', what: 'She is up by five' }]); await l.on(here, 'I have a key to the house', [{ do: 'remember', what: 'I have a key to the house' }]); assert.equal(know(l, /up by five/).about, amma.id); assert.equal(know(l, /key to/).about, l.e.ctx().w.me);
});
test('said on the page of a memory, it is read and not written down as a note, and a picture handed over there becomes a note of its own', async () => {
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); const m = know(l, /lilies/), here = { to: 'note' as const, id: m.id }; await l.on(here, 'Amma likes marigolds', [{ do: 'remember', what: 'Likes marigolds', who: 'Amma' } as Act]); assert.ok(know(l, /marigolds/)); assert.equal(l.e.store.thing(m.id).name, 'Likes lilies'); assert.equal((await l.e.once('notes', {})).items.length, 0);
  const d = await l.e.run({ do: 'file', name: 'Lilies.png', type: 'image/png', bytes: new Uint8Array([137, 80, 78, 71]), here }); assert.ok(d.ok); assert.notDeepEqual(d.go, here); assert.equal((await l.e.once('notes', {})).items.length, 1);
});
test('two devices put a person on one task apart: both stand, and one that is taken off stays off', async () => {
  const t = await town(); await t.link(); await t.say(0, 'Mend the gate', { do: 'task', what: 'Mend the gate' }); await t.say(0, 'Asha is kind', { do: 'remember', what: 'Is kind', who: 'Asha' }); await t.say(0, 'Divya is kind', { do: 'remember', what: 'Is kind', who: 'Divya' }); await t.meet(); const [a, b] = t.e, gate = (e: typeof a) => e.store.things('task').find((x) => x.name === 'Mend the gate')!, on = (e: typeof a) => linksOf(e.store, gate(e)).map((x) => x.name).sort();
  t.cut(); await a.run({ do: 'tag', id: gate(a).id, name: 'Asha', on: true }); await b.run({ do: 'tag', id: gate(b).id, name: 'Divya', on: true }); await t.meet(); await t.meet(); for (const e of t.e) assert.deepEqual(on(e), ['Asha', 'Divya']);
  await a.run({ do: 'tag', id: gate(a).id, name: 'Asha', on: false }); await t.meet(); await t.meet(); for (const e of t.e) assert.deepEqual(on(e), ['Divya']); t.stop();
});
test('a note of their own that was kept quiet and is rewritten into an allergy is quiet no more, and its page offers no such thing', async () => {
  const l = await life(TEN); await l.e.run({ do: 'write', text: 'Asha dislikes cashews' }); const { id } = named(l, 'Asha dislikes cashews'); await l.e.run({ do: 'tag', id, name: 'Memory', on: true }); assert.ok((await l.e.run({ do: 'memory', id, how: 'quiet' })).ok); assert.equal((await rows(l)).length, 0);
  await l.e.run({ do: 'edit', id, set: { name: 'Asha is allergic to cashews', text: 'Asha is allergic to cashews' } }); const t = l.e.store.thing(id); assert.equal(t.quiet, undefined); assert.equal(t.format, undefined, 'an older version reads it'); assert.deepEqual(await rows(l), ['Asha is allergic to cashews']);
});
test('what may be a warning, in words the lists do not know for sure, is asked about before it goes and is not ended by one tap', async () => {
  for (const words of ['Penicillin makes her throat swell', 'Peanuts could kill her', 'Aspirin is dangerous for her', 'Came out in a rash after Augmentin', 'Doctor said no ibuprofen with her kidneys']) {
    const l = await life(TEN); await tell(l, `Amma: ${words}`, words, 'Amma'); const m = know(l, new RegExp(words)); assert.equal((await l.e.run({ do: 'memory', id: m.id, how: 'wrong' })).ok, false, words); assert.equal((await l.e.run({ do: 'delete', id: m.id })).ok, false, words); assert.notEqual(l.e.store.thing(m.id).state, 'dropped'); assert.ok((await page(l, m.id)).del![0].ask, words);
  }
  const l = await life(TEN); await tell(l, 'Amma likes lilies', 'Likes lilies', 'Amma'); assert.ok((await l.e.run({ do: 'delete', id: know(l, /lilies/).id })).ok, 'and an ordinary one goes at once');
});
test('"Don’t bring up" holds for what another device wrote in its place meanwhile, and "You may" lifts it from all of them', async () => {
  const l = await life(TEN); await tell(l, 'Amma was very unhappy in June', 'Was very unhappy in June', 'Amma'); const m = know(l, /June/); await l.e.run({ do: 'memory', id: m.id, how: 'quiet' });
  // Rewritten there, before it had heard: the old line is ended, still with its mark, and the new one has none.
  const { quiet: _, format: __, ...loud } = l.e.store.thing(m.id); put(l, [{ ...l.e.store.thing(m.id), state: 'dropped' }, { ...loud, id: 'anew', name: 'Was very unhappy last June', text: 'Was very unhappy last June', from: [], replaces: m.id, own: true }]);
  assert.deepEqual(await rows(l), []); assert.deepEqual(await rows(l, 'memory:quiet'), ['Was very unhappy last June']); l.sent.length = 0; await l.say('What did I say about Amma?', [{ do: 'ask_words', what: 'Amma' }]); assert.doesNotMatch(JSON.stringify(l.sent), /unhappy/);
  assert.ok((await l.e.run({ do: 'memory', id: 'anew', how: 'loud' })).ok); assert.deepEqual(await rows(l), ['Was very unhappy last June']);
});
test('deleted while it was not to be brought up, the sentence behind it is not brought up either, and Undo puts both back', async () => {
  const l = await life(TEN); await tell(l, 'Amma was very unhappy in June', 'Was very unhappy in June', 'Amma'); const m = know(l, /June/), ask = async () => { l.sent.length = 0; await l.say('What did I say about Amma?', [{ do: 'ask_words', what: 'Amma' }]); return JSON.stringify(l.sent); }; l.to('12:00'); assert.match(await ask(), /unhappy/, 'before, it is found');
  await l.e.run({ do: 'memory', id: m.id, how: 'quiet' }); const d = await l.e.run({ do: 'delete', id: m.id }); assert.ok(d.ok); l.to('14:00'); assert.doesNotMatch(await ask(), /unhappy/); assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(await rows(l, 'memory:quiet'), ['Was very unhappy in June']);
});
