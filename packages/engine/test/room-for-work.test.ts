// Days fall away in a full week (the drawing "The wedding week", Monday 8 February 2027): what the page says, what it offers where it does not fit, and what Keep and Undo do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Out } from '../src/api.ts';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import { nodeSql } from './node-sql.ts';

const D = (n: number) => `2027-02-${String(n).padStart(2, '0')}`, by = 'me', base = { by, via: 'said', made: '2027-02-07T09:00' };
export const task = (id: string, name: string, minutes: number, due?: number, more = {}) => ({ ...base, id, role: 'task', name, tagWords: ['Work'], state: 'open', minutes, ...(due ? { due: { day: D(due) } } : {}), ...more }), plan = (id: string, n: number, at: string, minutes: number, k = 1) => ({ by, via: 'said', id: `plan:${id}:${k}`, act: 'do', thing: id, state: 'planned', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }), fixed = (id: string, text: string, n: number, at: string, minutes: number) => ({ by, via: 'said', id, act: 'do', text, state: 'planned', give: 'fixed', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } });
const WEEK = [{ ...base, id: 'work', role: 'rhythm', name: 'Work', tagWords: ['Work'], give: 'hold', state: 'open', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: D(8), at: '09:00', minutes: 480 } }, fixed('meet', 'Meetings', 8, '09:00', 480),
  task('launch', 'Launch page', 720, 12), plan('launch', 9, '09:00', 180, 1), plan('launch', 10, '09:00', 180, 2), plan('launch', 11, '12:00', 210, 3), plan('launch', 12, '09:00', 150, 4), task('invoices', 'Invoices', 180), plan('invoices', 9, '13:00', 180), task('pricing', 'Pricing notes', 180), plan('pricing', 10, '13:00', 180),
  ...[9, 10].flatMap((n) => [fixed(`lunch${n}`, 'Lunch', n, '12:00', 60), fixed(`standup${n}`, 'Standup', n, '16:00', 60)]), fixed('call', 'Team call', 11, '11:00', 60)];
async function life(...more: { id: string }[]) {
  let now = Date.parse('2027-02-08T08:40:00+05:30'); const h = hands(), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: h.relay }); e.store.commit(by, [...WEEK.filter((r) => !more.some((m) => m.id === r.id)), ...more] as never);
  const stands = (): string[] => e.store.between(D(8) as never, D(28) as never).filter((x) => x.act === 'do' && x.state === 'planned' && x.thing !== 'work').map((x) => `${x.thing ?? x.id} ${+x.when.day.slice(8)} ${x.when.start?.slice(11) ?? ''}`).sort();
  return { e, stands, async say(words: string, a: Told[]) { h.hear(...a); now += 60_000; const t = await e.say(words); await e.idle(); return t; }, see: (id: string) => e.once('ahead', { turn: id }) as Promise<Out<'ahead'>>, tap: (id: string, key: string) => e.run({ do: 'choose', turn: id, key }) };
}
const OFF = "I'm off on Thursday and Friday", off: Told[] = [{ do: 'event', what: 'Day off', kind: 'free', in: 3, to: 4 }];

test('the launch page is ready on Wednesday, the small tasks go to Monday, one tap keeps it and one Undo brings the old week back', async () => {
  const l = await life(), was = l.stands(), id = (await l.say(OFF, off)).id, v = await l.see(id); assert.match(v.line, /^With Thursday 11 to Friday 12 off, Launch page moves to Wednesday 10\. 2 more move as well\./); assert.doesNotMatch(v.line, /late|after you promised/); assert.equal(v.longer, undefined);
  assert.deepEqual(l.stands(), was); const d = await l.tap(id, v.keep!.key); assert.equal(d.ok, true); const now = l.stands(); for (const x of ['launch 9 13:00', 'launch 10 13:00', 'invoices 15 09:00', 'pricing 15 12:00', 'call 11 11:00']) assert.ok(now.includes(x), `${x}: ${now.join(', ')}`); assert.equal(now.filter((x) => x.startsWith('launch')).length, 4);
  await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(l.stands(), was);
});
test('it does not fit: how much is missing and how late it is stand first, and longer days or another promise are theirs to choose', async () => {
  const l = await life(task('pricing', 'Pricing notes', 180, 10)), id = (await l.say(OFF, off)).id, v = await l.see(id);
  assert.match(v.line, /^Launch page would come on Monday 15, three days after you promised it\. There is no room for 3 hours of it by Friday 12\./); assert.equal(v.longer?.text, 'Launch page is in time if you work one more hour a day until Wednesday 10.'); assert.ok(v.chips.some((c) => c.label === 'Pricing notes can wait'));
  await l.tap(id, v.longer!.key!); const w = await l.see(id); assert.equal(w.longer!.on, true); assert.doesNotMatch(w.line, /after you promised/); await l.tap(id, w.longer!.key!); assert.equal((await l.see(id)).line, v.line);
  await l.tap(id, v.chips.find((c) => c.label === 'Pricing notes can wait')!.key); assert.doesNotMatch((await l.see(id)).line, /Launch page would come/);
});

// Away, and not only off. How a trip is said is another team's part: here the days off are made days away on the sentence itself.
const habit = (id: string, name: string, on: number[], at: string, minutes: number, more = {}) => ({ ...base, id, role: 'rhythm', name, state: 'open', give: 'move', rule: { freq: 'week', on, from: D(8), at, minutes }, ...more });
const OWN = [habit('run', 'Run', [1, 4], '07:00', 45), habit('amma', 'Call with Amma', [0], '11:00', 30, { give: 'fixed' }), habit('sleep', 'Sleep', [0, 1, 2, 3, 4, 5, 6], '22:30', 480, { serves: 'sleep', give: 'fixed' })];
async function gone(...more: { id: string }[]) {
  const l = await life(...OWN, ...more), id = (await l.say(OFF, off)).id, h = l.e.store.get(id) as unknown as { reply: { look: { wants: object[] } } };
  l.e.store.commit(by, [{ ...h, reply: { ...h.reply, look: { ...h.reply.look, wants: h.reply.look.wants.map((w) => ({ ...w, away: true, at: [11, 12, 13].map((n) => ({ start: `${D(n)}T00:00`, minutes: 1440 })) })) } } }] as never); l.e.tick();
  return { ...l, id, line: async (x: string) => (await l.see(id)).lines?.find((y) => y.id === x) };
}
test('away: whether the run goes along is asked in its line, and what stays is named', async () => {
  const l = await gone(), was = l.stands(), run = (await l.line('own:run'))!; assert.equal(run.spoken, 'You: Run, stays, Thu 11.'); assert.deepEqual(run.ways!.map((w) => w.label), ['I can do it there', 'Move to Wed 10']); assert.match(run.more!, /^At .*7.*I do not know whether it goes while you are away/); assert.equal((await l.line('back:amma@2027-02-14'))?.spoken, 'You: Call with Amma, stays, Sun 14.');
  await l.tap(l.id, run.ways![1].key); const moved = (await l.line('own:run'))!; assert.equal(moved.spoken, 'You: Run, from Thu 11 to Wed 10.'); assert.deepEqual(l.stands(), was, 'nothing is saved by it');
  const v = await l.see(l.id), d = await l.tap(l.id, v.keep!.key); assert.equal(d.ok, true); assert.ok(l.stands().includes('run 10 07:00') && !l.stands().includes('run 11 07:00'), l.stands().join()); assert.equal((l.e.store.find('run') as { afar?: boolean }).afar, false);
  await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(l.stands(), was); assert.equal((l.e.store.find('run') as { afar?: boolean }).afar, undefined, 'one Undo takes back what was learned too');
});
test('away: once they have said that a run does not go along, the next trip moves it by itself, and they can say otherwise', async () => {
  const l = await gone(habit('run', 'Run', [1, 4], '07:00', 45, { afar: false })), run = (await l.line('own:run'))!; assert.equal(run.spoken, 'You: Run, from Thu 11 to Wed 10.'); await l.tap(l.id, run.ways![0].key); const is = (await l.line('own:run'))!; assert.equal(is.spoken, 'You: Run, stays, Thu 11.'); assert.deepEqual(is.ways!.map((w) => [w.label, w.on]), [['I can do it there', true]]);
});
test('away: the fixed call stays in the box until they say; on the way it is no clash and stays, left out it goes, and each takes the place of the other', async () => {
  const l = await gone(), box = (await l.line('fixed:call'))!; assert.match(box.ask!, /^Team call, Thu 11, 11:00.*, is fixed\. Yours to decide\.$/); assert.deepEqual(box.ways!.map((w) => [w.label, w.on]), [['Join on the way', false], ['Leave it out', false]]); const v = await l.see(l.id); assert.ok(v.keep); assert.ok(!v.chips.some((c) => c.key.startsWith('drop:'))); assert.doesNotMatch(v.line, /Team call/);
  await l.tap(l.id, box.ways![0].key); const on = (await l.line('fixed:call'))!; assert.match(on.ask!, /you join on the way$/); await l.tap(l.id, on.ways![1].key); const out = (await l.line('fixed:call'))!; assert.match(out.ask!, /left out$/); assert.deepEqual(out.ways!.map((w) => w.on), [false, true]);
  await l.tap(l.id, out.ways![0].key); const d = await l.tap(l.id, (await l.see(l.id)).keep!.key); assert.equal(d.ok, true); assert.ok(l.stands().includes('call 11 11:00')); await l.e.run({ do: 'undo', change: d.change! });
  await l.tap(l.id, out.ways![1].key); await l.tap(l.id, (await l.see(l.id)).keep!.key); assert.ok(!l.stands().includes('call 11 11:00'));
});
test('away: many things are no long list, and the rest is counted', async () => {
  const l = await gone(...['Guitar', 'Yoga', 'Reading', 'Piano', 'Chess'].map((n) => habit(n.toLowerCase(), n, [4], '19:00', 30))), v = await l.see(l.id); assert.equal(v.lines!.filter((x) => x.id.startsWith('own:')).length, 4); assert.equal(v.lines!.find((x) => x.id === 'own-more')!.name, '2 more of your own stay as they are');
});
