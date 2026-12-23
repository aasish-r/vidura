// What was forgotten is gone from the bytes of the file too, not only from its tables, by the next day.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const DAY = 86_400_000;
function device(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const dir = mkdtempSync(path.join(tmpdir(), 'renew-')), file = path.join(dir, 'life.db'), sql = nodeSql(file); t.after(() => { sql.db.close(); rmSync(dir, { recursive: true, force: true }); });
  let time = Date.UTC(2026, 11, 17, 11), renewed = 0, full = false; const run = sql.run.bind(sql); sql.run = (q, a) => { if (q === 'VACUUM') { if (full) throw new Error('database or disk is full'); renewed++; } run(q, a); };
  const start = () => createEngine({ clock: () => time, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera', sql });
  const quiet = async (ms = 60_000) => { for (let i = 0; i < ms; i += 500) { t.mock.timers.tick(500); await new Promise((r) => { setImmediate(r); }); } };
  return { start, quiet, sql, day() { time += DAY; }, raw: () => readFileSync(file).toString('latin1').toLowerCase().split('zorblax').length - 1, times: () => renewed, full(yes: boolean) { full = yes; } };
}
/** Notes of all lengths, so that the database has to move them about. */
const notes = (n: number, word: string): Rec[] => Array.from({ length: n }, (_, i) => ({ id: `${word.slice(-3)}${i}`, role: 'note', name: `${word} ${i}`, text: `${word} mango `.repeat(1 + ((i * 37) % 90)), by: 'meera', via: 'typed', made: '2026-12-17T10:00' }) as never);

test('what was forgotten is gone from the bytes of the file at the next tidying, and everything else is there', async (t) => {
  const d = device(t), e = d.start(); await d.quiet(); e.change(() => e.store.commit('meera', [...notes(150, 'zorblax'), ...notes(150, 'lantern')] as never)); assert.ok(d.raw() > 100);
  for (let i = 0; i < 150; i += 3) e.change(() => e.store.forget([0, 1, 2].map((k) => `lax${(i + k) * 7 % 150}`), 'meera')); assert.ok(![...e.store.recs.keys()].some((x) => x.startsWith('lax')));
  assert.ok(d.raw() > 0, 'pieces of it are between the rows: without them this test would say nothing'); const face = e.store.face();
  d.day(); e.tick(); await d.quiet(); assert.equal(d.raw(), 0); assert.equal(d.times(), 1); e.stop(); const again = d.start(); assert.equal(again.store.face(), face); assert.equal(again.store.recs.size >= 150, true); again.stop();
});
test('the file is written anew only when something was forgotten since the last time', async (t) => {
  const d = device(t); let e = d.start(); await d.quiet(); e.change(() => e.store.commit('meera', notes(5, 'lantern') as never)); d.day(); e.tick(); await d.quiet(); assert.equal(d.times(), 0, 'nothing was forgotten');
  e.change(() => e.store.forget('ern1', 'meera')); d.day(); e.tick(); await d.quiet(); assert.equal(d.times(), 1); d.day(); e.tick(); await d.quiet(); e.stop(); e = d.start(); await d.quiet(); assert.equal(d.times(), 1, 'also after a new start'); e.stop();
});
test('it waits until nobody has asked for anything for some seconds', async (t) => {
  const d = device(t), e = d.start(); await d.quiet(); e.change(() => e.store.commit('meera', notes(5, 'lantern') as never)); e.change(() => e.store.forget('ern1', 'meera')); d.day(); e.tick();
  for (let i = 0; i < 20; i++) { await d.quiet(2000); if (i % 3 === 0) await e.once('day', { day: '2026-12-18' }); else if (i % 3 === 1) await e.run({ do: 'write', text: `one ${i}` }); else { e.watch('bell', {}, () => {})(); } } assert.equal(d.times(), 0, 'somebody is there'); await d.quiet(); assert.equal(d.times(), 1); e.stop();
});
test('a disk without room, or a stop before it: the records are as they were, and it is tried again the next day', async (t) => {
  const d = device(t); let e = d.start(); await d.quiet(); e.change(() => e.store.commit('meera', notes(5, 'lantern') as never)); e.change(() => e.store.forget('ern1', 'meera')); const face = e.store.face(); d.full(true); d.day(); e.tick(); await d.quiet(); assert.equal(e.store.face(), face); assert.equal(d.times(), 0);
  d.full(false); await d.quiet(); assert.equal(d.times(), 0, 'not over and over on the same day'); d.day(); e.tick(); await d.quiet(1000); e.stop(); await d.quiet(); assert.equal(d.times(), 0, 'it was stopped'); e = d.start(); await d.quiet(); assert.equal(d.times(), 1); assert.equal(e.store.face(), face); e.stop();
});
