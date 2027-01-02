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
test('where two things stand at one hour, the larger model writes the line and hears of both', async () => {
  const l = await life({ act: { ...GO, weight: 'everyday', heart: HEART } }, CLASH), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act weigh'); assert.doesNotMatch(x.line!, /waited months/); assert.match(x.line!, /^Piano with Asha gives way/); assert.match(l.sent[1].input.facts!, /at the same hour/);
});
test('where something told earlier belongs to it, the larger model writes the line, once, and nobody looks or writes again', async () => {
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
