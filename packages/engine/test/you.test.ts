// Notes, what is known, what an answer used, what leaves, and the way out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { canon, type Happening, isThing } from '@vidura/core';
import { IST, NOW } from '@vidura/core/demo';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { nodeSql } from './node-sql.ts';
import { forgetAll } from './twice.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** A model that reads every sentence the same way, and a list of what reached it. */
function model(...acts: Act[]) { const got: string[] = [], relay: Relay = async (job, input) => { got.push(JSON.stringify(input)); return job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; }; return { got, relay }; }
const notes = (e: Host) => e.store.things('note'), NOTES = { to: 'notes' } as const;

// ---- notes
test('what is written on Notes becomes a note as it stands, and no model sees it', async () => {
  const { got, relay } = model(A('spend', { what: 'dinner', amount: '600', day: 'today' })), e = demoEngine({ relay });
  for (const text of ['Dinner was 600 at the new place', 'Move the review to Saturday', 'Lunch 450', 'How tired I am of this week', 'What a day. Rain at six, and I walked home.', `A long page. ${'It rained and I read. '.repeat(120)}Was it worth it?`]) {
    const n = notes(e).length, t = await e.say(text, NOTES); assert.equal(t.line, 'Kept as a note.', text); assert.equal(notes(e).length, n + 1); const kept = notes(e).find((x) => x.id === t.became[0].id)!; assert.equal(kept.text, text); assert.equal(t.became.length, 1);
    await e.run({ do: 'undo', change: t.change! }); assert.equal(notes(e).length, n, 'one Undo takes the note away'); assert.equal((e.store.get(t.id) as Happening).text, text, 'the words stay');
  }
  await e.idle(); assert.deepEqual(got, []);
});
test('on Notes a question is still a question, an exact command a command, a sealed number is stopped, and a heavy word brings the page with the numbers', async () => {
  const { got, relay } = model(A('ask_words', { what: 'budget' })), e = demoEngine({ relay }), n = notes(e).length;
  assert.ok((await e.say('Which budget did we settle on for the trip?', NOTES)).lists); assert.ok(got.length > 0); const asked = got.length;
  assert.deepEqual((await e.say('What do you know about me?', NOTES)).go, { to: 'known' }); const pan = await e.say('My PAN is AAAAA0000A', NOTES); assert.equal(pan.state, 'stopped'); assert.ok(!canon([...e.store.recs.values()]).includes('AAAAA0000A'));
  assert.equal(notes(e).length, n); assert.equal((await e.say('I want to end my life', NOTES)).state, 'care'); assert.deepEqual(got.slice(asked), []);
});
test('on an open note the words go under what is there, and on the page of a goal the note hangs on it', async () => {
  const e = demoEngine({ relay: model().relay }), was = e.store.thing('places').text!, n = notes(e).length, t = await e.say('And the bakery by the bridge', { to: 'note', id: 'places' });
  assert.equal(e.store.thing('places').text, `${was}\n\nAnd the bakery by the bridge`); assert.equal(e.store.thing('places').name, 'Goa: places Asha mentioned'); assert.equal(notes(e).length, n);
  await e.run({ do: 'undo', change: t.change! }); assert.equal(e.store.thing('places').text, was);
  const g = await e.say('Ask about the night train', { to: 'notes', filter: 'goa' }); assert.equal(e.store.thing(g.became[0].id).parent, 'goa');
});
test('a note is a note wherever the app was stopped while it was filed: once, whole, and seen by no model', async () => {
  const text = 'Rain on the roof all evening', { got, relay } = model(A('task', { what: 'x' })); let kept = 0;
  for (let at = 0; ; at++) {
    const sql = nodeSql(), opts = { sql, clock: () => NOW * 60_000, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay }, one = createEngine({ rules: true, ...opts }); await one.idle(); let n = 0, dead = false;
    sql.step = () => { if (dead || n++ === at) { dead = true; throw new Error('power'); } }; await one.say(text, NOTES, undefined, 'n1').catch(() => {}); sql.step = undefined; if (!dead) break;
    const two = createEngine({ rules: true, ...opts }); await two.idle(); if (!two.store.get('n1')) continue;
    kept++; assert.deepEqual(notes(two).map((x) => x.text), [text], `stopped at ${at}`);
  }
  assert.ok(kept > 3, String(kept)); assert.deepEqual(got, []);
});
test('a note says what it hangs on, what was learned from it, and what else it could hang on', async () => {
  const e = demoEngine(), v = await e.once('note', { id: 'places' }); assert.deepEqual([v.goal!.kind, v.goal!.name], ['Hangs on the goal', 'Goa trip']); assert.ok(v.tags!.some((t) => t.id === 'goa' && t.on)); assert.equal(v.tags!.filter((t) => t.on).length, 1); assert.deepEqual(v.files.map((f) => f.name), ['beach-map.pdf']); assert.match(v.text, /^Palolem at sunrise/);
  assert.deepEqual((await e.once('note', { id: 'balcony' })).links!.rows.map((r) => r.name), ['She gardens in pots on her balcony.']);
  await e.run({ do: 'write', id: 'places', text: e.store.thing('places').text!, goal: null }); assert.equal((await e.once('note', { id: 'places' })).goal, undefined);
});
test('the bar on Notes says what it is for', async () => {
  const hint = async (e: Host, here: object) => (await e.once('couldSay', { here: here as never })).hint, e = demoEngine(), none = createEngine({ rules: true, clock: () => NOW * 60_000, random: (n) => new Uint8Array(n), zone: IST, locale: 'en-IN' });
  assert.deepEqual([await hint(e, NOTES), await hint(e, { to: 'note', id: 'places' }), await hint(none, NOTES)], ['Write it, or say it', 'Add to this note', 'Write or say a note']);
});

// ---- finding
test('what was found is grouped by what it is, the oldest first, with the day in front, and says what of it went to the model', async () => {
  const relay: Relay = async (job) => job === 'understand' ? { ok: true, out: { acts: [A('ask_words', { what: 'Goa lakh' })], unsure: 'none' } } : { ok: false, why: 'late' }, e = demoEngine({ relay }), t = await e.say('What did I say about the Goa budget?');
  assert.deepEqual(t.lists!.map((l) => l.title).slice(0, 1), ['You said']); const said = t.lists![0].rows; assert.ok(said.every((r) => r.lead && r.name.startsWith('“'))); assert.equal(said[0].name, '“Goa should not cost more than a lakh.”'); assert.match(t.foot!, /^Searched on this device, by word and by date\./);
  const went = (e.store.get(t.id) as Happening).effects.filter((x) => x.kind === 'uses').length; if (went) assert.match(t.foot!, /went to the model to word this\.$/);
});

// ---- the three sentences
test('what did I say: the sentence a line came from is found too, although it names nothing', async () => {
  const t = await demoEngine().say('What did I say about the Goa budget?'), rows = Object.fromEntries(t.lists!.map((l) => [l.title, l.rows.map((r) => r.name)]));
  assert.ok(rows['You said'].some((x) => x.startsWith('“Make it 1.2 lakh')), JSON.stringify(rows)); assert.deepEqual(rows['What I know'], ['The Goa fund is ₹1,20,000 by 14 March.'], 'and not the card, which goes along anyway');
});
test('"What can you do?" gives sentences to try, and "What do you know about me?" opens the page', async () => {
  const e = demoEngine({ relay: model().relay }), can = await e.say('What can you do?'); assert.equal(can.state, 'done'); assert.ok(can.could!.length >= 3 && can.could!.every((g) => g.title && g.say.length)); assert.ok(!can.could!.some((g) => g.say.includes('What can you do?'))); assert.equal(can.go, undefined);
  assert.deepEqual((await e.say('What do you know about me?')).go, { to: 'known' }); assert.deepEqual((await e.say('What can you read?')).go, { to: 'reads' }); assert.deepEqual((await e.say('What leaves this device?')).go, { to: 'leaves' });
});
test('Night shows the words of the day, also when a model read them and found nothing but words', async () => {
  let at = NOW * 60_000; const e = demoEngine({ relay: model(A('words', { what: 'Good film. Tired, but glad I went.' })).relay, clock: () => at }); await e.say('Good film. Tired, but glad I went.'); at += 86_400_000; e.tick();
  assert.equal((await e.once('night', { day: '2026-12-17' })).words?.text, 'Good film. Tired, but glad I went.');
});

// ---- what is known
test('a corrected line replaces the old one, which stays as history; the page follows to the new one', async () => {
  const e = demoEngine(), d = await e.run({ do: 'edit', id: 'garden', set: { name: 'She gardens on the terrace.' } }), id = (d.go as { id: string }).id, f = await e.once('fact', { id }); assert.deepEqual([f.text, f.words, f.about, f.source, f.replaces[0].name], ['She gardens on the terrace.', 'She gardens on the terrace.', 'Amma', 'You told me', 'She gardens in pots on her balcony.']);
  assert.equal(e.store.thing('garden').state, 'dropped'); assert.equal((await e.run({ do: 'edit', id, set: { name: 'She gardens on the terrace.' } })).ok, false, 'the same words change nothing');
  assert.ok((await e.run({ do: 'edit', id: 'address', set: { name: 'Meera' } })).ok); assert.equal((await e.once('fact', { id: 'address' })).text, 'I call you Meera.');
});
test('forgetting a line takes what it had replaced with it, and leaves the note, the sentences and the person', async () => {
  const relay: Relay = async (job) => job === 'understand' ? { ok: true, out: { acts: [A('ask_known', { what: 'garden' })], unsure: 'none' } } : { ok: false, why: 'late' }, e = demoEngine({ relay }), t = await e.say('Where does she garden?');
  const f = await e.once('fact', { id: 'garden' }); assert.match(f.ask, /what it replaced/); assert.match(f.foot, /Your note stays/); await e.run({ do: 'forget', id: 'garden' });
  assert.deepEqual([e.store.get('garden'), e.store.get('garden0')], [undefined, undefined]); assert.ok(e.store.get('balcony')); assert.equal((e.store.get(t.id) as Happening).text, 'Where does she garden?'); assert.equal((await e.once('fact', { id: 'garden' })).text, '');
});
test('about a person: what was told, and what the days show, which is counted and never kept', async () => {
  const e = demoEngine(), k = await e.once('known', { about: 'amma' }); assert.equal(k.note, 'Your mother. Six things.'); assert.equal(k.kind, 'People'); assert.deepEqual(k.worked!.map((r) => [r.name, r.note]), [['Call Amma, most Thursdays at 21:00.', '11 of the last 13 weeks'], ['It takes about 25 minutes.', 'From your days']]);
  const calls = [...e.store.haps()].filter((h) => h.text === 'Call Amma' && h.state === 'done'); for (const h of calls.slice(0, 6)) await e.run({ do: 'forget', id: h.id }); assert.equal((await e.once('known', { about: 'amma' })).worked, undefined, 'five of thirteen weeks is not most');
});

// ---- what an answer used
const film: Relay = async (job) => job === 'understand' ? { ok: true, out: { unsure: 'none', acts: [A('choice', { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' })] } } : { ok: true, out: { lead: 'W1', costs_yes: ['F1'], costs_no: ['F5'], quote: 'S1', line: 'It fits.' } }, FILM = 'Should I go to the film with Asha tonight at 7:30? 600';
test('used: the lines stand by where they come from, and what was left out is named only when none of it went', async () => {
  const e = demoEngine({ relay: film }), t = await e.say(FILM), u = await e.once('used', { answer: t.id }); assert.deepEqual(u.groups.map((g) => g.title), ['From your day and your lines', 'From your words']); assert.doesNotMatch(JSON.stringify(u.groups), /[{]F\d/); assert.match(u.left, /and your card of nine\./); assert.equal(u.always!.note, 'Nine lines that go with every answer');
  assert.match(u.out!.rows[0].name, /your notes/i); assert.ok(!e.store.things('note').some((x) => u.request!.includes(x.text!.slice(0, 20))), 'no note went');
});
test('"right, but not for this": the line is left out when the same is asked again, and only then', async () => {
  const e = demoEngine({ relay: film }), t = await e.say(FILM), words = (await e.once('used', { answer: t.id })).groups.at(-1)!.rows[0], sent = async (id: string) => (await e.once('used', { answer: id })).request!; const quote = words.name.slice(1, 20); assert.ok((await sent(t.id)).includes(quote));
  const d = await e.run({ do: 'wrong', answer: t.id, id: words.id, how: 'not-for-this' }); assert.equal(d.line, 'Noted. I will leave it out when you ask this again.'); assert.equal((await e.once('used', { answer: t.id })).groups.at(-1)!.rows[0].ways, undefined);
  assert.ok(!(await sent((await e.say(FILM)).id)).includes(quote)); assert.ok((await sent((await e.say('Is a concert with Asha on tonight a good idea? 600')).id)).includes(quote));
});
test('"this is wrong": the line is never used again', async () => {
  const e = demoEngine({ relay: film }); assert.ok((await e.once('used', { answer: (await e.say(FILM)).id })).request!.includes('An evening out')); await e.run({ do: 'wrong', answer: 'said1', id: 'k8', how: 'untrue' }); const { before, note } = await e.once('known', { about: 'before' }); assert.ok(before.some((r) => r.id === 'k8'), note); assert.ok(!(await e.once('used', { answer: (await e.say(FILM)).id })).request!.includes('An evening out'));
});

// ---- what is read and what leaves
test('what cannot be done here is not offered: mail waits for its switch, and a browser reads no calendar', async () => {
  const web = await demoEngine().once('reads', {}), p = await demoEngine({ place: () => ({ kind: 'phone' }) }).once('reads', {}); assert.deepEqual(web.rows.map((r) => [r.source, r.can]), [['calendar', false], ['health', false], ['screen', false], ['files', true]]); assert.deepEqual(p.rows.map((r) => [r.source, r.can, r.right]), [['calendar', true, 'On'], ['health', true, 'On'], ['screen', true, 'On'], ['files', true, '2 files']]);
  assert.equal(p.line, 'Four things, madam. Each is read on this phone, and none is required.'); const e = demoEngine(); await e.run({ do: 'connect', source: 'mail', on: true }); assert.ok((await e.once('reads', {})).rows.some((r) => r.source === 'mail'));
});
test('what leaves: a locked copy is spoken of only when there is one', async () => {
  const text = (await demoEngine().once('leaves', {})).promises.find((p) => p.id === 'vault')!; assert.match(text.text, /^Nothing yet\./); assert.equal(text.when, undefined);
  for (const v of ['leaves', 'fact', 'you'] as const) assert.ok(!/your other devices|locked copy both/i.test(canon(await demoEngine().once(v, { id: 'garden' } as never))), v);
});
test('what leaves: the yes to a model is shown as it stands, and is taken back and given again there', async () => {
  const at = async (e: Host) => { const p = (await e.once('leaves', {})).promises.find((x) => x.id === 'model')!; return [p.when, p.change?.on]; }, e = demoEngine({ relay: film });
  assert.deepEqual(await at(e), ['Each time you say or ask something', false]); await e.run({ do: 'connect', source: 'model', on: false }); assert.deepEqual(await at(e), ['Nothing goes. You said no.', true]);
  await e.run({ do: 'connect', source: 'model', on: true }); assert.deepEqual(await at(e), ['Each time you say or ask something', false]);
  assert.deepEqual(await at(demoEngine()), ['Nothing goes now. There is no model to ask from here.', undefined]);
  assert.deepEqual(await at(createEngine({ rules: true, clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay: film })), ['Nothing goes before you say yes', true]);
});

// ---- the way out
test('whoever asks for everything as a file hears that it is not possible yet, and what is: no button, no file, and nothing goes to a model', async () => {
  let asked = 0; const e = demoEngine({ relay: async () => { asked++; return { ok: false as const, why: 'offline' as const }; } });
  for (const words of ['Give me everything', 'export my data', 'Download my records', 'Can I download my data?', 'How do I export everything?', 'Please give me all my data as a file', 'I want to take my data with me']) { const t = await e.say(words); assert.equal(t.line, 'I cannot give you everything as a file yet. Your records stay where they are, and “Forget everything” takes them away.', words); assert.deepEqual([t.state, t.leaving, t.became], ['done', undefined, []], words); }
  assert.equal(asked, 0); for (const words of ['Get my records', 'Take my records to the doctor', 'Export my calendar', 'Give me everything about Goa']) assert.doesNotMatch((await e.say(words)).line ?? '', /as a file yet/, words);
  assert.deepEqual((await e.once('you', {})).exits.map((x) => x.id), ['forget']);
  // Asked while the app still could, or by a device that still can: the old answer promises nothing here any more.
  const t = await e.say('Give me everything'), h = e.store.get(t.id) as unknown as { reply: object }; e.store.commit('meera', [{ ...h, reply: { state: 'done', leaving: 'export' } } as never]); const old = await e.once('turn', { id: t.id }); assert.deepEqual([old.leaving, old.line], [undefined, t.line]);
});
test('the page says as many lines go with every answer as are sent, and how to address her is not one of them', async () => {
  const e = demoEngine({ relay: film }), t = await e.say(FILM), card = await e.once('card', {}), sent = (await e.once('used', { answer: t.id })).always!.note!, n = card.rows.length - 1;
  assert.equal(card.rows[0].id, 'address'); assert.equal(n, 9); assert.match(sent, /^Nine lines /); assert.match(card.line, /^Nine lines go with every answer\. How I address you stays on this device\./); assert.match((await e.once('known', {})).always.note!, /^Nine lines /);
});
test('"Forget everything": says first what goes and what stays, does nothing by being said, and is done by its one button', async () => {
  const e = demoEngine({ relay: film }), n = e.store.recs.size, t = await e.say('Forget everything'); assert.equal(t.leaving, 'forget'); assert.match(t.line!, /^This device will be empty\. There is no other copy/); assert.ok(!/provider/.test(t.line!), 'nothing was ever sent'); assert.ok(e.store.recs.size >= n);
  await e.say(FILM); assert.match((await e.once('turn', { id: t.id })).line!, /provider deletes what it read within 30 days, unless/, 'something has been sent since, so it says so now');
  const d = await forgetAll(e); assert.deepEqual(d, { ok: true, line: 'Gone from this device now.' }); assert.equal(e.store.recs.size, 0); assert.equal([...e.store.things()].filter(isThing).length, 0);
});
test('"Gone" is said when it is gone: the answer waits for the erasing, and one that failed is not called done', async () => {
  const start = (wipe: () => Promise<void>) => createEngine({ rules: true, clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', wipe });
  let gone = () => {}, said = false; const done = forgetAll(start(() => new Promise((yes) => { gone = yes; }))).then((d) => { said = true; return d; });
  await new Promise((r) => { setTimeout(r, 20); }); assert.equal(said, false, 'the key and the file are still there'); gone(); assert.equal((await done).ok, true);
  const no = await forgetAll(start(() => Promise.reject(new Error('the disk said no')))); assert.equal(no.ok, false); assert.doesNotMatch(no.line!, /Gone/);
});
test('words that went to a model and were forgotten since still count when everything is forgotten, and undo does not see them', async () => {
  const e = demoEngine({ relay: film }), t = await e.say(FILM); await e.run({ do: 'forget', id: t.id }); assert.equal(e.store.get(t.id), undefined);
  assert.match((await e.say('Forget everything')).line!, /provider deletes what it read within 30 days/); await e.run({ do: 'write', text: 'A note' }); await e.run({ do: 'forget', id: (await e.say(FILM)).id });
  // The mark that something went is not what they did last, and neither is the note (#75, 16): it was the forgetting.
  assert.match((await e.say('Undo')).line!, /^What was forgotten does not come back/); assert.ok(notes(e).some((n) => n.name === 'A note'));
});
test('a file handed over on a note goes with that note and with nothing else; a picture on Notes becomes a note; forgetting the note takes the file', async () => {
  const e = demoEngine(), bytes = new Uint8Array(500).fill(7), files = (id: string) => [...e.store.things('file')].filter((t) => t.parent === id);
  const d = await e.run({ do: 'file', name: 'menu.pdf', type: 'application/pdf', bytes, here: { to: 'note', id: 'rasam' } }); assert.equal(d.line, 'Kept with this note.'); assert.deepEqual((await e.once('note', { id: 'rasam' })).files.map((f) => f.name), ['menu.pdf']);
  const p = await e.run({ do: 'file', name: 'the wall.jpg', type: 'image/jpeg', bytes, here: NOTES }); const id = (p.go as { id: string }).id, v = await e.once('note', { id }); assert.equal(v.title, 'the wall'); assert.deepEqual(v.files.map((f) => f.name), ['the wall.jpg']);
  const n = e.store.recs.size; await e.run({ do: 'undo', change: p.change! }); assert.equal(files(id).filter((f) => !f.gone).length, 0); assert.ok(n);
  await e.run({ do: 'forget', id: 'rasam' }); assert.equal(files('rasam').length, 0); assert.deepEqual((await e.once('reads', {})).rows.find((r) => r.source === 'files')!.right, '2 files');
});
test('an entry of a statement: asked about the shop, its name goes to the model and its sum does not; the paper goes nowhere', async () => {
  const m = model(A('ask_records', { what: 'Swiggy' })), e = demoEngine({ relay: m.relay });
  e.change(() => e.store.commit('meera', [{ id: 'paid1', act: 'do', by: 'meera', via: 'read', text: 'Swiggy Ltd Bangalore', state: 'done', when: { day: '2026-12-10' }, effects: [{ thing: 'hdfc', kind: 'moves', n: -48765, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 48765, unit: 'INR' }], from: [{ id: 'x', as: 'statement', n: 48765 }] } as never]));
  for (const q of ['How much did I spend on Swiggy this month?', 'What did I say about Swiggy?']) await e.say(q);
  const went = m.got.slice().join('\n'); assert.match(went, /record on [^\n]*: Swiggy/, 'the shop does go: the page says so'); assert.match(went, /an amount/, 'a sum was found, and only its place went'); assert.doesNotMatch(went, /₹|487|907/, 'neither her entry nor the total of the month'); assert.ok(m.got.length > 2);
});
test('what was measured is asked about: the figure itself does not go to the model, and only its place does', async () => {
  const m = model(A('ask_records', { what: 'weight' })), e = demoEngine({ relay: m.relay }), t = await e.say('How has my weight been?'), went = m.got.slice().join('\n'), figures = JSON.stringify(t).match(/\d\d\.\d(?= kg)/g) ?? []; assert.ok(figures.length, 'the answer has a figure'); assert.match(went, /C1 /, 'and its place went'); for (const f of figures) assert.ok(!went.includes(f), f);
});
