// "Delete" (docs/decisions/243): at once, on every device, with one Undo that brings all of it back. Nothing that another device does without having heard of it brings it back, and nothing rings for it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon, type Happening, type Rec, type Thing } from '@vidura/core';
import { comes, everyView } from '../src/answers/index.ts';
import { ways } from '../src/deleting.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import { WENT } from '../src/reply.ts';
import type { Agenda } from '../src/phone.ts';
import { createOwn as createEngine } from './ai.ts';
import { ALL } from './every-view.ts';
import { type Says, signed } from './hears.ts';
import { nodeSql, onDisk } from './node-sql.ts';
import { agenda, town } from './town.ts';

const ist = (s: string) => Date.parse(`${s}:00+05:30`), D = '2026-12-18', DAY = 86_400_000;
async function life() {
  let now = ist('2026-12-17T10:00'), acts: Says[] | undefined; const sql = nodeSql();
  const make = (): Host => createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async (job, input) => (job === 'act' && acts ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never });
  let e = make(); await e.run({ do: 'connect', source: 'model', on: true });
  return {
    get e() { return e; }, sql, at(s: string) { now = ist(s); e.tick(); }, later(days: number) { now += days * DAY; e.tick(); },
    async say(s: string, ...as: Says[]) { acts = as.length ? as : undefined; const t = await e.say(s); await e.idle(); return t; },
    async open() { await e.idle(); e.stop(); e = make(); await e.idle(); },
    async rings() { const a = await new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); }); return JSON.stringify(a.entries); },
    async day(d: string) { const x = await e.once('day', { day: d }); return [...x.above, ...x.today, ...x.below].map((r) => `${r.name} ${r.tick ?? ''}`.trim()); },
    async tasks() { return (await e.once('tasks', {})).groups.flatMap((g) => g.rows.map((r) => r.name)); },
    put(...recs: object[]) { e.change(() => { e.store.commit('me', recs as Rec[]); }); },
  };
}
type Life = Awaited<ReturnType<typeof life>>;
const stands = (l: Life) => canon([...l.e.store.recs.values()].filter((r) => !r.gone && !('act' in r && r.act === 'said') && r.id !== WENT).sort((a, b) => (a.id < b.id ? -1 : 1)));
const DENTIST: Says = { do: 'task', what: 'Call the dentist', day: D, time: '15:00' };
async function dentist(l: Life): Promise<string> { await l.say('Call the dentist tomorrow at 3 pm', DENTIST); const { id } = l.e.store.things('task')[0]; await l.e.run({ do: 'tag', id, name: 'health', on: true }); await l.e.run({ do: 'edit', id, set: { minutes: 45, text: 'ask about the crown' } }); return id; }
async function pair(first: (l: Life) => Promise<string>) {
  const a = await life(), b = await life(), id = await first(a); b.e.store.join(a.e.store.snapshot()); b.e.tick();
  const meet = async () => { for (let i = 0; i < 2; i++) { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); for (const l of [a, b]) l.e.change(() => { l.e.store.takeOffAgain('me'); }); } a.e.tick(); b.e.tick(); assert.equal(a.e.store.face(), b.e.store.face(), 'the same on both'); };
  return { a, b, id, meet };
}

test('from an empty app: added, deleted, undone, deleted again, and still gone when it is opened anew', async () => {
  const l = await life(); assert.deepEqual(await l.tasks(), []); const id = await dentist(l), was = stands(l); assert.match(await l.rings(), /dentist/i);
  const d = await l.e.run({ do: 'delete', id }); assert.ok(d.ok); assert.equal(d.line, 'Deleted: Call the dentist.');
  assert.deepEqual([await l.tasks(), await l.day(D)], [[], []]); assert.doesNotMatch(await l.rings(), /dentist/i); assert.equal((await l.e.once('task', { id })).title, '');
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.equal(stands(l), was, 'every hour, tag and word'); assert.match(await l.rings(), /dentist/i);
  await l.open(); assert.equal(stands(l), was); assert.ok((await l.e.run({ do: 'delete', id })).ok); await l.open(); assert.deepEqual([await l.tasks(), await l.day(D)], [[], []]); assert.doesNotMatch(await l.rings(), /dentist/i); l.e.stop();
});

const MEANWHILE: [string, (l: Life, id: string) => Promise<unknown>][] = [
  ['gave it another name', (l, id) => l.e.run({ do: 'edit', id, set: { name: 'Ring the dentist' } })], ['wrote more on it', (l, id) => l.e.run({ do: 'edit', id, set: { text: 'and the bill' } })],
  ['ticked it', (l, id) => l.e.run({ do: 'tick', id, done: true })], ['moved it', (l, id) => l.e.run({ do: 'move', id, day: '2026-12-21', at: '11:00' })],
  ['took its day off and gave it another', async (l, id) => { await l.e.run({ do: 'move', id, day: null }); await l.e.run({ do: 'move', id, day: '2026-12-22', at: '09:00' }); }],
  ['ticked and opened it', async (l, id) => { await l.e.run({ do: 'tick', id, done: true }); await l.e.run({ do: 'tick', id, done: false }); }], ['tagged it', (l, id) => l.e.run({ do: 'tag', id, name: 'teeth', on: true })],
];
for (const [what, act] of MEANWHILE) for (const late of [true, false]) test(`it does not come back: the other device had not heard of it and ${what}, ${late ? 'after' : 'before'} it was deleted`, async () => {
  const { a, b, id, meet } = await pair(dentist); if (!late) { b.at('2026-12-17T10:20'); await act(b, id); } a.at('2026-12-17T10:30'); const d = await a.e.run({ do: 'delete', id }); if (late) { b.at('2026-12-17T10:40'); await act(b, id); } a.at('2026-12-17T11:00'); b.at('2026-12-17T11:00'); await meet();
  for (const l of [a, b]) { for (const day of [D, '2026-12-17', '2026-12-21', '2026-12-22']) assert.deepEqual(await l.day(day), [], day); assert.deepEqual(await l.tasks(), []); assert.doesNotMatch(await l.rings(), /dentist/i); }
  // One Undo, and it is there on both, with what the other had done.
  assert.ok((await a.e.run({ do: 'undo', change: d.change! })).ok); await meet(); for (const l of [a, b]) assert.ok(l.e.store.find(id), 'it is there again'); assert.equal(stands(a), stands(b)); a.e.stop(); b.e.stop();
});
test('the ring that is set on the phone goes with what the other device deleted', async () => {
  const { a, b, id, meet } = await pair(dentist); assert.match(await b.rings(), /dentist/i); await a.e.run({ do: 'delete', id }); await meet(); assert.doesNotMatch(await b.rings(), /dentist/i); a.e.stop(); b.e.stop();
});

test('when the day of the Undo is over its words are nowhere any more, and not before', async () => {
  const l = await life(), id = await dentist(l); l.put({ id: 'c1', act: 'comment', thing: id, text: 'the crown was loose', by: 'me', via: 'said', state: 'done', effects: [], when: { day: '2026-12-17' } }); const d = await l.e.run({ do: 'delete', id }); await l.e.idle();
  assert.match(onDisk(l.sql), /crown/); l.later(0.9); await l.open(); assert.match(onDisk(l.sql), /crown/); assert.ok(d.change);
  l.later(1.2); await l.open(); for (let i = 0; i < 100 && !l.e.store.forgotten.has(id); i++) { l.e.tick(); await l.e.idle(); await new Promise((r) => { setTimeout(r, 20); }); }
  await l.e.idle(); assert.ok(l.e.store.forgotten.has(id) && l.e.store.forgotten.has('c1')); assert.doesNotMatch(onDisk(l.sql), /crown/); assert.equal((await l.e.run({ do: 'undo', change: d.change! })).ok, false); l.e.stop();
});

test('a done task goes with the hours spent on it, which is said, and what was paid stays under its name', async () => {
  const l = await life(), T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
  l.put({ id: 'cash', role: 'line', name: 'Bank', line: { kind: 'account', unit: 'INR', shape: 'level' }, ...T }, { id: 'food', role: 'line', name: 'Home', line: { kind: 'spend', unit: 'INR', shape: 'sum' }, ...T }, { id: 'x', role: 'task', name: 'Fix the tap', state: 'done', closed: '2026-12-16T12:00', ...T },
    { id: 'h', act: 'do', thing: 'x', state: 'done', effects: [], when: { day: '2026-12-16', start: '2026-12-16T10:00', minutes: 90 }, ...T }, { id: 'p', act: 'do', thing: 'x', state: 'done', effects: [{ thing: 'cash', kind: 'moves', n: -50000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 50000, unit: 'INR' }], when: { day: '2026-12-16', start: '2026-12-16T12:00' }, ...T });
  const was = stands(l), d = await l.e.run({ do: 'delete', id: 'h' }); assert.equal(d.line, 'Deleted: Fix the tap. The 1h 30m spent on it went too. What was paid stays among your entries.');
  assert.equal(l.e.store.get('h'), undefined); assert.equal((l.e.store.get('p') as Happening).text, 'Fix the tap'); assert.match(JSON.stringify(await l.e.once('entries', {})), /Fix the tap/); await l.e.run({ do: 'undo', change: d.change! }); assert.equal(stands(l), was); l.e.stop();
});

test('something that repeats: only this one, or all of them', async () => {
  const l = await life(); await l.say('Yoga every Friday at 7 am', { do: 'event', what: 'Yoga', day: D, time: '07:00', every: 'week' }); const t = l.e.store.things('rhythm')[0], was = stands(l), row = (await l.e.once('day', { day: '2026-12-25' })).below.find((r) => /yoga/i.test(r.name))!; assert.equal(row.go?.to, 'task');
  const v = await l.e.once('task', { id: t.id, turn: (row.go as { turn?: string }).turn }); assert.equal(v.del!.ways.length, 2); assert.equal(v.del!.ways[1].label, 'All of them'); assert.match(v.del!.ways[0].label, /^Only the one on .*25/);
  const one = await l.e.run({ do: 'delete', id: v.del!.ways[0].id }); assert.match(one.line!, /only the one on .*The others stay\.$/); assert.deepEqual((await l.day('2026-12-25')).filter((x) => /yoga/i.test(x)), []); assert.ok((await l.day('2027-01-01')).some((x) => /yoga/i.test(x))); await l.e.run({ do: 'undo', change: one.change! }); assert.ok((await l.day('2026-12-25')).some((x) => /yoga/i.test(x)));
  const all = await l.e.run({ do: 'delete', id: v.del!.ways[1].id }); assert.match(all.line!, /all of them/); for (const d of [D, '2026-12-25', '2027-01-01']) assert.ok(!(await l.day(d)).some((x) => /yoga/i.test(x)), d); assert.doesNotMatch(await l.rings(), /yoga/i); await l.e.run({ do: 'undo', change: all.change! }); assert.ok((await l.day('2026-12-25')).some((x) => /yoga/i.test(x))); assert.equal(stands(l), was); l.e.stop();
});
test('a turn that the other device ticked, of something that was deleted whole, stays gone', async () => {
  const { a, b, id, meet } = await pair(async (l) => { await l.say('Yoga every Friday at 7 am', { do: 'event', what: 'Yoga', day: D, time: '07:00', every: 'week' }); return l.e.store.things('rhythm')[0].id; });
  await a.e.run({ do: 'delete', id }); b.at(`${D}T08:00`); await b.e.run({ do: 'tick', id: `${id}@${D}`, done: true }); a.at(`${D}T08:10`); b.at(`${D}T08:10`); await meet(); for (const l of [a, b]) assert.deepEqual(await l.day(D), []); a.e.stop(); b.e.stop();
});

test('a task of a goal: the goal says what is left', async () => {
  const l = await life(), T = { by: 'me', via: 'said', made: '2026-12-10T09:00' }; l.put({ id: 'goa', role: 'goal', name: 'Goa trip', state: 'open', ...T }, ...['Book the flights', 'Book the stay'].map((name, i) => ({ id: `t${i}`, role: 'task', name, parent: 'goa', state: 'open', ...(i ? { needs: { after: 't0' }, minutes: 30 } : {}), ...T })));
  assert.equal((await l.e.run({ do: 'delete', id: 't0' })).line, 'Deleted: Book the flights. “Goa trip” has one task left.'); assert.equal((await l.e.run({ do: 'place', ids: 'all', from: D, to: '2026-12-20' })).ok, true, 'what waited for it can be planned'); await l.e.once('goal', { id: 'goa' });
  assert.equal((await l.e.run({ do: 'delete', id: 't1' })).line, 'Deleted: Book the stay. “Goa trip” has no task left.'); l.e.stop();
});
test('an appointment has a page of its own hours, and is deleted there', async () => {
  const l = await life(); await l.say('Dentist tomorrow at 10', { do: 'event', what: 'Dentist', day: D, time: '10:00' }); const row = (await l.e.once('day', { day: D })).below.find((r) => /dentist/i.test(r.name))!; assert.equal(row.go?.to, 'task');
  const v = await l.e.once('task', { id: row.id }); assert.match(v.title, /dentist/i); assert.equal(v.facts[0].label, 'Planned'); const d = await l.e.run({ do: 'delete', id: v.del!.ways[0].id }); assert.ok(d.ok); assert.deepEqual(await l.day(D), []); await l.e.run({ do: 'undo', change: d.change! }); assert.equal((await l.day(D)).length, 1); l.e.stop();
});

test('a calendar’s event and what somebody else holds are never deleted; of a medicine its history never goes beside something else, and it goes whole, with one Undo', async () => {
  const l = await life(); await l.say('Remind me to take Thyronorm at 7 am every day', { do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['07:00'], every: 'day' }); const T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
  l.put({ id: 'cal:1', act: 'do', text: 'Board', state: 'planned', effects: [], by: 'me', via: 'read', when: { day: D, start: `${D}T11:00`, minutes: 60 } }, { id: 'p', role: 'person', name: 'Asha', ...T }, { id: 'hers', role: 'task', name: 'Order the cake', state: 'open', holder: 'p', with: 'p', ...T });
  const was = stands(l), rings = await l.rings(), pills = [...l.e.store.recs.values()].filter((r) => 'role' in r && (r.role === 'rhythm' || (r as Thing).line?.unit === 'dose')).map((r) => r.id); assert.ok(pills.length >= 2); assert.match(rings, /07:00|T01:30/);
  for (const id of [...pills, 'cal:1', 'hers']) { if (!pills.includes(id)) { assert.equal((await l.e.run({ do: 'delete', id })).ok, false, id); assert.equal(ways(l.e.ctx(), id), undefined, id); } assert.equal((await l.e.run({ do: 'delete', id: '', also: [id] })).ok, false, id); assert.equal(stands(l), was); }
  assert.equal(await l.rings(), rings); const d = await l.e.run({ do: 'delete', id: pills.find((x) => l.e.store.find(x)?.role === 'rhythm')! }); assert.match(d.line!, /^Deleted: Thyronorm\. Its history went too\./); assert.doesNotMatch(await l.rings(), /dose@/); assert.ok(pills.every((id) => !l.e.store.get(id)));
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.equal(stands(l), was); assert.equal(await l.rings(), rings); l.e.stop();
});

const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
test('a note goes with its picture, its tags and the sentence that is the note, and comes back whole', async () => {
  const l = await life(); await l.say('Note: tiles from Kajaria', { do: 'note', what: 'tiles from Kajaria' }); const { id } = l.e.store.things('note')[0], said = l.e.store.find(id)!.from![0].id; await l.e.run({ do: 'tag', id, name: 'house', on: true }); await l.e.run({ do: 'file', name: 'tile.png', type: 'image/png', bytes: png, here: { to: 'note', id } });
  const file = l.e.store.things('file')[0].id, was = stands(l), d = await l.e.run({ do: 'delete', id }); assert.ok(d.ok); assert.equal(d.too, undefined); assert.equal((await l.e.once('notes', {})).items.length, 0); assert.equal(l.e.store.get(said), undefined); assert.equal((await l.e.run({ do: 'open', id: file })).ok, false);
  await l.open(); await l.e.run({ do: 'undo', change: d.change! }); assert.equal(stands(l), was); assert.ok(l.e.store.get(said)); assert.deepEqual([...(await l.e.run({ do: 'open', id: file })).file!.bytes], [...png]); l.e.stop();
});
test('what came from a note stays and is named, and one tap deletes that too, with Undo', async () => {
  const l = await life(), T = { by: 'me', via: 'said', made: '2026-12-10T09:00' }; l.put({ id: 'n', role: 'note', name: 'Asha', text: 'Asha likes lilies, buy some', ...T }, { id: 'k', role: 'known', name: 'Asha likes lilies', about: 'me', from: [{ id: 'n', as: 'note' }], ...T }, { id: 't', role: 'task', name: 'Buy lilies', state: 'open', from: [{ id: 'n', as: 'note' }], ...T });
  const d = await l.e.run({ do: 'delete', id: 'n' }); assert.equal(d.line, 'Deleted: Asha. “Asha likes lilies” and “Buy lilies” came from it and stay.'); assert.ok(l.e.store.find('k') && l.e.store.find('t')); assert.equal(d.too!.label, 'Delete those too');
  const x = await l.e.run({ do: 'delete', id: '', also: d.too!.ids }); assert.ok(x.ok); assert.ok(!l.e.store.find('k') && !l.e.store.find('t')); await l.e.run({ do: 'undo', change: x.change! }); assert.ok(l.e.store.find('k') && l.e.store.find('t')); l.e.stop();
});
test('a note that the other device went on writing stays gone, and one Undo brings those words too', async () => {
  const { a, b, id, meet } = await pair(async (l) => (await l.e.run({ do: 'write', text: 'The gate code\n\nleft of the door' })).go!.to === 'note' ? l.e.store.things('note')[0].id : ''); const d = await a.e.run({ do: 'delete', id }); b.at('2026-12-17T12:00'); await b.e.run({ do: 'write', id, text: 'The gate code\n\nright of the door' }); a.at('2026-12-17T12:10'); await meet();
  for (const l of [a, b]) assert.equal((await l.e.once('notes', {})).items.length, 0); await a.e.run({ do: 'undo', change: d.change! }); await meet(); for (const l of [a, b]) assert.match(l.e.store.find(id)!.text!, /right of the door/); a.e.stop(); b.e.stop();
});

test('everything of the example life that can be deleted: every page still opens, and one Undo makes each page what it was', async () => {
  await comes('time'); const e = demoEngine(), views = everyView(), BROKEN = /undefined|NaN|\[object/, page = () => new Map(ALL.filter(([v]) => v !== 'planned').flatMap(([v, xs]) => xs.map((x) => [`${v} ${JSON.stringify(x)}`, canon((views[v] as (c: unknown, i: unknown) => unknown)(e.ctx(), x))] as const)));
  // What a page fetches later is there before anything is compared.
  for (let i = 0; i < 50 && [...page().values()].some((x) => x.includes('"waits":true')); i++) await new Promise((r) => { setTimeout(r, 20); });
  const ids = [...e.store.recs.keys()].filter((id) => ways(e.ctx(), id)), was = page(); assert.ok(ids.length > 25, `${ids.length}`);
  for (const id of ids) { const d = await e.run({ do: 'delete', id }); assert.ok(d.ok && d.change, id); assert.equal(e.store.get(id), undefined); const now = page(); for (const [k, x] of now) { const odd = BROKEN.exec(x); assert.ok(!odd, `${id}, ${k}: ${odd && x.slice(Math.max(0, odd.index - 80), odd.index + 40)}`); } assert.ok((await e.run({ do: 'undo', change: d.change })).ok); const back = page(); for (const [k, x] of was) assert.equal(back.get(k), x, `${id}, ${k}`); } e.stop();
});

test('through the locked copy: one device has no connection while the other deletes, and works on the same task', { timeout: 120_000 }, async () => {
  for (const act of ['name', 'tick', 'delete'] as const) {
    const t = await town(2); await t.link(); await t.say(0, 'Call the dentist tomorrow at 3 pm', DENTIST); await t.meet(); const [a, b] = t.e, { id } = a.store.things('task')[0]; assert.ok(b.store.find(id)); const rings = async (e: Host) => JSON.stringify((await agenda(e)).entries); assert.match(await rings(b), /dentist/i);
    t.cut(); const d = await a.run({ do: 'delete', id }); t.at('2026-12-17T10:30'); await b.run(act === 'name' ? { do: 'edit', id, set: { name: 'Ring the dentist' } } : act === 'tick' ? { do: 'tick', id, done: true } : { do: 'delete', id }); await t.meet(); await t.meet();
    for (const e of t.e) { assert.equal(e.store.find(id), undefined, act); assert.doesNotMatch(await rings(e), /dentist/i); assert.deepEqual((await e.once('tasks', {})).groups, []); for (const day of ['2026-12-17', D]) { const v = await e.once('day', { day }); assert.deepEqual([...v.above, ...v.today, ...v.below], [], `${act} ${day}`); } }
    const u = await a.run({ do: 'undo', change: d.change! }); assert.ok(u.ok); await t.meet(); for (const e of t.e) assert.equal(!!e.store.find(id), true, `${act}: one Undo is enough`); t.stop();
  }
});

test('said: "Delete the dentist task" goes at once, with Undo, whether the AI hears it as "drop" or as "forget"', async () => {
  const one = await life(); await dentist(one); const t = await one.say('Delete the dentist task', { do: 'drop', of: 'Call the dentist' }); assert.equal(t.state, 'done'); assert.deepEqual(await one.tasks(), []); assert.doesNotMatch(await one.rings(), /dentist/i); await one.e.run({ do: 'undo', change: t.change! }); assert.equal((await one.tasks()).length, 1); assert.match(await one.rings(), /dentist/i); one.e.stop();
  const two = await life(), id = await dentist(two), was = stands(two), q = await two.say('Delete the dentist task', { do: 'forget', of: 'Call the dentist' }); assert.deepEqual([q.state, q.question], ['done', undefined]); assert.deepEqual(await two.tasks(), []); assert.doesNotMatch(await two.rings(), /dentist/i); await two.e.run({ do: 'undo', change: q.change! }); assert.ok(two.e.store.find(id)); assert.equal(stands(two), was); assert.match(await two.rings(), /dentist/i); two.e.stop();
});
