// What a designer who had never seen Vidura stumbled over on 1 January 2027: words that were true no more when they stood there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';

const task = (what: string, more: Partial<Said> = {}): Said => ({ do: 'task', what, ...more });
async function life() {
  let now = Date.parse('2026-12-23T15:26:00+05:30'); const h = hearing(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  await e.run({ do: 'connect', source: 'model', on: true }); return { h, e, turn: (id: string) => e.once('turn', { id }) };
}
test('after Undo the answer no longer says that it is kept, and Undo of the Undo brings its words back', async () => {
  const { h, e, turn } = await life(), { id } = await h.say(e, 'Buy milk and call Asha tomorrow', task('Buy milk'), task('Call Asha', { day: '2026-12-24' })), was = (await turn(id)).line!; assert.match(was, /I will keep/);
  const back = await e.run({ do: 'undo', change: (await turn(id)).change! }); assert.ok(back.ok); const t = await turn(id); assert.equal(t.line, 'Back as it was.'); assert.equal(t.became.length, 0); assert.equal(t.change, undefined);
  assert.ok((await e.run({ do: 'undo', change: back.change! })).ok); assert.equal((await turn(id)).line, was);
});
test('only what is open and one\'s own is asked for a day: not what is done, and not what somebody else holds', async () => {
  const e = demoEngine(), of = (id: string) => e.once('task', { id }), all = [...e.store.things('task')];
  const done = all.find((t) => t.name === 'Pick the dates with Asha')!, his = all.find((t) => t.name === 'Loan papers')!; assert.equal((await of(done.id)).line, undefined);
  const page = await of(his.id); assert.equal(page.line, undefined); assert.ok(page.notes.some((n) => n.text === 'Arjun holds it.'), JSON.stringify(page.notes));
  const lines = await Promise.all(all.filter((t) => t.state === 'open').map(async (t) => (await of(t.id)).line)); assert.ok(lines.some((l) => /^This has waited .* Give it a day, or let it go\?$/.test(l ?? '')), 'what waits and is hers is still asked about');
});
test('one payment has one sum, in the list and on its own page, also where it came from two accounts', async () => {
  const e = demoEngine(), month = await e.once('entries', { month: '2026-12' }), rows = month.groups.flatMap((g) => g.rows).filter((r) => r.go?.to === 'line'); let judged = 0;
  for (const r of rows) { const sum = /₹[\d,]+/.exec(r.right ?? '')?.[0], page = await e.once('line', { id: r.id }); if (!sum || !(page.del ?? page.forget)) continue; judged++; assert.ok(page.text?.includes(sum), `${r.name}: ${sum} in the list, and on its page "${page.text}"`); }
  assert.ok(judged > 5, `${judged} payments were looked at`);
});
