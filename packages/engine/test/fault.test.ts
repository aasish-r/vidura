// A mistake of ours leaves a trace on this device: when, which version, which kind and where. Never what it said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST, meera, NOW } from '@vidura/core/demo';
import { faultIn, faultOf, isMistake, type Mistake, withMistake } from '../src/fault.ts';
import { createEngine } from '../src/host.ts';
import { kept } from '../src/saved.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';
import { forgetAll } from './twice.ts';

const base = { clock: () => NOW * 60_000, random: (k: number) => crypto.getRandomValues(new Uint8Array(k)), zone: IST, locale: 'en-IN', made: 'abc1234' };
type E = ReturnType<typeof createEngine>;
/** What this device keeps of them, beside the records. */
const noted = (sql: NodeSql): Mistake[] => kept<Mistake[]>(sql, 'mistakes') ?? [];
const rest = () => new Promise((r) => { setTimeout(r, 20); });
/** What is thrown on its own is caught here, as the browser would report it. */
async function thrown(work: () => Promise<void>): Promise<string[]> { const seen: string[] = [], real = globalThis.queueMicrotask; globalThis.queueMicrotask = (f) => { real(() => { try { f(); } catch (e) { seen.push((e as Error).message); } }); }; try { await work(); await rest(); } finally { globalThis.queueMicrotask = real; } return seen; }

test('the kind and the place, and nothing that was said', () => {
  const what = faultOf(new TypeError('Meera owes 4,000')); assert.match(what, /^TypeError fault\.test\.ts:\d+:\d+$/); assert.ok(isMistake({ at: '2026-12-17T10', made: 'abc1234', what }));
  assert.equal(faultIn({ message: 'Uncaught RangeError: Meera owes', filename: 'https://x/assets/worker-aB_1.js?x', lineno: 3, colno: 9 }), 'RangeError worker-aB_1.js:3:9'); assert.equal(faultIn({ message: 'Meera: owes', filename: 'https://x/a.js', lineno: 1 }), 'Error a.js:1:0'); assert.equal(faultIn({ message: 'x' }), undefined);
  for (const bad of ['Meera owes 4,000', 'TypeError Meera owes', 'TypeError a.js:1:2 Meera', '']) assert.ok(!isMistake({ at: '2026-12-17T10', made: 'abc1234', what: bad }), bad); assert.ok(!isMistake({ at: 'Meera', made: '', what: 'Error' })); assert.ok(!isMistake({ at: '2026-12-17T10', made: 'Meera owes', what: 'Error' }));
});
test('ten at most, each once, the newest last', () => {
  let all: Mistake[] = []; for (let i = 0; i < 14; i++) all = withMistake(all, { at: '2026-12-17T10', made: 'a', what: `Error a.js:${i}:1` }); assert.equal(all.length, 10); assert.equal(all[0].what, 'Error a.js:4:1');
  const again = withMistake(all, { at: '2026-12-17T11', made: 'a', what: 'Error a.js:6:1' }); assert.equal(again.length, 10); assert.equal(again.at(-1)!.at, '2026-12-17T11'); assert.equal(withMistake(again, again.at(-1)!), again, 'nothing new, nothing to write');
});
test('a view that fails says so to the page that watches it, and to no other, and is noted on this device', async () => {
  const sql = nodeSql(), e = createEngine({ rules: true, ...base, records: meera(), sql }), said: string[] = [];
  let leave = () => {}; const loud = await thrown(async () => { leave = e.watch('nothing' as 'day', { day: '2026-12-17' }, () => said.push('drawn'), () => said.push('failed')); e.watch('tasks', { side: 'work' }, () => said.push('tasks'), () => said.push('tasks failed')); await rest(); });
  assert.deepEqual(loud, ['no such view: nothing'], 'and it is still thrown where it is seen'); assert.deepEqual(said.sort(), ['failed', 'tasks']);
  leave(); leave(); const all = noted(sql); assert.equal(all.length, 1); assert.match(all[0].what, /^Error host\.ts:\d+:\d+$/); assert.equal(all[0].made, 'abc1234'); assert.match(all[0].at, /^2026-12-17T\d\d$/);
  assert.ok(!JSON.stringify([...e.store.recs.values()]).includes('abc1234'), 'it is no record, so nothing copies it'); assert.equal(e.store.log.size, createEngine({ rules: true, ...base, sql }).store.log.size);
  await createEngine({ rules: true, ...base, sql }).run({ do: 'mistake', at: '2026-12-17T09', made: 'fff0000', what: 'Error a.js:1:2' }); assert.equal(noted(sql).length, 2, 'and a new start adds to it');
});
test('what could not be written down leaves a trace, and one that the page hands over is looked at first', async () => {
  const sql = nodeSql(), e = createEngine({ rules: true, ...base, records: meera(), sql }), real = sql.transaction.bind(sql); let full = true; sql.transaction = (s) => { if (full) throw new RangeError('disk of Meera'); real(s); };
  assert.equal((await e.run({ do: 'write', text: 'Rain at six' })).ok, false); full = false;
  assert.equal((await e.run({ do: 'mistake', at: '2026-12-17T09', made: 'fff0000', what: 'TypeError index-a.js:1:2' })).ok, true); assert.equal((await e.run({ do: 'mistake', at: '2026-12-17T09', made: 'fff0000', what: 'Meera owes 4,000' })).ok, false);
  const mistakes = noted(sql); assert.deepEqual(mistakes.map((m) => m.what.split(' ')[0]), ['RangeError', 'TypeError']); assert.ok(!JSON.stringify(mistakes).includes('Meera'));
});
test('"Forget everything" takes the mistakes along', async () => {
  const sql = nodeSql(), wipe = async () => { for (const t of ['kept', 'rec', 'log', 'words']) sql.db.exec(`DELETE FROM ${t}`); return true; }, e = createEngine({ rules: true, ...base, records: meera(), sql, wipe }); await e.run({ do: 'mistake', at: '2026-12-17T09', made: 'fff0000', what: 'Error a.js:1:1' }); assert.equal(noted(sql).length, 1);
  await forgetAll(e); assert.deepEqual(noted(sql), []);
  // Nor does this window write the old ones down again with the next.
  await e.run({ do: 'mistake', at: '2026-12-17T10', made: 'fff0000', what: 'Error b.js:1:1' }); assert.ok(noted(sql).every((m) => !m.what.includes('a.js')));
});
