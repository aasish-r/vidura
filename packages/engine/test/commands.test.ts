import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing, wrong, type Happening, type Thing } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import type { Command, Go } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';
import { forgetAll } from './twice.ts';

const said = 'said1', lunch = 'lunch';
/** One of every command that can be undone, and what must be true after it. */
const each: [Command, (e: Host) => unknown][] = [
  [{ do: 'tick', id: 'electricity', done: true }, (e) => { const h = e.store.touching('electricity').find((x) => x.act === 'do' && x.state === 'done')!; assert.equal(h.effects.find((x) => x.thing === 'bills')?.n, 184_000, 'a paid bill is an entry'); assert.equal(e.store.thing('electricity').state, 'done'); }],
  [{ do: 'tick', id: 'dinner@2026-12-17', done: true }, (e) => assert.equal((e.store.get('dinner@2026-12-17') as Happening).when.start, '2026-12-17T16:42')],
  [{ do: 'move', id: 'call1', day: '2026-12-18' }, (e) => assert.equal((e.store.get('call1') as Happening).when.start, '2026-12-18T21:00')],
  [{ do: 'move', id: 'call1', day: null }, (e) => assert.equal(e.store.get('call1'), undefined)],
  [{ do: 'move', id: 'guitar@2026-12-18', day: null }, (e) => assert.equal(e.store.between('2026-12-18', '2026-12-18').find((h) => h.id === 'guitar@2026-12-18')!.state, 'skipped', 'the rule must not put it back')],
  [{ do: 'move', id: 'flights', day: '2026-12-22', at: '19:00' }, (e) => assert.equal((e.store.get('plan:flights') as Happening).when.start, '2026-12-22T19:00')],
  [{ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }, (e) => assert.ok(e.store.get('plan:flights'))],
  [{ do: 'edit', id: 'electricity', set: { amount: 200_000, minutes: 10 } }, (e) => { const t = e.store.thing('electricity'); assert.deepEqual([t.minutes, t.does!.map((x) => x.n)], [10, [-200_000, 200_000]]); }],
  [{ do: 'edit', id: 'electricity', set: { due: null } }, (e) => assert.equal(e.store.thing('electricity').due, undefined)],
  [{ do: 'edit', id: lunch, set: { amount: 45_000, into: 'shopping' } }, (e) => assert.deepEqual((e.store.get(lunch) as Happening).effects.filter((x) => x.n! > 0).map((x) => [x.thing, x.n]), [['shopping', 45_000]])],
  [{ do: 'edit', id: 'k1', set: { text: 'You live in Pune.' } }, (e) => { const n = [...e.store.things()].find((t) => t.replaces === 'k1')!; assert.equal(n.text, 'You live in Pune.'); assert.equal(e.store.thing('k1').state, 'dropped'); assert.ok(!e.store.thing('k1').always); assert.ok(n.always); }],
  [{ do: 'answer', id: 'q-hotstar', key: 'way:1' }, (e) => { assert.equal((e.store.get('renew') as Happening).state, 'skipped'); assert.equal(e.store.thing('q-hotstar').question!.right, true); }],
  [{ do: 'answer', id: 'flights', key: 'at:2026-12-22T19:00' }, (e) => { const h = e.store.get('plan:flights') as Happening; assert.deepEqual([h.thing, h.when.start], ['flights', '2026-12-22T19:00']); }],
  [{ do: 'always', id: 'k1', on: false }, (e) => assert.equal(e.store.thing('k1').always, undefined)],
  [{ do: 'wrong', answer: said, id: 'k8', how: 'untrue' }, (e) => assert.equal(e.store.thing('k8').state, 'dropped')],
  [{ do: 'wrong', answer: said, id: 'k8', how: 'not-for-this' }, (e) => { assert.ok(e.store.get(`not:${said}:k8`)); assert.equal(e.store.thing('k8').state, undefined); }],
  [{ do: 'write', text: 'Rasam\nTamarind the size of a lime.', goal: 'goa' }, (e) => { const n = [...e.store.things()].find((t) => t.text?.startsWith('Rasam'))!; assert.deepEqual([n.name, n.parent, n.role], ['Rasam', 'goa', 'note']); }],
  [{ do: 'address', as: 'sir' }, (e) => assert.equal(e.ctx().address, 'sir')], [{ do: 'address', as: '' }, (e) => assert.equal(e.ctx().address, '')],
  [{ do: 'connect', source: 'mail', on: true }, (e) => assert.equal(e.store.thing('reads:mail').state, 'open')],
  [{ do: 'file', name: 'a.pdf', type: 'application/pdf', bytes: new Uint8Array([1]) }, (e) => assert.ok([...e.store.things()].some((t) => t.role === 'file' && t.name === 'a.pdf'))],
];
for (const [cmd, holds] of each) test(`${JSON.stringify(cmd).slice(0, 80)}: one change, one undo`, async () => {
  const sql = nodeSql(), e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera', records: meera(), sql }), face = e.store.face(), log = e.store.log.size;
  const d = await e.run(cmd); assert.ok(d.ok, d.line); assert.ok(d.change); assert.equal(e.store.log.size, log + 1, 'one change'); holds(e);
  for (const r of e.store.recs.values()) if (!r.gone) assert.deepEqual(wrong(r, e.store.get), []);
  const u = await e.run({ do: 'undo', change: d.change! }); assert.ok(u.ok); assert.ok(u.what, 'and it says of what'); assert.equal(e.store.face(), face); assert.equal(e.store.log.size, log + 2);
});
test('an undo names what it took back, and says how many more there were', async () => {
  const of = async (cmd: Command) => { const e = demoEngine(); return (await e.run({ do: 'undo', change: (await e.run(cmd)).change! })).what; };
  assert.equal(await of({ do: 'tick', id: 'electricity', done: true }), 'Pay the electricity bill');
  assert.match((await of({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }))!, /^Book the flights and [2-9] more$/);
  const e = demoEngine(), t = await e.say('Lunch 400'); assert.equal((await e.run({ do: 'undo', change: t.change! })).what, 'Lunch 400', 'not the sentence as well');
});

test('what cannot be done is refused whole, and writes nothing', async () => {
  const e = demoEngine(), n = e.store.log.size, bad: Command[] = [{ do: 'tick', id: 'nobody', done: true }, { do: 'edit', id: 'electricity', set: { minutes: 10, state: 'done' } }, { do: 'edit', id: 'electricity', set: { minutes: 2.5 } }, { do: 'edit', id: 'electricity', set: { constructor: 1 } }, { do: 'edit', id: 'electricity', set: { due: { day: '2026-02-30' } } }, { do: 'edit', id: lunch, set: { amount: 0 } }, { do: 'edit', id: lunch, set: { into: 'account' } },
    { do: 'answer', id: 'q-hotstar', key: 'way:9' }, { do: 'answer', id: 'flights', key: 'at:2020-01-01T10:00' }, { do: 'write', text: '  ' }, { do: 'write', id: 'electricity', text: 'x' }, { do: 'always', id: 'electricity', on: true }, { do: 'pin', answer: said, page: 'body' }, { do: 'seal', kind: 'pin', value: '1234' }, { do: 'undo', change: 'none' }, { do: 'forget', id: 'nobody' }];
  for (const c of bad) assert.equal((await e.run(c)).ok, false, JSON.stringify(c)); assert.equal(e.store.log.size, n);
});
test('the card holds twenty lines and says so', async () => {
  const e = demoEngine(); e.store.commit('meera', Array.from({ length: 12 }, (_, i): Thing => ({ id: `x${i}`, role: 'known', name: `line ${i}`, about: 'meera', by: 'meera', via: 'said' }))); let ok = 0, line = '';
  for (let i = 0; i < 12; i++) { const d = await e.run({ do: 'always', id: `x${i}`, on: true }); if (d.ok) ok++; else line = d.line!; }
  assert.equal([...e.store.things()].filter((t) => t.always).length, 20); assert.equal(ok, 10); assert.match(line, /20 lines/);
});
test('forget: the record, its days, its history and its search entry are gone, and no undo brings them back', async () => {
  const sql = nodeSql(), e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera', records: meera(), sql });
  const w = await e.run({ do: 'write', text: 'xylophone lessons' }), id = (w.go as Extract<Go, { to: 'note' }>).id; await e.run({ do: 'write', id, text: 'xylophone lessons on Friday' }); const d = await e.run({ do: 'forget', id }); assert.ok(d.ok); assert.equal(d.change, undefined);
  assert.equal(e.store.get(id), undefined); assert.ok(!JSON.stringify([...e.store.log.values()]).includes('xylophone')); assert.equal(sql.all('SELECT * FROM rec WHERE body LIKE ?', ['%xylophone%']).length, 0); assert.equal(sql.all("SELECT * FROM words WHERE words MATCH 'xylophone'").length, 0); assert.equal(sql.all('SELECT * FROM log WHERE body LIKE ?', ['%xylophone%']).length, 0);
  await e.run({ do: 'undo', change: w.change! }); assert.equal(e.store.get(id), undefined);
});
test('forgetting a task takes its plan with it, and money that moved stays', async () => {
  const e = demoEngine(); await e.run({ do: 'tick', id: 'electricity', done: true }); const paid = e.store.touching('bills').length; await e.run({ do: 'move', id: 'flights', day: '2026-12-22' }); await e.run({ do: 'forget', id: 'flights' }); await e.run({ do: 'forget', id: 'electricity' });
  assert.equal(e.store.get('plan:flights'), undefined); assert.equal(e.store.touching('bills').length, paid); const d = await e.once('day', { day: '2026-12-17' }); assert.ok([...d.above, ...d.today, ...d.below].every((r) => r.name));
});
test('an undo leaves alone what was changed since, and names it', async () => {
  const e = demoEngine(), p = await e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }); await e.run({ do: 'move', id: 'plan:flights', day: '2026-12-30' }); const u = await e.run({ do: 'undo', change: p.change! });
  assert.match(u.line!, /except Book the flights/); assert.equal((e.store.get('plan:flights') as Happening).when.day, '2026-12-30'); assert.equal(e.store.get('plan:stay'), undefined);
});
test('sealing: the value goes to the lock and to nowhere else', async () => {
  const got: string[] = [], sql = nodeSql(), e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera', records: meera(), sql, seal: async (k, v) => { got.push(k, v); } });
  assert.ok((await e.run({ do: 'seal', kind: 'mobile', value: '55501 23456' })).ok); assert.deepEqual(got, ['mobile', '55501 23456']); assert.equal(e.store.thing('sealed:mobile').sealed, true);
  const all = JSON.stringify([sql.all('SELECT * FROM rec'), sql.all('SELECT * FROM log'), sql.all('SELECT text, fold FROM words')]); assert.ok(!all.includes('55501') && !all.includes('23456'));
  assert.deepEqual(await demoEngine().run({ do: 'seal', kind: 'mobile', value: '55501 23456' }), { ok: false, line: 'There is no lock on this device yet, so I did not keep that number.' });
});
test('export: one page with every record in it, readable, safe to open, and with no sealed value', async () => {
  const e = demoEngine(); await e.run({ do: 'write', text: '<script>alert(1)</script> & more' }); const f = (await e.run({ do: 'export' })).file!, html = new TextDecoder().decode(f.bytes); assert.equal(f.name, 'vidura-2026-12-17.html');
  assert.ok(!html.includes('<script>alert')); assert.ok(!html.includes('<script'), 'nothing in it can run');
  for (const r of e.store.recs.values()) if (!r.gone && isThing(r)) assert.ok(html.includes(r.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')), r.id);
});
test('forget everything: an empty life, and the answers of a first day', async () => {
  const e = demoEngine(); assert.ok((await forgetAll(e)).ok); assert.equal(e.store.recs.size, 0); assert.equal(e.store.log.size, 0); const d = await e.once('day', { day: '2026-12-17' }); assert.equal(d.empty, 'Nothing yet. Tell me one thing that has to happen this week.');
});
