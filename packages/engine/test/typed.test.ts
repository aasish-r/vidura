// The forms of Track, and the buttons that send a sentence of ours: they file what they say by themselves. Nobody reads them, so they work after a no to the AI as well, and nothing of them goes to it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Typed } from '../src/api.ts';
import { createEngine } from '../src/host.ts';

const START = Date.parse('2026-12-17T10:00:00+05:30');
function person(model: boolean | undefined, medicines = false) {
  const asked: string[] = []; let now = START;
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', medicines, relay: async (job) => { asked.push(job); return { ok: false, why: 'resting' }; } });
  return { e, asked, ready: model === undefined ? Promise.resolve() : e.run({ do: 'connect', source: 'model', on: model }), later: () => { now += 60_000; } };
}
const say = (e: ReturnType<typeof person>['e'], text: string, typed: Typed) => e.say(text, { to: 'track', add: typed.is === 'count' ? 'headaches' : typed.is }, undefined, undefined, typed);
const body = async (e: ReturnType<typeof person>['e']) => JSON.stringify((await e.once('track', { page: 'body' })).groups);

for (const model of [undefined, false, true]) test(`what stands in the fields of a form is filed as that, with ${model === undefined ? 'nothing said yet about' : model ? 'a yes to' : 'a no to'} the AI, and nothing of it goes there`, async () => {
  const { e, asked, ready } = person(model); await ready;
  const w = await say(e, 'Weight 72.5 kg', { is: 'weight', n: 72.5, unit: 'kg' }); assert.equal(w.state, 'done'); assert.ok(w.change, 'it can be undone'); assert.match(await body(e), /72\.5/);
  const s = await say(e, 'Slept 7 hours', { is: 'sleep', n: 7, unit: 'hours' }); assert.equal(s.state, 'done'); assert.match(await body(e), /7h/);
  const p = await say(e, 'Paid 400 for lunch', { is: 'spending', what: 'lunch', sum: '400' }); assert.equal(p.state, 'done'); assert.match(p.line ?? '', /₹400/); await say(e, 'Paid 90 for gubbins', { is: 'spending', what: 'gubbins', sum: '90' }); await e.idle();
  const g = await say(e, 'Save 60000 for trip by March 2027', { is: 'savings', what: 'trip', sum: '60000', by: 3 }); assert.equal(g.state, 'done'); const goal = e.store.things('goal')[0]; assert.equal(goal.name, 'Trip'); assert.equal(goal.due?.day, '2027-03-31');
  const h = await say(e, 'Count my headaches, the last one yesterday', { is: 'count', what: 'Headaches', last: 'yesterday' }); assert.equal(h.state, 'done'); assert.match(await body(e), /Headaches/); assert.ok([...e.store.haps()].some((x) => x.when.day === '2026-12-16'));
  assert.equal([w, s, p, g, h].some((t) => t.unread), false); assert.deepEqual(asked, []); e.stop();
});
test('a month is counted on over the end of a year, to its last day', async () => {
  const { e } = person(undefined); await say(e, 'Save 100 for books by February 2028', { is: 'savings', what: 'books', sum: '100', by: 14 }); assert.equal(e.store.things('goal')[0].due?.day, '2028-02-29'); e.stop();
});
test('after a no the sentences of our own buttons do what they say, and any other one is kept unread', async () => {
  const { e, asked, ready } = person(false); await ready;
  for (const x of ['What can you do?', 'What now?', 'Plan my week.', 'What do you know about me?']) { const t = await e.say(x); assert.equal(t.unread, undefined, x); assert.notEqual(t.state, 'kept', x); }
  assert.deepEqual((await e.say('What do you know about me?')).go, { to: 'known' });
  const t = await e.say('Buy milk'); assert.equal(t.unread, 'held'); assert.deepEqual(asked, []); e.stop();
});
test('only what can be done is suggested: after a no that is what our buttons say, and before it was asked everything', async () => {
  const { e, ready } = person(false); await ready; const no = (await e.once('couldSay', { here: { to: 'day', day: '2026-12-17' } })).could, tasks = (await e.once('couldSay', { here: { to: 'tasks', side: 'personal' } })).could; assert.ok(no.every((x) => ['What now?', 'Plan my week', 'What do you know about me?', 'What can you do?'].includes(x)), no.join()); assert.deepEqual(tasks, []); e.stop();
  const b = person(undefined).e; assert.ok((await b.once('couldSay', { here: { to: 'tasks', side: 'personal' } })).could.length > 1); b.stop();
});
