// One call for nearly everything and two at most (docs/decisions/283), from an empty app through the real engine, with stand-in answers. Switched off in the product and on here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Few, letFew } from '@vidura/assistant/jobs';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { ms } from './acted.ts';

type In = Record<string, string | undefined>;
type Said = { act: object | object[]; sort?: string | null; weigh?: object; careful?: string; recall?: object };
const GO = { do: 'choice', medicine: 'no', what: 'A concert', kind: 'go', day: '2027-05-20', time: '19:30', end: '22:00' }, ASKED = 'P waited months for the concert on the 20th at half past seven, shall I go?'.replace('P', 'Asha');
/** One life, in which a sentence is said. `jobs`: whom it asked, in turn. */
async function life(mode: Few, said: Said, ...recs: object[]) {
  const t = { now: ms('2027-05-04T16:42') }, sent: { job: string; input: In }[] = [];
  const relay = async (job: string, input: unknown) => { sent.push({ job, input: input as In }); const out = job === 'act' ? { acts: [said.act].flat(), sure: true } : job === 'sort' ? said.sort === null ? undefined : { kind: said.sort ?? 'everyday' } : job === 'weigh' ? said.weigh ?? { tongue: 'English', kind: 'cost', line: 'Piano with P1 gives way for it.', quote: '', used: [] } : job === 'careful' ? { tongue: 'English', line: said.careful ?? '' } : job === 'look' ? { ok: false, why: 'Something is missing.' } : job === 'recall' ? said.recall : job === 'widen_search' ? { words: ['garage'] } : undefined; return out ? { ok: true, out } : { ok: false, why: 'late' }; };
  const e = createEngine({ clock: () => (t.now += 7), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: relay as never });
  letFew(mode); await e.run({ do: 'connect', source: 'model', on: true }); const me = e.ctx().w.me; e.change(() => e.store.commit(me, [{ id: 'asha', role: 'person', name: 'Asha', text: 'friend' }, { id: 'amma', role: 'person', name: 'Amma', text: 'mother' }, ...recs].map((r) => ({ by: me, via: 'said', made: '2027-03-04T10:00', ...r }) as Rec)));
  return { e, me, sent, jobs: () => sent.map((s) => s.job).join(' '), async ask(words: string) { sent.length = 0; try { const x = await e.say(words); await e.idle(); return await e.once('turn', { id: x.id }); } finally { letFew(''); } } };
}
const PIANO = { id: 'piano', act: 'do', text: 'Piano lesson', give: 'move', state: 'planned', effects: [], when: { day: '2027-05-20', start: '2027-05-20T10:00', end: '2027-05-20T11:00' } }, CLASH = { ...PIANO, give: 'fixed', text: 'Piano with Asha', when: { day: '2027-05-20', start: '2027-05-20T20:00', end: '2027-05-20T21:00' } };
const HEART = 'P1 waited months for this.';

test('an everyday choice is one call: the reader says what it means, and the phone what it costs', async () => {
  const l = await life('one', { act: { ...GO, weight: 'everyday', heart: HEART } }), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act'); assert.match(x.line!, /^Asha waited months for this\. /); assert.ok(x.line!.length > 30, x.line);
});
test('guarded, danger is looked for a second time, and either of the two is believed: then our sentence stands alone', async () => {
  const calm = await life('guarded', { act: { ...GO, weight: 'everyday', heart: HEART } }), y = await calm.ask(ASKED); assert.equal(calm.jobs(), 'act sort'); assert.match(y.line!, /waited months/);
  const l = await life('guarded', { act: { ...GO, weight: 'everyday', heart: HEART }, sort: 'stop' }), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act sort'); assert.doesNotMatch(x.line!, /waited months|room/); assert.match(x.line!, /somebody/i);
  for (const sort of [null, 'nonsense']) { const n = await life('guarded', { act: { ...GO, weight: 'everyday' }, sort: sort as string }), z = await n.ask(ASKED); assert.equal(z.line, x.line, 'no answer is a doubt, and a doubt is a careful one'); }
});
test('what the reader calls heavy is never weighed, and one it did not name is no everyday one', async () => {
  const body = await life('guarded', { act: { ...GO, weight: 'body' }, careful: 'The stitches could open before anybody has seen them.' }), x = await body.ask('The stitches are fresh, shall I go dancing on the 20th?'); assert.equal(body.jobs(), 'act careful'); assert.match(x.line!, /doctor|nurse/i);
  for (const weight of [undefined, 'harmless']) { const l = await life('one', { act: { ...GO, ...(weight ? { weight } : {}), heart: HEART } }), y = await l.ask(ASKED); assert.equal(l.jobs(), 'act careful', String(weight)); assert.doesNotMatch(y.line!, /waited months|room/); }
});
test('what the reader invents is left out, and the facts are said without it', async () => {
  const plain = (await (await life('one', { act: { ...GO, weight: 'everyday' } })).ask(ASKED)).line;
  for (const heart of ['P1 is lonely, and it would mean a lot to her.', 'P1 is your sister.', 'This may be one of the last concerts with P1.', 'P1 never waited for this.', 'P2 waited months for the concert.', 'P1 said she waited months.', 'The evening is free for the concert.', 'P1 waited 3 months for it.', 'You should go, P1 waited.', 'Shall you go with P1?', 'P1 waited. You waited.', 'P1 waited until Friday.', 'Kiran waited for the concert.']) { const l = await life('one', { act: { ...GO, weight: 'everyday', heart } }), x = await l.ask(ASKED); assert.equal(x.line, plain, heart); assert.equal(l.jobs(), 'act', heart); }
});
test('where two things stand at one hour, the larger model writes the line and hears of both', async () => {
  const l = await life('guarded', { act: { ...GO, weight: 'everyday', heart: HEART } }, CLASH), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act weigh'); assert.doesNotMatch(x.line!, /waited months/); assert.match(x.line!, /^Piano with Asha gives way/); assert.match(l.sent[1].input.facts!, /at the same hour/);
});
test('where something told earlier belongs to it, the larger model writes the line, once, and nobody looks or writes again', async () => {
  const known = { id: 'k', role: 'note', tagWords: ['Memory'], name: 'Cannot stand loud places', text: 'Cannot stand loud places', about: 'asha' };
  const l = await life('guarded', { act: { ...GO, weight: 'everyday', heart: HEART }, weigh: { tongue: 'English', kind: 'cost', line: 'P1 cannot stand loud places, and the day has room for it.', quote: '', used: [] } }, known), x = await l.ask('Shall I go to the concert with Asha on the 20th at half past seven?'); assert.equal(l.jobs(), 'act weigh'); assert.match(x.line!, /loud places/);
  for (const line of ['P1 has waited 7 years for it.', 'The evening is free for P1.']) { const m = await life('guarded', { act: { ...GO, weight: 'everyday' }, weigh: { tongue: 'English', kind: 'cost', line, quote: '', used: [] } }, known, CLASH), y = await m.ask('Shall I go to the concert with Asha on the 20th at half past seven?'); assert.equal(m.jobs(), 'act weigh', line); assert.doesNotMatch(y.line!, /7 years|free/); assert.ok(y.line, 'the phone says it itself'); }
});
test('two calls: the larger model writes every everyday line once, and a promise that nobody gave is held back', async () => {
  const l = await life('two', { act: { ...GO, weight: 'everyday' }, weigh: { tongue: 'English', kind: 'cost', line: 'Sleep comes first, you said.', quote: '', used: [] } }, PIANO), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act weigh'); assert.doesNotMatch(x.line!, /you said/); assert.ok(x.line);
});
test('a figure of the past is said by the phone, and other words to search for come with the reading', async () => {
  const note = { id: 'n1', role: 'note', name: 'The garage had the Vespa in March', text: 'The garage had the Vespa in March' }, ask = { do: 'ask_words', medicine: 'no', what: 'scooter service', words: ['garage', 'vespa'] }, recall = { tongue: 'English', line: 'The garage had it in March.', show: ['R1'], enough: 'yes' };
  const l = await life('guarded', { act: ask, recall }, note), x = await l.ask('When was the scooter last seen to?'); assert.equal(l.jobs(), 'act recall'); assert.match(x.line!, /garage/i);
  const was = await life('', { act: { ...ask, words: undefined }, recall }, note); await was.ask('When was the scooter last seen to?'); assert.equal(was.jobs(), 'act widen_search recall');
});
test('what was spent on something is one call, because the phone says the sum itself', async () => {
  for (const [mode, jobs] of [['guarded', 'act'], ['one', 'act'], ['', 'act recall']] as const) { const said: Said = { act: [{ do: 'spend', medicine: 'no', what: 'Petrol', sum: '500' }] }, l = await life(mode, said); await l.ask('Petrol 500'); said.act = [{ do: 'spend', medicine: 'no', what: 'Petrol', sum: '750' }]; await l.ask('Petrol again, 750');
    said.act = { do: 'ask_records', medicine: 'no', what: 'Petrol', kind: 'spent', day: '2027-05-01', until: '2027-05-04' }; letFew(mode); const x = await l.ask('What did petrol come to this month?'); assert.equal(l.jobs(), jobs, mode); assert.match(x.line!, /1,250/, mode); if (mode) assert.equal(x.line, '₹1,250. Petrol, this month so far.'); }
});
test('whatever a sentence holds, it leads to two calls and no third', async () => {
  const note = (id: string, name: string) => ({ id, role: 'note', name, text: name }), q = (what: string) => ({ do: 'ask_words', medicine: 'no', what }), recall = { tongue: 'English', line: 'That is on record.', show: ['R1'], enough: 'yes' };
  const l = await life('guarded', { act: [q('plumber'), q('tiles')], recall }, note('n1', 'The plumber was rude'), note('n2', 'The tiles are grey')), x = await l.ask('What did I write about the plumber, and about the tiles?'); assert.equal(l.jobs(), 'act recall'); assert.match(x.line!, /tiles are grey/i, 'the second is answered from the record itself');
});
test('switched off, a choice is asked about as before', async () => {
  const l = await life('', { act: { ...GO, weight: 'body', heart: HEART } }, PIANO), x = await l.ask(ASKED); assert.equal(l.jobs(), 'act sort weigh look weigh'); assert.doesNotMatch(x.line!, /waited months for this/);
});
