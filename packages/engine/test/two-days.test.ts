// Two things said in one breath, each with its own day or with none (#107, proposal 054). Read by a stand-in for the model, rightly or with the day left out, on Wednesday 23 December at 15:26.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';

type Some = Partial<Act> & Pick<Act, 'do' | 'what'>;
async function read(said: string, ...acts: Some[]) {
  let first = true; const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: first ? [act({ do: 'note', what: 'a first line' })] : acts.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Note: a first line'); first = false; const { id } = await e.say(said); await e.idle();
  const at = () => [...e.store.recs.values()].flatMap((x) => ('when' in x && 'thing' in x && x.thing && x.state === 'planned' ? [`${e.store.find(x.thing)?.name} ${x.when.start ?? x.when.day ?? ''}`] : [])).sort(), turn = () => e.once('turn', { id });
  return { e, id, at, turn, tap: async (label: string) => { const o = (await turn()).question?.options.find((x) => x.label === label); assert.ok(o, `${label}: ${(await turn()).question?.options.map((x) => x.label).join()}`); await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); } };
}
const call = (day: string, m: Partial<Act> = {}): Some => ({ do: 'task', what: 'Call Asha', day, time: '17:00', ...m }), dinner = (day = 'mon'): Some => ({ do: 'spend', what: 'dinner', amount: '900', day }), TODAY = ['Call Asha 2026-12-23T17:00'];

test('the day of a payment is no day of the reminder beside it, whether the reader has today or leaves it out', async () => {
  for (const said of ['Paid 900 for dinner on Monday, and remind me to call Asha at 5 pm', 'Paid 900 for dinner on Monday and remind me to call Asha at 5 pm', 'Remind me to call Asha at 5 pm, and paid 900 for dinner on Monday', 'Paid 900 for dinner on Monday. Remind me to call Asha at 5 pm']) for (const day of ['today', '']) {
    const t = await read(said, dinner(), call(day)), v = await t.turn(); assert.equal(v.question, undefined, `${said} (${day}): ${v.question?.text}`); assert.deepEqual(t.at(), TODAY, `${said} (${day})`);
  }
});
test('a day that stands with its own thing is found there, and one that nobody can read is asked', async () => {
  const a = await read('Paid 300 for lunch, and remind me to call Asha on Friday at 5 pm', dinner('today'), call('')); assert.deepEqual(a.at(), ['Call Asha 2026-12-25T17:00']);
  for (const said of ['Paid 300 for lunch, and remind me to call Asha on her birthday at 5 pm', 'Paid 300 for lunch and remind me to call Asha at 5 pm after the exam']) { const t = await read(said, { do: 'spend', what: 'lunch', amount: '300', day: 'today' }, call('')), v = await t.turn(); assert.equal(v.state, 'asking', `${said}: ${v.line}`); assert.deepEqual(t.at(), [], said); }
  const b = await read('Call Asha on her birthday at 5 pm and pay the rent on Monday at 6 pm', call(''), { do: 'task', what: 'Pay the rent', day: 'mon', time: '18:00' }); assert.equal((await b.turn()).state, 'asking'); assert.deepEqual(b.at(), ['Pay the rent 2026-12-28T18:00']);
});
test('two things that both lack a day are asked one after the other, and neither is lost', async () => {
  const t = await read('Call Asha on her birthday at 5 pm and pay the rent after the exam at 6 pm', call(''), { do: 'task', what: 'Pay the rent', time: '18:00' }); assert.match((await t.turn()).question!.text, /Asha/); await t.tap('Fri 25'); assert.match((await t.turn()).question?.text ?? '', /rent/); await t.tap('Sun 27'); assert.deepEqual(t.at(), ['Call Asha 2026-12-25T17:00', 'Pay the rent 2026-12-27T18:00']); assert.equal((await t.turn()).question, undefined);
});
test('where nobody can tell whose day it is, the reading stands and nothing is asked for it', async () => {
  for (const [said, ...acts] of [['On Monday, call Asha at 5 pm and pay the rent at 6 pm', call('mon'), { do: 'task', what: 'Pay the rent', day: 'mon', time: '18:00' }], ['Call Asha at 5 pm and call Kiran at 6 pm, both on Monday', call('mon'), { do: 'task', what: 'Call Kiran', day: 'mon', time: '18:00' }]] as [string, ...Some[]][]) { const t = await read(said, ...acts), v = await t.turn(); assert.equal(v.question, undefined, `${said}: ${v.question?.text}`); assert.ok(t.at().every((x) => x.includes('2026-12-28')), `${said}: ${t.at()}`); }
});
test('that both have a "the" gives neither the day of the other', async () => {
  for (const day of ['on Friday', 'on her birthday']) { const t = await read(`Pay the rent tomorrow at 5 pm, and send the form to the bank ${day} at 7 pm`, { do: 'task', what: 'Pay the rent', time: '17:00' }, { do: 'task', what: 'Send the form to the bank', time: '19:00' }); assert.deepEqual(t.at(), ['Pay the rent 2026-12-24T17:00', ...(day === 'on Friday' ? ['Send the form to the bank 2026-12-25T19:00'] : [])], day); assert.equal(!!(await t.turn()).question, day !== 'on Friday', day); }
});
