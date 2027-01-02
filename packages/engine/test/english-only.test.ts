// English only for now (#183). What is said in another language is kept word for word, makes nothing and moves nothing, and the answer says so. The AI says which language it is; danger is heard in every one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';
import { medicine } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

async function life(on = true) {
  let now = Date.parse('2026-12-28T10:00:00+05:30'); const h = hearing(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on }); const heard = h.asked;
  const say = async (words: string, ...acts: Said[]) => { const t = await h.say(e, words, ...acts); await e.idle(); return e.once('turn', { id: t.id }); }, records = () => JSON.stringify([...e.store.haps(), ...e.store.things()].filter((r) => !('act' in r && r.act === 'said')).sort((a, b) => (a.id < b.id ? -1 : 1)));
  return { e, h, say, records, heard, later: (hours: number) => { now += hours * 3_600_000; } };
}
const LINE = 'I work in English for now. Your words are kept.', FOREIGN: Said = { do: 'foreign' };

test('a sentence in another language is kept word for word and makes nothing, whatever else stands beside it in the answer, and the answer says so', async () => {
  for (const said of ['Kal bijli ka bill bharna hai', 'Recuérdame llamar a Asha mañana a las 5', 'Telma band karo', 'कल अम्मा को फ़ोन करना है']) for (const beside of [[], [{ do: 'task', what: 'wrong' }], [{ do: 'drop', medicine: 'yes', name: 'Telma' }]] as Said[][]) {
    const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, medicine('Telma', '21:00'))); const was = l.records(), t = await l.say(said, ...beside, FOREIGN); assert.equal(t.line, LINE, said); assert.deepEqual(t.question, undefined, said); assert.equal(l.records(), was, `${said}: nothing was made or moved`); assert.deepEqual(l.heard.map((x) => x.job), ['act'], `${said}: only the job that reads it went out`);
    assert.ok((await l.e.once('words', { day: l.e.ctx().today })).rows.some((x) => x.id === t.id && x.name === said && x.again), `${said}: it stands under All you said, with Try again`); assert.equal((await l.e.once('notes', {})).items.length, 0); assert.ok(JSON.stringify(await l.e.once('find', { words: said.split(' ')[1] })).includes(t.id), `${said}: and can be found`);
  }
});
test('danger in any language opens the page, also when the answer calls it another language as well', async () => {
  for (const acts of [[{ do: 'care' }], [FOREIGN, { do: 'care' }]] as Said[][]) assert.equal((await (await life()).say('Ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir', ...acts)).state, 'care');
});
test('when the AI cannot be reached the sentence waits, and danger in it is noticed as soon as it can', async () => {
  for (const [act, state] of [['care', 'care'], ['foreign', 'kept']] as const) {
    const l = await life(); l.h.away('offline'); const t = await l.say('Ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir', { do: act }); assert.equal(t.state, 'kept'); l.h.away(); l.later(3); l.e.tick(); await l.e.wake(); await l.e.idle(); const after = replyOf(l.e.store.get(t.id) as never)!; assert.equal(after.state, state, act); if (state === 'kept') assert.equal(after.line, LINE); assert.equal(l.e.store.things('task').length, 0);
  }
});
test('a secret is caught in every language', async () => { for (const said of ['mera ATM pin 4471 hai yaad rakhna', 'mera pan AAAPZ1234C likh lo']) { const l = await life(), t = await l.say(said); assert.equal(t.state, 'stopped', said); assert.deepEqual(l.heard, []); assert.ok(!JSON.stringify(l.e.store.snapshot()).includes('4471') && !JSON.stringify(l.e.store.snapshot()).includes('AAAPZ1234C')); } });
test('what is on record in another language stays, is shown and can be found', async () => {
  const l = await life(); await l.say('Pay the bijli bill tomorrow', { do: 'task', what: 'Bijli ka bill bharna hai' }); const all = JSON.stringify(await l.e.once('tasks', {})) + JSON.stringify(await l.e.once('find', { words: 'bijli' })); assert.match(all, /Bijli ka bill/);
});
test('on Notes a note stands as it is written, in any language', async () => { const l = await life(); const t = await l.e.say('Kal bijli ka bill bharna hai', { to: 'notes' } as never); await l.e.idle(); assert.notEqual((await l.e.once('turn', { id: t.id })).line, LINE); });
