// node --expose-gc packages/engine/tools/measure.ts [records]   How long the engine takes on a big life: Meera's month, and years of ordinary days before it.
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Engine } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { ALL } from '../test/every-view.ts';
import { nodeSql } from '../test/node-sql.ts';
import { prepare, save } from '../src/saved.ts';
import { longLife, NOW } from './life.ts';

const COUNT = Number(process.argv[2] ?? 50_000), dir = mkdtempSync(join(tmpdir(), 'measure-')), file = join(dir, 'life.db');
const print = (what: string, ms: number | string) => process.stdout.write(`${what.padEnd(46)} ${typeof ms === 'number' ? `${ms.toFixed(ms < 10 ? 1 : 0)} ms` : ms}\n`);
const time = async <T>(work: () => T | Promise<T>): Promise<[number, T]> => { const t = performance.now(), out = await work(); return [performance.now() - t, out]; };
const middle = async (n: number, work: () => unknown): Promise<number> => { const all: number[] = []; for (let i = 0; i < n; i++) all.push((await time(work))[0]); return all.sort((a, b) => a - b)[n >> 1]; };

/** With --expose-gc: only what is still in use. */
const held = (): number => { const { gc } = globalThis as { gc?: () => void }; gc?.(); gc?.(); return process.memoryUsage().heapUsed / 1e6; };
const options = { clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' };
try {
  // In a block of its own, so that the life it was written from is not counted as the engine's.
  { const store = longLife(COUNT); print('records', String(store.recs.size)); print('changes in the log', String(store.log.size)); const sql = nodeSql(file); prepare(sql); print('written for the first time', (await time(() => { save(sql, { store }); }))[0]); sql.db.close(); print('size on disk', `${(statSync(file).size / 1e6).toFixed(0)} MB`); }
  { const e = createEngine({ rules: true, ...options, sql: nodeSql(file) }); await e.idle(); }                      // the first start of the day tidies the log, and later ones do not
  const before = held();
  const [start, e] = await time<Host>(() => createEngine({ rules: true, ...options, sql: nodeSql(file) })); print('start from disk', start); print('memory after that, with its rubbish', `${(process.memoryUsage().heapUsed / 1e6 - before).toFixed(0)} MB`); print('memory that it holds', `${(held() - before).toFixed(0)} MB`);
  const once = (x: Engine, v: (typeof ALL)[number][0], i: object) => x.once(v, i as never);
  print('the first day', (await time(() => once(e, 'day', { day: '2026-12-17' })))[0]); print('a day', await middle(9, () => once(e, 'day', { day: '2026-12-17' }))); print('a week', await middle(9, () => once(e, 'week', { day: '2026-12-17' })));
  for (const words of ['Goa budget', 'mango', 'zebra', 'balcny']) print(`search: ${words}`, await middle(5, () => once(e, 'find', { words })));
  const [plan, d] = await time(() => e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' })); print('plan a week and write it', plan); print('the page of that plan', (await time(() => once(e, 'planned', { change: d.change! })))[0]);
  for (const v of ['day', 'week', 'tasks', 'bell'] as const) e.watch(v, ALL.find(([k]) => k === v)![1][0] as never, () => {}); e.status(() => {}); e.agenda(() => {}); await Promise.resolve();
  print('tick a task, with six things drawn', (await time(() => e.run({ do: 'tick', id: 'electricity', done: true })))[0]); print('what rings', await middle(5, () => new Promise<void>((done) => { const stop = e.agenda(() => { done(); }); queueMicrotask(stop); })));
  const slow: [string, number][] = []; for (const [v, ins] of ALL) for (const i of ins) slow.push([`${v} ${JSON.stringify(i)}`, await middle(3, () => once(e, v, i as object))]); for (const [v, ms] of slow.sort((a, b) => b[1] - a[1]).slice(0, 6)) print(`slowest pages: ${v}`, ms);
  print('memory that it holds in the end', `${(held() - before).toFixed(0)} MB`);
} finally { rmSync(dir, { recursive: true, force: true }); }
