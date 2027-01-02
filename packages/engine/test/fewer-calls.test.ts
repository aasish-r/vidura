// One call for nearly everything and two at most (docs/decisions/283, 286), from an empty app through the real engine, with stand-in answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { ms } from './acted.ts';

type In = Record<string, string | undefined>;
type Said = { act: object | object[]; weigh?: object; careful?: string; recall?: object };
const GO = { do: 'choice', medicine: 'no', what: 'A concert', kind: 'go', day: '2027-05-20', time: '19:30', end: '22:00' }, ASKED = 'P waited months for the concert on the 20th at half past seven, shall I go?'.replace('P', 'Asha');
/** One life, in which a sentence is said. `jobs`: whom it asked, in turn. */
async function life(said: Said, ...recs: object[]) {
  const t = { now: ms('2027-05-04T16:42') }, sent: { job: string; input: In }[] = [];
  const relay = async (job: string, input: unknown) => { sent.push({ job, input: input as In }); const out = job === 'act' ? { acts: [said.act].flat(), sure: true } : job === 'weigh' ? said.weigh ?? { tongue: 'English', kind: 'cost', line: 'Piano with P1 gives way for it.', quote: '', used: [] } : job === 'careful' ? { tongue: 'English', line: said.careful ?? '' } : job === 'recall' ? said.recall : undefined; return out ? { ok: true, out } : { ok: false, why: 'late' }; };
  const e = createEngine({ clock: () => (t.now += 7), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: relay as never });
  await e.run({ do: 'connect', source: 'model', on: true }); const me = e.ctx().w.me; e.change(() => e.store.commit(me, [{ id: 'asha', role: 'person', name: 'Asha', text: 'friend' }, { id: 'amma', role: 'person', name: 'Amma', text: 'mother' }, ...recs].map((r) => ({ by: me, via: 'said', made: '2027-03-04T10:00', ...r }) as Rec)));
  return { e, me, sent, jobs: () => sent.map((s) => s.job).join(' '), async ask(words: string) { sent.length = 0; const x = await e.say(words); await e.idle(); assert.ok(sent.length <= 2, `never more than two: ${sent.map((s) => s.job).join(' ')}`); return e.once('turn', { id: x.id }); } };
}
const PIANO = { id: 'piano', act: 'do', text: 'Piano lesson', give: 'move', state: 'planned', effects: [], when: { day: '2027-05-20', start: '2027-05-20T10:00', end: '2027-05-20T11:00' } }, CLASH = { ...PIANO, give: 'fixed', text: 'Piano with Asha', when: { day: '2027-05-20', start: '2027-05-20T20:00', end: '2027-05-20T21:00' } };
const HEART = 'P1 waited months for this.';

test('an everyday choice is one call: the reader says what it means, and the phone what it costs', async () => {
  const l = await life({ act: { ...GO, weight: 'everyday', heart: HEART } }), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act'); assert.match(x.line!, /^Asha waited months for this\. /); assert.ok(x.line!.length > 30, x.line);
});
test('what the reader calls heavy is never weighed, and one it did not name is no everyday one', async () => {
  const body = await life({ act: { ...GO, weight: 'body' }, careful: 'The stitches could open before anybody has seen them.' }), x = await body.ask('The stitches are fresh, shall I go dancing on the 20th?'); assert.equal(body.jobs(), 'act careful'); assert.match(x.line!, /doctor|nurse/i);
  for (const weight of [undefined, 'harmless']) { const l = await life({ act: { ...GO, ...(weight ? { weight } : {}), heart: HEART } }), y = await l.ask(ASKED); assert.equal(l.jobs(), 'act careful', String(weight)); assert.doesNotMatch(y.line!, /waited months|room/); }
});
test('what the reader invents is left out, and the facts are said without it', async () => {
  const plain = (await (await life({ act: { ...GO, weight: 'everyday' } })).ask(ASKED)).line;
  for (const heart of ['P1 is lonely, and it would mean a lot to her.', 'P1 is your sister.', 'This may be one of the last concerts with P1.', 'P1 never waited for this.', 'P2 waited months for the concert.', 'P1 said she waited months.', 'The evening is free for the concert.', 'P1 waited 3 months for it.', 'You should go, P1 waited.', 'Shall you go with P1?', 'P1 waited. You waited.', 'P1 waited until Friday.', 'Kiran waited for the concert.']) { const l = await life({ act: { ...GO, weight: 'everyday', heart } }), x = await l.ask(ASKED); assert.equal(x.line, plain, heart); assert.equal(l.jobs(), 'act', heart); }
});
test('a rule of their own that bears on it is named in their words, in the same one call, and nothing else can stand in its place', async () => {
  const rule = { id: 'r', role: 'note', tagWords: ['Memory'], name: 'Nothing after nine', text: 'Nothing after nine', always: true }, said = 'Shall I go to the concert tonight?', late = { ...GO, weight: 'everyday', day: '2027-05-04', time: '21:30', end: '23:00' };
  const l = await life({ act: { ...late, rule: 'K1' } }, rule), x = await l.ask(said); assert.equal(l.jobs(), 'act'); assert.equal(x.line, 'There is time for it. One of your rules: “Nothing after nine”.'); assert.deepEqual(x.used?.rows?.map((r) => r.id), ['r']);
  const bare = await life({ act: { do: 'choice', medicine: 'no', what: 'A concert', kind: 'go', weight: 'everyday', rule: 'K1' } }, rule), y = await bare.ask(said); assert.equal(bare.jobs(), 'act'); assert.equal(y.line, 'One of your rules: “Nothing after nine”. This one is yours to decide.');
  for (const sign of ['K2', 'P1', 'Nothing after ten', undefined]) { const m = await life({ act: { ...late, rule: sign } }, rule); assert.equal((await m.ask(said)).line, 'There is time for it.', sign); }
  const clash = await life({ act: { ...GO, weight: 'everyday', rule: 'K1' }, weigh: { tongue: 'English', kind: 'cost', line: 'P1 has waited 7 years for it.', quote: '', used: [] } }, rule, CLASH), z = await clash.ask(ASKED); assert.equal(clash.jobs(), 'act weigh'); assert.match(z.line!, /One of your rules: “Nothing after nine”\.$/, 'the line that was written did not hold');
  const heavy = await life({ act: { ...late, weight: 'body', rule: 'K1' } }, rule); assert.doesNotMatch((await heavy.ask(said)).line!, /your rules/);
});
test('where two things stand at one hour, the AI writes the line and hears of both', async () => {
  const l = await life({ act: { ...GO, weight: 'everyday', heart: HEART } }, CLASH), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act weigh'); assert.doesNotMatch(x.line!, /waited months/); assert.match(x.line!, /^Piano with Asha gives way/); assert.match(l.sent[1].input.facts!, /at the same hour/);
});
test('where something told earlier belongs to it, the AI writes the line, once, and nobody looks or writes again', async () => {
  const known = { id: 'k', role: 'note', tagWords: ['Memory'], name: 'Cannot stand loud places', text: 'Cannot stand loud places', about: 'asha' };
  const l = await life({ act: { ...GO, weight: 'everyday', heart: HEART }, weigh: { tongue: 'English', kind: 'cost', line: 'P1 cannot stand loud places, and the day has room for it.', quote: '', used: [] } }, known), x = await l.ask('Shall I go to the concert with Asha on the 20th at half past seven?'); assert.equal(l.jobs(), 'act weigh'); assert.match(x.line!, /loud places/);
  for (const line of ['P1 has waited 7 years for it.', 'The evening is free for P1.']) { const m = await life({ act: { ...GO, weight: 'everyday' }, weigh: { tongue: 'English', kind: 'cost', line, quote: '', used: [] } }, known, CLASH), y = await m.ask('Shall I go to the concert with Asha on the 20th at half past seven?'); assert.equal(m.jobs(), 'act weigh', line); assert.doesNotMatch(y.line!, /7 years|free/); assert.ok(y.line, 'the phone says it itself'); }
});
test('what stands on a day is seen however far ahead it is, and no line says that such a day has room', async () => {
  for (const day of ['2027-05-06', '2027-05-18', '2027-05-19', '2027-07-21', '2028-02-29']) { const l = await life({ act: { ...GO, weight: 'everyday', day }, weigh: { tongue: 'English', kind: 'cost', line: 'That evening has room for the concert.', quote: '', used: [] } }, { ...CLASH, when: { day, start: `${day}T20:00`, end: `${day}T21:00` } }), x = await l.ask('Can I go to a concert that evening at half past seven?'); assert.equal(l.jobs(), 'act weigh', day); assert.match(l.sent[1].input.facts!, /piano with P\d is at the same hour/, day); assert.doesNotMatch(l.sent[1].input.form!, /has room/, day); assert.doesNotMatch(x.line!, /room/, day); }
});
test('a promise that nobody gave is held back', async () => {
  const l = await life({ act: { ...GO, weight: 'everyday' }, weigh: { tongue: 'English', kind: 'cost', line: 'Piano gives way, and sleep comes first, you said.', quote: '', used: [] } }, CLASH), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act weigh'); assert.doesNotMatch(x.line!, /you said/); assert.ok(x.line);
});
test('a figure of the past is said by the phone, and other words to search for come with the reading', async () => {
  const note = { id: 'n1', role: 'note', name: 'The garage had the Vespa in March', text: 'The garage had the Vespa in March' }, ask = { do: 'ask_words', medicine: 'no', what: 'scooter service', words: ['garage', 'vespa'] }, recall = { tongue: 'English', line: 'The garage had it in March.', show: ['R1'], enough: 'yes' };
  const l = await life({ act: ask, recall }, note), x = await l.ask('When was the scooter last seen to?'); assert.equal(l.jobs(), 'act recall'); assert.match(x.line!, /garage/i);
  const none = await life({ act: { ...ask, words: undefined } }), y = await none.ask('When was the scooter last seen to?'); assert.equal(none.jobs(), 'act', 'an empty search costs no call'); assert.ok(y.line);
});
test('what was spent on something is one call, because the phone says the sum itself', async () => {
  const said: Said = { act: [{ do: 'spend', medicine: 'no', what: 'Petrol', sum: '500' }] }, l = await life(said); await l.ask('Petrol 500'); said.act = [{ do: 'spend', medicine: 'no', what: 'Petrol', sum: '750' }]; await l.ask('Petrol again, 750');
  said.act = { do: 'ask_records', medicine: 'no', what: 'Petrol', kind: 'spent', day: '2027-05-01', until: '2027-05-04' }; const x = await l.ask('What did petrol come to this month?'); assert.equal(l.jobs(), 'act'); assert.equal(x.line, '₹1,250. Petrol, this month so far.');
});
test('whatever a sentence holds, it leads to two calls and no third', async () => {
  const note = (id: string, name: string) => ({ id, role: 'note', name, text: name }), q = (what: string) => ({ do: 'ask_words', medicine: 'no', what }), recall = { tongue: 'English', line: 'That is on record.', show: ['R1'], enough: 'yes' };
  const l = await life({ act: [q('plumber'), q('tiles')], recall }, note('n1', 'The plumber was rude'), note('n2', 'The tiles are grey')), x = await l.ask('What did I write about the plumber, and about the tiles?'); assert.equal(l.jobs(), 'act recall'); assert.match(x.line!, /tiles are grey/i, 'the second is answered from the record itself');
});
test('a refused sentence and one that gets no answer are one call, a plain line, and no page', async () => {
  for (const [why, line] of [['refused', /That is not something I do/], ['late', /./], ['version', /./]] as const) { let n = 0; const e = createEngine({ clock: () => ms('2027-05-04T16:42') + n, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async () => { n++; return { ok: false, why: why === 'version' ? 'old' : why }; }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
    const t = await e.say('Buy milk tomorrow'); assert.equal(n, 1, why); assert.equal(t.state, 'kept'); assert.match(t.line!, line); assert.equal(t.care, undefined); assert.equal(t.question, undefined); assert.ok([...e.store.haps()].some((h) => h.text === 'Buy milk tomorrow'), 'the sentence is not lost'); e.stop(); }
});

const at = (id: string, text: string, day: string, from: string, to?: string, more: object = {}) => ({ id, act: 'do', text, give: 'fixed', state: 'planned', effects: [], when: { day, start: `${day}T${from}`, ...(to ? { end: `${day}T${to}`, minutes: 60 } : {}) }, ...more });
/** What may be said of skipping or moving, with the sign of the one that is meant looked up in what was sent. */
async function weighs(said: string, name: string, act: object, ...recs: object[]) {
  const a: Record<string, unknown> = { do: 'choice', medicine: 'no', weight: 'everyday', what: name, ...act }, l = await life({ act: a }, ...recs); await l.ask('What is on?'); const row = (l.sent[0].input.open ?? '').split('\n').find((r) => r.includes(name)); assert.ok(row, `${name} stands on the list: ${l.sent[0].input.open}`); a.id = row.split(/[ ,]/)[0];
  const x = await l.ask(said); return { l, x };
}
const GUITAR = { id: 'guitar', role: 'rhythm', name: 'Guitar', give: 'skip', rule: { freq: 'week', on: [3, 6], from: '2027-04-01', at: '19:00', minutes: 60 } }, SKIP = { kind: 'skip', day: '2027-05-05' }, TO = { kind: 'move', day: '2027-05-05' };
test('leaving something out: the hour that gets free, when it comes again and its goal, in one call and with no word about time for it', async () => {
  const one = await weighs('Can I skip guitar tomorrow?', 'Guitar', SKIP, GUITAR); assert.equal(one.x.line, 'Tomorrow, 19:00 to 20:00, would be free. Guitar comes again on Sat 8.'); assert.equal(one.l.jobs(), 'act'); assert.deepEqual(one.x.futures?.map((f) => f.button), ['Skip it', 'Keep it']);
  const more = await weighs('Can I skip guitar tomorrow?', 'Guitar', { ...SKIP, rule: 'K1' }, { ...GUITAR, parent: 'songs' }, { id: 'songs', role: 'goal', name: 'Three songs by June', state: 'open' }, { id: 'r', role: 'note', tagWords: ['Memory'], name: 'Music every week', text: 'Music every week', always: true }, at('tea', 'Tea with Asha', '2027-05-05', '19:30', '20:30'));
  assert.equal(more.x.line, 'Guitar comes again on Sat 8. It is part of “Three songs by June”. One of your rules: “Music every week”.', 'the hour is not free, because tea stands there too'); assert.equal(more.l.jobs(), 'act');
  const once = await weighs('Can I skip the reading tomorrow?', 'Reading', SKIP, at('read', 'Reading', '2027-05-05', '18:00', '19:00')); assert.match(once.x.line!, /^Tomorrow, 18:00 to 19:00, would be free\. It has no other day yet\.$/);
  const none = await life({ act: { do: 'choice', medicine: 'no', weight: 'everyday', kind: 'skip', what: 'Pottery', day: '2027-05-05' } }), y = await none.ask('Can I skip pottery tomorrow?'); assert.equal(y.line, 'I do not see that on your days, so leaving it out changes nothing here.'); assert.equal(none.jobs(), 'act');
});
test('moving something: whether that hour is free or what stands there, with the move as a button, in one call', async () => {
  const CALL = at('call', 'Call the plumber', '2027-05-04', '21:00'), about = { id: 'k', role: 'note', tagWords: ['Memory'], name: 'Would rather be called', text: 'Would rather be called', about: 'amma' };
  const free = await weighs('Shall I move the call with Amma to tomorrow?', 'Call the plumber', TO, CALL, about); assert.equal(free.x.line, 'Tomorrow at 21:00 is free.'); assert.equal(free.l.jobs(), 'act'); assert.equal(free.x.futures?.[0].button, 'Move it');
  assert.ok((await free.l.e.run({ do: 'choose', turn: free.x.id, key: 'yes' } as never) as { ok: boolean }).ok); assert.equal([...free.l.e.store.haps()].find((h) => h.id === 'call')?.when.start, '2027-05-05T21:00', 'the button moves it');
  const full = await weighs('Shall I move the call to tomorrow?', 'Call the plumber', TO, CALL, at('film', 'Film with Asha', '2027-05-05', '20:30', '21:30')); assert.match(full.x.line!, /^Tomorrow at 21:00 there is .*ilm with Asha, 20:30 to 21:30\.$/); assert.equal(full.l.jobs(), 'act'); assert.doesNotMatch(full.x.line!, /free/);
  const where = await weighs('Shall I move the call?', 'Call the plumber', { kind: 'move' }, CALL); assert.equal(where.x.line, 'Tell me a day or an hour for it, and I can say what is there.');
  const own = await weighs('Shall I move guitar to Saturday?', 'Guitar', { kind: 'move', day: '2027-05-08' }, GUITAR); assert.match(own.x.line!, /^Tomorrow, 19:00 to 20:00, would be free\. Guitar comes again on Sat 8\.$/); assert.equal(own.x.futures?.[0].button, 'Skip it', 'that day has its own turn');
  const body = await weighs('Shall I move the scan to tomorrow?', 'Scan', { ...TO, weight: 'body' }, at('scan', 'Scan', '2027-05-04', '18:00')); assert.equal(body.l.jobs(), 'act careful'); assert.match(body.x.line!, /doctor|nurse/i);
});
