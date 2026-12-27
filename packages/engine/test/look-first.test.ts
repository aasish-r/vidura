// After some years of records the day is drawn before everything has been read. It must be the same day.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessageChannel } from 'node:worker_threads';
import { addDays, canon, isThing, type Reg, Store, timeOf } from '@vidura/core';
import { IST, meera, NOW as EVENING } from '@vidura/core/demo';
import type { Query } from '@vidura/assistant';
import type { In, ViewName } from '../src/api.ts';
import { createEngine } from './ai.ts';
import { createEngine as bare, type Options } from '../src/host.ts';
import { look } from '../src/look-up.ts';
import { firstLook, readFirst } from '../src/look-first.ts';
import { load, prepare, reading, type Rows, save } from '../src/saved.ts';
import { connect, nothingYet, type Port, serve } from '../src/wire.ts';
import { longLife, NOW, TODAY } from '../tools/life.ts';
import { ALL } from './every-view.ts';
import { mind, type Says } from './hears.ts';
import { nodeSql } from './node-sql.ts';

const HOUR = 3_600_000, MONTH = 30 * 24 * HOUR, options = (at: number, me: string) => ({ clock: () => at, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me });
const kept = (from: Store) => { const sql = nodeSql(), life = load(sql, () => 1, () => 'aaaa'); life.store.join(from.snapshot()); save(sql, life); return sql; };

const DENTIST: Says = { do: 'event', what: 'Dentist', day: TODAY, time: '21:00' }, LUNCH: Says = { do: 'spend', what: 'Lunch', sum: '400' };
/** An engine whose person has said yes to the AI before anything is measured: a yes in the middle of it would be drawn too. */
async function agreed(o: Options, ...acts: Says[]) { const ai = mind(), e = bare({ ...o, relay: ai.relay }); ai.next(acts); await e.run({ do: 'connect', source: 'model', on: true }); return { e, ai }; }

test('the first look shows the same day and the same bell as all the records do, at any hour, after changes and moves', async () => {
  for (const [from, me, now] of [[longLife(4000), 'meera', NOW], [meera(), 'meera', EVENING * 60_000]] as const) for (const later of [-9, 0, 7]) {
    const sql = kept(from), at = now + later * HOUR, e = createEngine({ ...options(at, me), sql }); let compared = 0;
    const rows = (await e.once('day', { day: TODAY })); const some = [...rows.below, ...rows.today, ...rows.above].filter((r) => r.tick).slice(0, 2);
    if (some[0]) await e.run({ do: 'tick', id: some[0].id, done: some[0].tick !== 'done' }); if (some[1]) await e.run({ do: 'move', id: some[1].id, day: addDays(TODAY, 2) }); await e.say('Paid 600 for dinner'); await e.say('Dentist tomorrow at 4 pm');
    // A row of the day has to name something that is not open any more, or nobody would notice that the first look had not fetched it. Which rows can be ticked is the page's affair and changes, so one is finished here in any case.
    const h = e.store.between(addDays(TODAY, -1), addDays(TODAY, 8)).find((x) => x.act === 'do' && x.state === 'planned' && e.store.find(x.thing)?.role === 'task')!; await e.run({ do: 'tick', id: h.id, done: true });
    assert.equal(e.store.find(h.thing)?.state, 'done'); assert.ok(e.store.between(addDays(TODAY, -1), addDays(TODAY, 8)).some((x) => x.thing === h.thing), 'and it still stands on one of the days that are compared');
    const look = await firstLook(sql, options(at, me)), s = await new Promise((yes) => { e.status(yes as never); }) as Record<string, unknown>;
    for (const [k, v] of Object.entries(look.status)) assert.deepEqual(v, s[k], `${k}, ${later} hours`);
    for (let d = addDays(TODAY, -1); d <= addDays(TODAY, 8); d = addDays(d, 1)) { const quick = look.day(d); if (!quick) continue; compared++; assert.equal(canon(await quick), canon(await e.once('day', { day: d })), `${me}, ${d}, ${later} hours`); }
    assert.ok(compared >= 8); assert.equal(look.day(addDays(TODAY, 40)), undefined, 'a day it cannot know is not answered'); e.stop(); sql.db.close();
  }
});
test('the first look only looks: it does not fetch the rules for reading a sentence, which would hold up the day it is making', async () => {
  const sql = kept(longLife(3000)); let fetched = 0; const o = { ...options(NOW, 'meera'), reading: () => { fetched++; return import('../src/reading.ts'); } }, rest = () => new Promise<void>((r) => { setTimeout(r, 1); }); let day: unknown;
  const rows = await readFirst(sql, o, (_, of) => { void of(TODAY)!.then((d) => { day = d; }); }, rest); assert.ok(rows && day, 'the day was there before everything had been read'); await new Promise((r) => { setTimeout(r, 50); }); assert.equal(fetched, 0);
  const e = createEngine({ ...o, sql, rows: () => rows }); assert.equal((await e.say('Dentist today at 9 pm')).state, 'done'); assert.equal(fetched, 1, 'the engine fetches them, and once'); e.stop();
});
test('the records read in pieces are the records read at once', () => {
  const sql = kept(longLife(3000)); let pieces = 0, rows: Rows | undefined; for (const g = reading(sql); ;) { const x = g.next(); if (x.done) { rows = x.value; break; } pieces++; }
  assert.ok(pieces >= 3); assert.equal(load(sql, () => 1, () => 'bbbb', rows).store.face(), load(sql, () => 1, () => 'bbbb').store.face());
});
test('records from before the day had a column of its own are brought along: nothing is lost, and the first look finds them', async () => {
  const sql = kept(longLife(3000)), before = load(sql, () => 1, () => 'b').store.face(), days = sql.all('SELECT id, day FROM rec ORDER BY id');
  const old = (s: string) => { const x = JSON.parse(s) as [string, string] | Record<string, Reg>; return Array.isArray(x) ? JSON.stringify(Object.fromEntries(x[1].split(' ').map((f) => [f, { at: x[0], src: x[0] }]))) : s; };
  for (const r of sql.all<{ id: string; stamps: string }>('SELECT id, stamps FROM rec')) sql.run('UPDATE rec SET stamps = ? WHERE id = ?', [old(r.stamps), r.id]);
  for (const s of ['DROP INDEX rec_day', 'ALTER TABLE rec DROP COLUMN day', 'PRAGMA user_version = 1']) sql.run(s);
  const after = load(sql, () => 1, () => 'b').store; assert.equal(after.face(), before); assert.deepEqual(sql.all('SELECT id, day FROM rec ORDER BY id'), days);
  assert.ok(days.some((d) => (d as { day: string }).day === '')); assert.ok([...after.recs.values()].some((r) => isThing(r) && r.role === 'note'));
});
test('while the records are read the page has its day; what is said or asked meanwhile waits, and nothing is drawn twice', async (t) => {
  const { port1, port2 } = new MessageChannel(), s = serve(port2 as unknown as Port), client = connect(port1 as unknown as Port), rest = () => new Promise((r) => { setTimeout(r, 30); }), until = async (yes: () => boolean) => { for (let i = 0; i < 300 && !yes(); i++) await rest(); await rest(); };
  t.after(() => { port1.close(); port2.close(); });
  const sql = kept(longLife(3000)), o = options(NOW, 'meera'), days: string[] = [], tracks: unknown[] = [], states: unknown[] = []; let told = false;
  client.status((x) => { states.push([x.ready, x.dayAt, x.sync]); }); client.watch('day', { day: TODAY }, (v) => { days.push(canon(v)); });
  const look = await firstLook(sql, o); s.look(nothingYet({ locale: 'en-IN', zone: IST }, look.status), look.day); client.watch('track', { page: 'money' }, (v) => { tracks.push(v); });
  const said = client.say('Dentist today at 9 pm').then((x) => { told = true; return x; }); await until(() => days.length > 0); assert.deepEqual([days.length, tracks.length, told], [1, 0, false]); assert.deepEqual(states, [[false, TODAY, 'none']]);
  const e = createEngine({ ...o, sql }); s.attach(e); await until(() => told); assert.ok(told, 'it was said once the records were there'); assert.equal((await said).state, 'done'); await until(() => tracks.length > 0 && days.length > 1); assert.equal(tracks.length > 0, true); assert.ok(days.length >= 2); assert.equal(new Set(days).size, days.length, 'the same day was not sent again');
  assert.equal([...e.store.haps()].filter((h) => h.act === 'said' && h.text === 'Dentist today at 9 pm').length, 1);
});
test('after a long absence the old values leave the history in pieces: a sentence is answered meanwhile, and a stop loses nothing that was done', async () => {
  const sql = nodeSql(), o = options(NOW, 'meera'); prepare(sql); save(sql, { store: longLife(3000) }); const old = (e: { store: Store }) => [...e.store.log.values()].filter((c) => !c.old && timeOf(c.at) / 1000 < NOW - MONTH).length;
  const onDisk = () => sql.all<{ n: number }>("SELECT count(*) AS n FROM log WHERE body LIKE '%\"v\":%'")[0].n, written: number[] = [], real = sql.transaction.bind(sql); sql.transaction = (all) => { written.push(all.length); real(all); };
  const all = onDisk(), first = createEngine({ ...o, sql }); assert.ok(all > 2000, `${all} changes with their values`); assert.ok(old(first) > 0 && onDisk() > all / 2, 'the first page did not wait for all of it');
  assert.equal((await first.say('Lunch 400')).state, 'done'); assert.ok(onDisk() > 1000, 'the answer did not wait for it either'); await new Promise((r) => { setTimeout(r, 180); }); first.stop(); const half = onDisk(); assert.ok(half < all - 400 && half > 500, `stopped in the middle, at ${half} of ${all}`);
  await new Promise((r) => { setTimeout(r, 120); }); assert.equal(onDisk(), half, 'nothing is written after the stop');
  const again = createEngine({ ...o, sql }); assert.ok(onDisk() < half, 'it goes on where it was'); for (let i = 0, last = -1; i < 100 && last !== onDisk(); i++) { last = onDisk(); await new Promise((r) => { setTimeout(r, 150); }); }
  assert.ok(Math.max(...written) <= 300, `at most ${Math.max(...written)} at once`); const limit = NOW - MONTH; again.stop();
  const whole = load(sql, () => 1, () => 'b').store; assert.equal([...whole.log.values()].filter((c) => !c.old && timeOf(c.at) / 1000 < limit).length, 0, 'in the end none is left'); assert.ok([...whole.log.values()].some((c) => !c.old), 'the last thirty days can still be undone');
  assert.equal(whole.face(), again.store.face()); assert.equal([...whole.haps()].filter((h) => h.act === 'said' && h.text === 'Lunch 400').length, 1);
});
// The shared laptop stops it twenty times.
test('fifty thousand records, stopped a hundred times while they are read: nothing is written, nothing is said about the whole, and no ring is handed over', async (t) => {
  const sql = nodeSql(), TIMES = process.env.CI ? 100 : 20, years = longLife(50_000); years.trim(NOW - MONTH); prepare(sql); save(sql, { store: years }); const o = options(NOW, 'meera'), start = { locale: 'en-IN', zone: IST }, written = () => sql.all<{ n: number }>('SELECT total_changes() AS n')[0].n, rest = () => new Promise<void>((r) => { setImmediate(r); });
  const before = createEngine({ ...o, sql }), rings: string[] = []; before.agenda((a) => { rings.push(canon(a)); }); await rest(); await before.idle(); const face = before.store.face(), had = written(), size = before.store.recs.size;
  const ports = [new MessageChannel()], client = connect(ports[0].port1 as unknown as Port); t.after(() => { for (const p of ports) { p.port1.close(); p.port2.close(); } });
  const heard = { rings: [] as string[], days: [] as string[], ready: [] as boolean[], answered: [] as string[] };
  client.agenda((a) => { heard.rings.push(canon(a)); }); client.watch('day', { day: TODAY }, (v) => { heard.days.push(canon(v)); }); client.status((s) => { heard.ready.push(s.ready); });
  const note = (what: string) => () => { heard.answered.push(what); };
  void client.once('find', { words: 'zebra' }).then(note('find')); void client.once('entries', {}).then(note('entries')); void client.run({ do: 'forgetEverything', sure: true }).then(note('forget'), () => { /* a command that was under way is not sent twice: the page says so */ }); const said = client.say('Call the plumber tomorrow', undefined, undefined, 'said:once'); void said.then(note('say'));
  let stops = 0; class Stop extends Error {}
  const open = async (at: number) => {
    const channel = new MessageChannel(); ports.push(channel); const s = serve(channel.port2 as unknown as Port); client.move(channel.port1 as unknown as Port); let pieces = 0;
    return { s, rows: await readFirst(sql, o, (x, day) => { s.look(nothingYet(start, x), day); }, async () => { await rest(); if (pieces++ === at) throw new Stop(); }).catch((e: unknown) => { if (!(e instanceof Stop)) throw e; stops++; return undefined; }) };
  };
  let pieces = 0; await readFirst(sql, o, () => {}, async () => { pieces++; }); assert.ok(pieces > 40, `${pieces} pieces`);
  for (let i = 0; i < TIMES; i++) await open(Math.floor((i / TIMES) ** 3 * pieces));
  assert.equal(stops, TIMES); assert.equal(written(), had, 'nothing was written'); assert.deepEqual([heard.rings, heard.answered], [[], []]); assert.ok(heard.ready.length > TIMES / 2 && heard.ready.every((x) => !x)); assert.equal(new Set(heard.days).size, 1);
  const { s, rows } = await open(-1); assert.equal(rows!.recs.length, size); const e = createEngine({ ...o, sql, rows: () => rows }); assert.equal(e.store.face(), face, 'the records are as they were'); s.attach(e); await said; for (let i = 0; i < 200 && !heard.rings.length; i++) await rest();
  assert.equal(heard.rings[0], rings[0], 'the rings are as they were'); assert.equal([...e.store.haps()].filter((h) => h.act === 'said' && h.text === 'Call the plumber tomorrow').length, 1); assert.equal(heard.ready.at(-1), true); assert.deepEqual(heard.answered.sort(), ['entries', 'find', 'say']);
});
/** A life of years as it opens after its first look: what is too old to be undone is still on the disk. `read` counts how often the disk was asked for it. */
async function opened(n = 6000) {
  const sql = nodeSql(), years = longLife(n); years.trim(NOW - MONTH); prepare(sql); save(sql, { store: years }); let read = 0; const all = sql.all.bind(sql); sql.all = ((q: string, args?: unknown[]) => { if (q.includes('AND key <=')) read++; return all(q, args); }) as typeof sql.all;
  const rows = (await readFirst(sql, options(NOW, 'meera'), () => {}, async () => {}))!; return { sql, rows, read: () => read, face: load(sql, () => 1, () => 'b').store.face() };
}
test('a sentence said as the day appears is answered and shown without the old half of the history, which comes when somebody asks for it', async () => {
  let made = 0; const { sql, rows, read } = await opened(), { e, ai } = await agreed({ ...options(NOW, 'meera'), sql, rows: () => rows, about: () => { made++; return {}; } }, DENTIST), days: string[] = [], logged = sql.all<{ n: number }>('SELECT count(*) AS n FROM log')[0].n; e.watch('day', { day: TODAY }, (v) => { days.push(canon(v)); }); e.status(() => {}); e.watch('bell', {}, () => {});
  assert.ok(rows.log.length < logged, `${rows.log.length} of ${logged} were read`); await new Promise((r) => { setTimeout(r, 20); }); const before = made, t = await e.say('Dentist today at 9 pm'); assert.equal(t.state, 'done'); assert.ok(days.at(-1)!.includes('Dentist'), 'the day shows it when the answer is there'); assert.equal(days.length, 2, 'and was drawn once for it'); assert.equal(made - before, 1, 'no page is made in the middle of it'); assert.equal((await ai.say(e, 'Lunch 400', [LUNCH])).state, 'done');
  assert.equal(read(), 0, 'nobody asked for it'); assert.equal((await e.run({ do: 'undo', change: t.change! })).ok, true); assert.ok(!days.at(-1)!.includes('Dentist'));
  const now = sql.all<{ n: number }>('SELECT count(*) AS n FROM log')[0].n; assert.equal(e.store.log.size, now, 'all of it is there for who asks'); assert.ok(read() > 0); e.stop();
  assert.equal(load(sql, () => 1, () => 'b').store.face(), e.store.face());
});
test('what was taken back long ago is tidied when the old half has come, and does not fetch it', async () => {
  const sql = nodeSql(), years = longLife(6000), old = [...years.recs.values()].find((r) => !isThing(r) && r.id.startsWith('past') && r.via === 'said')!.id;
  years.commit('meera', [{ id: old, gone: true }]); prepare(sql); save(sql, { store: years });
  const at = NOW + 40 * 24 * HOUR, before = load(sql, () => at, () => 'b'); before.store.trim(at - MONTH); save(sql, before); const rows = (await readFirst(sql, options(at, 'meera'), () => {}, async () => {}))!, e = createEngine({ ...options(at, 'meera'), sql, rows: () => rows });
  assert.ok(e.store.log.waits); await new Promise((r) => { setTimeout(r, 120); }); assert.ok(e.store.log.waits, 'the opening does not wait for it'); assert.ok(e.store.recs.get(old)?.gone);
  await e.ready(() => new Promise<void>((r) => { setImmediate(r); })); for (let i = 0; i < 40 && e.store.recs.has(old); i++) await new Promise((r) => { setTimeout(r, 25); }); assert.ok(!e.store.recs.has(old)); e.stop();
});
test('the old half comes piece by piece in a quiet moment, never while a sentence is read, and not after a stop', async () => {
  const { sql, rows, read } = await opened(), breath = () => new Promise<void>((r) => { setImmediate(r); }), { e } = await agreed({ ...options(NOW, 'meera'), sql, rows: () => rows }, LUNCH);
  let begun = -1, ended = -1, n0 = 0, sentence: Promise<unknown> | undefined;
  await e.ready(async () => { await breath(); if (read() === 1 && !sentence) { begun = read(); sentence = e.say('Lunch 400').then(() => { ended = read(); }); } n0++; }); assert.ok(n0 > 3 && begun === 1); assert.equal(ended, begun, 'nothing was read while the sentence was'); assert.ok(read() >= 3, `${read()} pieces`); const n = read(); assert.equal(e.store.log.size, sql.all<{ n: number }>('SELECT count(*) AS n FROM log')[0].n); assert.equal(read(), n, 'it was there already'); e.stop();
  const b = await opened(), o = { ...options(NOW, 'meera'), sql: b.sql, rows: () => b.rows }, x = createEngine({ ...o }); let breaths = 0; const during = x.ready(async () => { await breath(); if (++breaths === 3) x.stop(); }); await during; assert.equal(b.read(), 0, 'after a stop the disk is somebody else\'s');
});
test('a reading of the old half that fails begins again, and half of it never passes for all', async () => {
  const { sql, rows, face } = await opened(), all = sql.all.bind(sql); let n = 0; sql.all = ((q: string, args?: unknown[]) => { if (q.includes('AND key <=') && ++n === 2) throw new Error('the disk is busy'); return all(q, args); }) as typeof sql.all;
  const { store } = load(sql, () => 1, () => 'b', rows); assert.throws(() => store.log.size, /busy/); assert.equal(store.face(), face); assert.equal(store.log.size, all<{ n: number }>('SELECT count(*) AS n FROM log')[0].n);
});
/** Two engines on the same disk: one read everything, for the other the old half of the history is still there. Nobody writes. */
test('whatever is asked first, about today, about years ago, or in a search, the answer is that of an engine that had read everything', async () => {
  const { sql } = await opened(3000), o = { ...options(NOW, 'meera'), sql, reading: () => new Promise<never>(() => {}) }, whole = createEngine({ ...o }), olds = [...whole.store.log.values()].filter((c) => c.old), old = olds[Math.floor(olds.length / 2)], day = '2026-07-14', month = '2026-07';
  assert.ok(olds.length > 2000); const past = [...whole.store.haps()].filter((h) => h.when.day === day), said = past.find((h) => h.act === 'said')!, note = [...whole.store.things('note')].at(-1)!;
  const asks: [ViewName, In<ViewName>][] = [...ALL.flatMap(([v, ins]) => ins.map((i): [ViewName, In<ViewName>] => [v, i])), ['day', { day }], ['words', { day }], ['night', { day }], ['said', { id: said.id }], ['turn', { id: said.id }], ['used', { answer: said.id }], ['changed', { change: old.at }], ['planned', { change: old.at }], ['entries', { month }], ['find', { words: said.text!.split(' ').slice(3, 5).join(' ') }], ['find', { words: note.name }], ['note', { id: note.id }]];
  const rowsOf = () => { const g = reading(sql, NOW - MONTH); for (;;) { const x = g.next(); if (x.done) return x.value; } }; let found = 0; for (const [view, input] of asks) {
    const rows = rowsOf(); assert.ok(rows.log.length < olds.length && rows.recs.length === whole.store.recs.size, 'every record is there, and not every change');
    const half = createEngine({ ...o, rows: () => rows }), a = canon(await half.once(view, input as never)); assert.equal(a, canon(await whole.once(view, input as never)), `${view} ${canon(input)}`); if (view === 'find' && /"id":"past/.test(a)) found++;
    half.stop();
  }
  const july = { month: '2026-07' }, asked = (said: string, q: Partial<Query>): Query => ({ do: 'ask_records', what: '', when: {}, said, ...q }) as Query; let answers = 0;
  for (const q of [asked('What did I spend in July?', { when: july }), asked('How many steps in July?', { what: 'steps', when: july }), asked('What did I say about the balcony?', { do: 'ask_words', what: 'balcony' }), asked('When did I last run?', { what: 'run' }), asked('Did I ever mention a zebra?', { do: 'ask_words', what: 'zebra' }), asked(`What do I know about ${note.name}?`, { do: 'ask_known', what: note.name })]) {
    const half = createEngine({ ...o, rows: () => rowsOf() }), a = look(half.ctx(), q); assert.equal(canon(a), canon(look(whole.ctx(), q)), q.said); if (a.found.length || a.sums.length) answers++; half.stop();
  }
  assert.ok(found >= 1 && answers >= 4, `${found} searches and ${answers} questions found something`); whole.stop();
});
test('what was said goes first: the sentence that waited is answered before the pages are drawn anew, and they are drawn once for it', async (t) => {
  const { port1, port2 } = new MessageChannel(), s = serve(port2 as unknown as Port), client = connect(port1 as unknown as Port); t.after(() => { port1.close(); port2.close(); });
  const { e } = await agreed({ ...options(NOW, 'meera'), sql: kept(longLife(3000)) }, DENTIST), order: string[] = [], days: string[] = [], draws = e.watch.bind(e), says = e.say.bind(e);
  e.watch = ((...x: Parameters<typeof draws>) => { order.push('page'); return draws(...x); }) as typeof draws; e.say = ((...x: Parameters<typeof says>) => { order.push('sentence'); return says(...x); }) as typeof says;
  client.watch('day', { day: TODAY }, (v) => { days.push(canon(v)); }); let came = false; port2.on('message', (m: { k?: string }) => { if (m.k === 'say') came = true; }); const said = client.say('Dentist today at 9 pm'); for (let i = 0; i < 1000 && !came; i++) await new Promise((r) => { setTimeout(r, 5); }); assert.ok(came); s.attach(e); assert.equal((await said).state, 'done');
  assert.deepEqual(order, ['sentence', 'page']); assert.deepEqual(days.map((d) => d.includes('Dentist')), [true], 'the day comes once, and the sentence stands on it'); e.stop();
});
test('while a model reads, the pages show at once what stands already', async () => {
  let answer = () => {}, asked = false, made = 0; const e = bare({ ...options(NOW, 'meera'), sql: kept(longLife(100)), about: () => { made++; return {}; }, relay: () => new Promise((yes) => { asked = true; answer = () => { yes({ ok: false, why: 'late' }); }; }) }); await e.run({ do: 'connect', source: 'model', on: true });
  e.status(() => {}); await e.idle(); await new Promise((r) => { setTimeout(r, 20); }); const before = made, said = e.say('Paid 600 for dinner with Asha'); for (let i = 0; i < 300 && !asked; i++) await new Promise((r) => { setTimeout(r, 5); }); assert.ok(asked);
  await new Promise((r) => { setTimeout(r, 200); }); assert.ok(made > before, 'drawn while it is being read, and not only after the longest wait'); answer(); await said; await e.idle(); e.stop();
});
test('whether there is a vault is asked of the disk once, and again only when it was written there', async () => {
  const sql = kept(longLife(100)), all = sql.all.bind(sql); let asked = 0; sql.all = ((q: string, args?: unknown[]) => { if (q.includes('sync_slot')) asked++; return all(q, args); }) as typeof sql.all;
  const joins = { base: 'https://app.example', host: 'app.example', name: 'Laptop', seeds: { load: async () => null, save: async () => {} }, transport: async () => { throw new Error('offline'); } } as never, e = createEngine({ ...options(NOW, 'meera'), sql, joins });
  e.status(() => {}); await e.idle(); await e.once('day', { day: TODAY }); const once = asked; assert.ok(once > 0); for (let i = 0; i < 20; i++) await e.once('day', { day: TODAY }); assert.equal(asked, once);
  e.change(() => {}, () => [{ sql: 'CREATE TABLE IF NOT EXISTS sync_slot (name TEXT PRIMARY KEY, body BLOB NOT NULL) WITHOUT ROWID' }]); await e.once('day', { day: TODAY }); assert.ok(asked > once, 'what was written is seen at the next look'); e.stop();
});
test('the rules for tablets wait until somebody was answered, and then they come', async () => {
  const order: string[] = [], real = await import('../src/reading.ts'), store = new Store('aaaa', () => NOW * 1000), sql = kept(store), e0 = createEngine({ ...options(NOW, 'me'), sql }); await e0.say('BP tablet every day at 9 am'); await e0.idle(); e0.stop();
  const e = createEngine({ ...options(NOW, 'me'), sql, shown: new Promise<void>(() => {}), reading: async () => ({ ...real, warm: async () => { order.push('tablets'); } }) }); await e.say('Lunch 400').then(() => { order.push('answer'); }); await e.idle(); await new Promise((r) => { setTimeout(r, 300); }); assert.deepEqual(order, ['answer']); await new Promise((r) => { setTimeout(r, 900); }); assert.deepEqual(order, ['answer', 'tablets']); e.stop();
});
test('a record of which only the stamps are left keeps its own name', () => {
  const sql = kept(longLife(50)), [one, two] = sql.all<{ id: string }>('SELECT id FROM rec LIMIT 2'); for (const { id } of [one, two]) sql.run('UPDATE rec SET body = NULL WHERE id = ?', [id]);
  const { store } = load(sql, () => 1, () => 'b'); for (const { id } of [one, two]) { assert.equal(store.recs.has(id), false); assert.ok(store.regs.get(id), id); }
});
test('what is only made ready for later waits a second after an answer, and for nothing where nobody spoke', async () => {
  // waits: a second of quiet after an answer, and none where nobody spoke
  const breath = () => new Promise<void>((r) => { setImmediate(r); }), real = await import('../src/reading.ts'); let practised = 0; const reading = async () => ({ ...real, practise: async (quiet: () => Promise<void>) => { await quiet(); practised = performance.now(); } });
  // waits: for nothing, half a second at most
  const calm = createEngine({ ...options(NOW, 'me'), sql: kept(longLife(50)), reading }); await calm.idle(); let from = performance.now(); await calm.ready(breath); assert.ok(practised - from < 500, `${practised - from}`); calm.stop();
  // waits: the second after the last answer
  const e = createEngine({ ...options(NOW, 'me'), sql: kept(longLife(50)), reading }); await e.say('Lunch 400'); from = performance.now(); const ready = e.ready(breath); await new Promise((r) => { setTimeout(r, 400); }); await e.say('Dinner 900'); const second = performance.now(); await ready; assert.ok(practised - second > 900 && practised - from > 1300, `${practised - second}`); e.stop();
});
