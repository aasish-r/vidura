// What the real reader made of sentences with tablets on 26 December (evals/round), and what has to come of it (#164): every tablet that somebody wants rings, or it is asked about.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { pillsApart } from '../../assistant/src/pills-apart.ts';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, START = Date.parse('2026-12-28T10:00:00+05:30');
/** Metformin is on record at eight. `tap`: the button that says yes to the hour, for each question that comes. */
async function said(words: string, acts: object[], tap = false) {
  let now = START, reads = false; const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'phone' }) as never, relay: (async (job: string) => (reads && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never });
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Metformin at 8 am every day'); reads = true; now += 60_000; const had = new Set(e.store.things('rhythm').map((r) => r.id)); let t = await e.say(words); await e.idle(); const asks = t.question?.text, first = t.line;
  for (let i = 0; tap && i < 4 && t.question; i++) { const o = t.question.options.find((x) => /\d\d:\d\d|^Yes$|^Haan$/.test(x.label)); if (!o) break; await e.run({ do: 'choose', turn: t.id, key: o.key }); await e.idle(); const next = await e.once('turn', { id: t.id }); if (next.question?.text === t.question.text) break; t = next; }
  return { asks, first, rings: e.store.things('rhythm').filter((r) => !had.has(r.id) && r.state !== 'dropped').map((r) => `${r.name} ${r.rule!.at}${r.rule!.from > '2026-12-28' ? ` from ${r.rule!.from.slice(8)}` : ''}`).sort() };
}
test('two names in one act are two tablets, each with the hour of the whole, and the second is never lost', async () => {
  const both = { do: 'task', time: '08:00', repeat: 'daily' };
  assert.deepEqual((await said('Take Telma and Dolo at 8 am every day', [{ ...both, what: 'Take Telma and Dolo' }])).rings, ['Dolo 08:00 from 29', 'Telma 08:00 from 29']);
  assert.deepEqual((await said('Nimm Telma und Dolo jeden Tag um 8 Uhr morgens', [{ ...both, what: 'Nimm Telma und Dolo', gloss: 'take Telma and Dolo' }])).rings, ['Dolo 08:00 from 29', 'Telma 08:00 from 29']);
  assert.deepEqual((await said('Give Telma and Dolo to Amma at 8 am every day', [{ ...both, what: 'Give Telma and Dolo', who: 'Amma' }])).rings, ["Amma's Dolo 08:00 from 29", "Amma's Telma 08:00 from 29"]);
  const t = await said('Telma aur Xyzol 10 din tak subah 8 baje lena hai', [{ ...both, what: 'Telma aur Xyzol lena', gloss: 'take Telma and Xyzol', day: 'tomorrow', until: '+10d' }], true); assert.ok(t.asks); assert.deepEqual(t.rings.map((x) => x.split(' ').slice(0, 2).join(' ')), ['Telma 08:00', 'Xyzol 08:00']);
});
test('a tablet with an hour that was read as something to count is asked about, and never only counted', async () => {
  const t = await said('Metformin ki jagah doctor ne Telma di hai raat 9 baje', [{ do: 'track', what: 'Telma', gloss: 'Telma, given by the doctor instead of Metformin', time: '21:00', repeat: 'daily' }], true); assert.ok(t.asks, t.first); assert.ok(t.rings.some((x) => /^Telma 21:00/.test(x)), t.rings.join());
  for (const what of ['BP', 'blood sugar', 'weight']) { const x = await said(`Track my ${what} at 8 am every day, I take Metformin`, [{ do: 'track', what, time: '08:00', repeat: 'daily' }]); assert.deepEqual(x.rings.filter((r) => /08:00/.test(r) && /BP|sugar|weight/i.test(r)), [], `${what} is measured, and is no tablet`); }
});
test('"every day but skip it tonight", for one that is not on record yet, begins tomorrow', async () => {
  const t = await said('Take Dolo at 9 pm every day but skip it tonight', [{ do: 'task', what: 'Take Dolo', time: '21:00', repeat: 'daily' }, { do: 'drop', what: 'Take Dolo', day: 'today', time: '21:00' }], true); assert.deepEqual(t.rings, ['Dolo 21:00 from 29']);
});
test('whose it is may come last, and "to me" hides no tablet', async () => {
  const t = await said('Dolo at 9 pm every day, the tablet is for Amma', [{ do: 'task', what: 'Dolo tablet', who: 'Amma', time: '21:00', repeat: 'daily' }], true); assert.ok(t.rings.length === 1 && /^Amma's Dolo/.test(t.rings[0]), t.rings.join());
  const w = await said('Give both Telma and Dolo to Amma at 8 am and Zorvex to me at 9 pm every day', [{ do: 'task', what: 'Give both Telma and Dolo', who: 'Amma', time: '08:00', repeat: 'daily' }, { do: 'task', what: 'Zorvex to me', time: '21:00', repeat: 'daily' }], true); assert.ok(w.rings.some((x) => /^Zorvex 21:00/.test(x)) && ['Telma', 'Dolo'].every((n) => w.rings.some((x) => x.startsWith(`Amma's ${n} 08:00`))), w.rings.join());
});
test('what is no pair of tablets stays one: food beside it, an errand, and "one each"', async () => {
  const task = { do: 'task', time: '08:00', repeat: 'daily' }; for (const [words, what] of [['Take Telma and water at 8 am every day', 'Take Telma and water'], ['Take Telma and one each of the vitamins at 8 am', 'Take Telma and one each']] as const) assert.ok(!(await said(words, [{ ...task, what }])).rings.some((x) => /^(?:water|one each)/i.test(x)), words);
  const b = await said('Buy Telma and Dolo tomorrow at 8 am', [{ do: 'task', what: 'Buy Telma and Dolo', time: '08:00', day: 'tomorrow' }]); assert.ok(!b.rings.some((x) => /^(?:Telma|Dolo) 08/.test(x)), b.rings.join());
});
test('the reading itself: only tablets are taken apart, what is measured stays counted, and tonight goes', () => {
  const act = (a: object) => ({ ...BLANK, ...a }) as Act, on = [{ id: 'm', name: 'Metformin', at: '08:00' }] as never, of = (said: string, ...acts: object[]) => pillsApart(acts.map(act), said, on, ['Amma', 'Kiran']).map((a) => [a.do, a.what, a.day].filter(Boolean).join(' '));
  assert.deepEqual(of('Take Telma and water at 8', { do: 'task', what: 'Take Telma and water', time: '08:00' }), ['task Take Telma and water']); assert.deepEqual(of('Take Telma and call Kiran at 8', { do: 'task', what: 'Take Telma and call Kiran', time: '08:00' }), ['task Take Telma and call Kiran']);
  assert.deepEqual(of('Take Telma, Xyzol and 2 Dolo at 8', { do: 'task', what: 'Take Telma, Xyzol and 2 Dolo', time: '08:00' }), ['task Take Telma', 'task Take Xyzol', 'task Take 2 Dolo']); assert.deepEqual(of('Take Telma and Dolo at 8 and 9, one each', { do: 'task', what: 'Take Telma and Dolo', time: '08:00' }), ['task Take Telma and Dolo']);
  for (const what of ['BP', 'blood sugar', 'weight', 'glucose', 'SpO2', 'pulse']) assert.deepEqual(of(`Count my ${what} at 8, I take Metformin`, { do: 'track', what, time: '08:00' }), [`track ${what}`]); assert.deepEqual(of('Telma at 9 instead of Metformin', { do: 'track', what: 'Telma', time: '21:00' }), ['task Take Telma']); assert.deepEqual(of('Keep count of Telma, not Metformin', { do: 'track', what: 'Telma' }), ['track Telma'], 'without an hour it is counted');
  assert.deepEqual(of('Dolo at 9 every day but not tonight', { do: 'task', what: 'Take Dolo', time: '21:00', repeat: 'daily' }, { do: 'drop', what: 'Dolo', day: 'today' }), ['task Take Dolo tomorrow']); assert.deepEqual(of('Metformin at 9 every day but not tonight', { do: 'task', what: 'Take Metformin', time: '21:00', repeat: 'daily' }, { do: 'drop', what: 'Metformin', day: 'today' }), ['task Take Metformin', 'drop Metformin today'], 'one on record is left out tonight as before');
});
