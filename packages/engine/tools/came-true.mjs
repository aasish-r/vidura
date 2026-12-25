// Ten examples of looking back, for the owner to read before it is switched on: what was asked, what Vidura said it would cost, and what came of it. `node packages/engine/tools/came-true.mjs`
// Every life in it is invented. The engine is the real one; only the reading of the sentence is given, so no model is asked. The sentences under "Later" are a draft: C2 words them.
import { lookBack } from '../src/came-true.ts';
import { demoEngine } from '../src/demo.ts';
import { replyOf } from '../src/reply.ts';

const act = (m) => ({ do: 'choice', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const task = (id, name, day, at, minutes, due) => [{ id, role: 'task', name, by: 'meera', give: 'move', minutes, ...(due ? { due: { day: due } } : {}) }, { id: `${id}1`, act: 'do', thing: id, state: 'planned', when: { day, start: `${day}T${at}`, minutes }, effects: [], by: 'meera', via: 'said' }];
const F = '2026-12-18', S = '2026-12-19', M = '2026-12-21', LIVES = [
  { ask: 'Should I play badminton with Kiran today at 6?', a: { what: 'badminton', day: 'today', time: '18:00' }, then: [{ do: 'tick', id: 'review1', done: true }] },
  { ask: 'Should I play badminton with Kiran today at 6?', a: { what: 'badminton', day: 'today', time: '18:00' }, then: [{ do: 'move', id: 'review1', day: '2026-12-17', at: '18:00' }, { do: 'tick', id: 'review1', done: true }] },
  { ask: 'Should I go to the book fair on Saturday at 11? 800', a: { what: 'the book fair', amount: '800', day: 'saturday', time: '11:00' }, then: [{ do: 'tick', id: 'dep1', done: true }, { do: 'tick', id: 'flats1', done: true }] },
  { ask: 'Should I buy the blue lamp? 2400', a: { what: 'the blue lamp', amount: '2400' }, then: [{ do: 'tick', id: 'dep1', done: true }] },
  { ask: 'Should I go to the film with Asha tonight at 7:30? 600', a: { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' }, then: [{ do: 'tick', id: 'call1', done: true }] },
  { ask: 'Should I help Divya paint on Saturday at 10?', a: { what: 'help Divya paint', day: 'saturday', time: '10:00' }, recs: task('gate', 'Mend the gate', S, '10:00', 90), then: [{ skip: 'gate1' }] },
  { ask: 'Should I go to the pottery class on Saturday at 9? 1200', a: { what: 'the pottery class', amount: '1200', day: 'saturday', time: '09:00' }, recs: task('shelf', 'Put up the shelf', S, '09:00', 60), then: [{ do: 'tick', id: 'shelf1', done: true }] },
  { ask: 'Should I see the flat in Indiranagar on Saturday at 4?', a: { what: 'see the flat in Indiranagar', day: 'saturday', time: '16:00' }, recs: task('letters', 'Sort the letters', S, '16:00', 60), then: [] },
  { ask: 'Should I go to the concert on Saturday at 5? 1500', a: { what: 'the concert', amount: '1500', day: 'saturday', time: '17:00' }, recs: task('photos', 'Send Arjun the photos', S, '17:00', 30), then: [{ do: 'tick', id: 'photos1', done: true }, { do: 'tick', id: 'dep1', done: true }] },
  { ask: 'Should I go to the garden show on Saturday at 3? 500', a: { what: 'the garden show', amount: '500', day: 'saturday', time: '15:00' }, recs: task('bike', 'Oil the bicycle', S, '15:00', 30), then: [{ skip: 'bike1' }, { do: 'tick', id: 'dep1', done: true }] },
];
const WORDS = { moved: { yes: 'was done at its new place, as said', less: 'was done where it stood. It did not have to move', more: 'was left out in the end. That is more than was said' }, fund: { yes: 'got as much less as was said', less: 'got more than was said', more: 'got less than was said' }, late: { yes: 'was done after its day, as said', less: 'was done in time', more: 'was not done' }, unplaced: { yes: 'was done on another day, as said', less: 'was done on its own day', more: 'was left out' }, shorter: { yes: 'was shorter, as said', less: 'was as long as ever', more: 'was left out' }, skipped: { yes: 'was left out, as said', less: 'was done all the same' } };
let n = 0;
for (const x of LIVES) {
  let now = Date.parse('2026-12-17T16:42:00+05:30'); const relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [act(x.a)], unsure: 'none' } } : job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : { ok: false, why: 'late' });
  const e = demoEngine({ relay, clock: () => now, looksBack: true }); if (x.recs) e.change(() => e.store.commit('meera', x.recs));
  const t = await e.say(x.ask), d = await e.run({ do: 'choose', turn: t.id, key: 'yes' }); if (!d.ok) throw new Error(`${x.ask}: ${t.state} ${t.line}`);
  now = Date.parse('2027-01-03T10:00:00+05:30'); e.tick();
  for (const c of x.then) { const r = c.skip ? (e.change(() => e.store.commit('meera', [{ ...e.store.get(c.skip), state: 'skipped' }])), { ok: true }) : await e.run(c); if (!r.ok) throw new Error(`${x.ask}: ${JSON.stringify(c)}`); }
  const seen = lookBack(e.ctx()), known = seen.filter((c) => c.came !== 'unknown'), costs = t.futures[0].costs.map((c) => c.text);
  console.log(`**${++n}. "${x.ask}"**\nSaid then: ${costs.join('; ')}.\nLater: ${known.length ? `${known.map((c) => `${c.name} ${WORDS[c.cost.k][c.came]}`).join('. ')}.` : 'nothing is said, because nobody marked what became of it.'}\n${process.env.ALL ? `(${JSON.stringify(seen.map((c) => [c.name, c.cost.k, c.came]))} ${replyOf(e.store.get(t.id)).named?.length ?? 0})\n` : ''}`);
}
