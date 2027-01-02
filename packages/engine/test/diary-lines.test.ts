// A line for the diary: a sentence that somebody only wanted to say is a note with the tag Diary, in their own words (the owner, 2 January 2027). All the rest stays under "All you said", with "Try again" where Vidura could not use it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDiary } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { type Act, life, type Life, ms } from './acted.ts';
import { mind } from './hears.ts';

const AT = '2027-01-05T20:10', DAY = '2027-01-05', ROUGH = 'Today was rough, but dinner with Amma helped', diary = (what = 'Rough day'): Act => ({ do: 'words', kind: 'diary', what });
const notes = (l: Life, filter?: string) => l.e.once('notes', filter ? { filter } : {}), titles = async (l: Life, filter?: string) => (await notes(l, filter)).items.map((x) => x.title), said = async (l: Life, day = DAY) => (await l.e.once('words', { day })).rows, kept = (l: Life) => [...l.e.store.things('note')].filter((t) => isDiary(t));

test('a line for the diary is a note with the tag Diary, word for word, and can be found, changed, deleted and brought back', async () => {
  const l = await life(AT), t = await l.say(ROUGH, [diary()], { hard: true }); assert.deepEqual([t.state, t.line], ['done', 'Kept.'], 'a hard day is answered as gently as before');
  const [n] = kept(l); assert.deepEqual([n.text, n.tagWords], [ROUGH, ['Diary']]); assert.deepEqual(t.became.map((r) => [r.name, r.note, r.right, r.go]), [[ROUGH, 'Diary', 'in Notes', { to: 'note', id: n.id }]]);
  const all = await notes(l); assert.deepEqual(all.items.map((x) => [x.title, x.mark, x.day]), [[ROUGH, 'Diary', '5 Jan']]); assert.deepEqual(all.filters.map((f) => f.name), ['All', 'Diary']); assert.deepEqual(await titles(l, 'tag:diary'), [ROUGH]);
  const found = (await l.e.once('find', { words: 'rough' })).groups; assert.deepEqual(found.map((g) => [g.title, g.rows.length]), [['A note', 1]], 'it is found once, and not as a sentence beside the note');
  assert.ok((await l.e.run({ do: 'write', id: n.id, text: 'Today was rough. Dinner with Amma helped a lot.' })).ok); assert.match(kept(l)[0].text!, /helped a lot/); assert.deepEqual(kept(l)[0].tagWords, ['Diary']);
  // All that the sentence became is the note, so it goes with it, and one Undo brings both back.
  const d = await l.e.run({ do: 'delete', id: n.id }); assert.ok(d.ok); assert.deepEqual(await titles(l), []); assert.deepEqual(await said(l), []); await l.undo(d); assert.equal((await titles(l)).length, 1); assert.equal((await said(l)).length, 1);
});
test('only what the AI calls a line for the diary becomes one: a remark, something not understood and a question do not', async () => {
  const l = await life(AT);
  await l.say('Not now, leave it as it is', [{ do: 'words', what: 'Not now' }]); await l.say('The blue one or whatever', [diary()], { sure: false, ask: 'Which blue one?' }); await l.say('Lovely evening, paid something', [diary('Lovely evening'), { do: 'spend', what: 'Something' }]); await l.say('Kal bahut accha din tha', [{ do: 'foreign' }]); await l.say('Mumble mumble', []);
  assert.deepEqual(kept(l), []); assert.deepEqual(await titles(l), []); assert.equal((await said(l)).length, 5, 'all of it is under All you said'); assert.deepEqual((await notes(l)).filters, []);
});
test('beside something else in the sentence the note is the part that was only said, letter for letter', async () => {
  const l = await life(AT); await l.say('Paid 600 for dinner with Amma. It was a LOVELY evening! Call Kiran tomorrow', [{ do: 'spend', what: 'Dinner', sum: '600' }, diary('It was a lovely evening'), { do: 'task', what: 'Call Kiran', day: '2027-01-06' }]);
  assert.deepEqual(kept(l).map((n) => n.text), ['It was a LOVELY evening!']);
  const d = await l.e.run({ do: 'delete', id: kept(l)[0].id }); assert.match(d.line!, /still stands among your words/); assert.ok(d.too, 'the sentence made more than the note: it stays, and can go with one more tap'); assert.equal((await said(l)).length, 1);
});
test('what is said while the page for somebody in danger is open is no note and stands in no list', async () => {
  const l = await life(AT), t = await l.say('I do not want to wake up any more', [{ do: 'care' }]); assert.equal(t.state, 'care');
  await l.on({ to: 'turn', id: t.id }, 'I am so tired of all this', [diary()]); await l.on({ to: 'care' }, 'Nobody would miss me', [diary()]); assert.deepEqual(kept(l), []); assert.deepEqual(await titles(l), []); assert.deepEqual(await said(l), []);
});
test('said without a connection, it stands in the diary on the day on which it was said', async () => {
  let now = ms(AT); const m = mind(), e = createEngine({ clock: () => (now += 7), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: m.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  m.out('offline'); await e.say(ROUGH); await e.idle(); assert.equal((await e.once('notes', {})).items.length, 0); m.on(ROUGH, [diary()]); m.out(); now = ms('2027-01-06T09:00'); await e.run({ do: 'lookNow' }); await e.idle();
  assert.deepEqual((await e.once('notes', {})).items.map((x) => [x.title, x.day]), [[ROUGH, '5 Jan']]);
});
test('"Read my diary of last week" finds the notes and what was said before there were any, each once; about somebody it is found by the name', async () => {
  const l = await life('2026-12-29T21:00'); await l.say('Kiran laughed the whole evening', [{ do: 'words', what: 'Kiran laughed' }]); await l.say('Call Kiran', [{ do: 'task', what: 'Call Kiran' }]); l.to('2026-12-31T21:00'); await l.say('Kiran and I watched the rain', [diary()]); l.to(AT); await l.say(ROUGH, [diary()]);
  const names = (t: Awaited<ReturnType<Life['say']>>) => (t.lists ?? []).flatMap((x) => x.rows.map((r) => r.name.replace(/[“”]/g, ''))).sort();
  assert.deepEqual(names(await l.say('Read my diary of last week', [{ do: 'ask_words', kind: 'diary', day: '2026-12-28', until: '2027-01-03' }])), ['Kiran and I watched the rain', 'Kiran laughed the whole evening']);
  assert.deepEqual(names(await l.say('Read me my diary', [{ do: 'ask_words', kind: 'diary' }])), ['Kiran and I watched the rain', 'Kiran laughed the whole evening', ROUGH].sort());
  const about = names(await l.say('What did I say about Kiran?', [{ do: 'ask_words', what: 'Kiran' }])); for (const x of ['Kiran and I watched the rain', 'Kiran laughed the whole evening']) assert.equal(about.filter((y) => y === x).length, 1, x);
});
test('"Try again" stands beside what Vidura could not use, and beside nothing else; the old sentence is then read no more', async () => {
  const l = await life(AT); await l.say('Paid 600 for dinner', [{ do: 'spend', what: 'Dinner', sum: '600' }]); await l.say(ROUGH, [diary()]); await l.say('Kal bijli ka bill bharna hai', [{ do: 'foreign' }]); l.cut('offline'); const t = await l.say('Call the plumber tomorrow'); l.cut();
  const open = async () => (await said(l)).filter((r) => r.again).map((r) => r.name).sort(); assert.deepEqual(await open(), ['Call the plumber tomorrow', 'Kal bijli ka bill bharna hai']);
  l.to('2027-01-07T09:00'); assert.ok((await l.e.run({ do: 'sayAgain', id: t.id })).ok); await l.say('Call the plumber tomorrow', [{ do: 'task', what: 'Call the plumber', day: '2027-01-08' }]); await l.e.run({ do: 'lookNow' }); await l.e.idle();
  assert.equal(l.things('task').length, 1, 'it is there once'); assert.deepEqual(l.haps().filter((h) => h.state === 'planned').map((h) => h.when.day), ['2027-01-08'], 'tomorrow is the day after it was said again'); assert.deepEqual(await open(), ['Kal bijli ka bill bharna hai']); assert.equal((await said(l)).length, 4, 'nothing is deleted'); assert.equal((await l.turn(t.id)).line, 'You tried this one again.'); assert.equal((await l.e.run({ do: 'sayAgain', id: t.id })).ok, false);
});
test('nobody who said no to the AI is offered to try again, and older words are never made into notes', async () => {
  const l = await life(AT, { model: false }); await l.say('The plumber wants to be called back sometime'); assert.deepEqual((await said(l)).map((r) => r.again), [undefined]); await l.e.run({ do: 'lookNow' }); assert.deepEqual(await titles(l), []);
});
