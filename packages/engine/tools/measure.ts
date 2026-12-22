// node packages/engine/tools/measure.ts [records]   How long the engine takes on a big life: Meera's month, and years of ordinary days before it.
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addDays, type Happening, type Rec, Store } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import type { Engine } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { ALL } from '../test/every-view.ts';
import { nodeSql } from '../test/node-sql.ts';

const COUNT = Number(process.argv[2] ?? 50_000), NOW = Date.UTC(2026, 11, 17, 11, 12), dir = mkdtempSync(join(tmpdir(), 'measure-')), file = join(dir, 'life.db');
const print = (what: string, ms: number | string) => process.stdout.write(`${what.padEnd(46)} ${typeof ms === 'number' ? `${ms.toFixed(ms < 10 ? 1 : 0)} ms` : ms}\n`);
const time = async <T>(work: () => T | Promise<T>): Promise<[number, T]> => { const t = performance.now(), out = await work(); return [performance.now() - t, out]; };
const middle = async (n: number, work: () => unknown): Promise<number> => { const all: number[] = []; for (let i = 0; i < n; i++) all.push((await time(work))[0]); return all.sort((a, b) => a - b)[n >> 1]; };

/** Twenty-four things a day: what a person says, pays, does and is measured by. */
const WORDS = 'rain balcony market train letter window garden office kitchen music doctor ticket lunch cousin temple harbour monsoon blanket mango bicycle'.split(' ');
function past(n: number): Rec[] {
  const out: Rec[] = [], word = (i: number) => WORDS[(i * 7919) % WORDS.length], base = { by: 'meera', act: 'do' as const, state: 'done' as const };
  for (let i = 0; out.length < n; i++) {
    const day = addDays('2026-08-31', -Math.floor(i / 24)), at = `${day}T${String(8 + (i % 12)).padStart(2, '0')}:15`, id = `past${i}`, text = `${word(i)} ${word(i + 3)} ${word(i * 5 + 1)}`;
    const h = (more: Partial<Happening>): Happening => ({ id, ...base, via: 'said', text, when: { day, start: at }, effects: [], ...more });
    out.push(i % 6 === 0 ? h({ act: 'said', text: `Went to the ${text} and it was a long day, ${word(i + 9)} again` }) : i % 6 === 1 ? h({ via: 'read', when: { day }, effects: [{ thing: 'account', kind: 'moves', n: -(10_000 + i), unit: 'INR' }, { thing: i % 4 ? 'food' : 'travel', kind: 'moves', n: 10_000 + i, unit: 'INR' }] })
      : i % 6 === 2 ? h({ via: 'measured', when: { day }, effects: [{ thing: 'steps', kind: 'reads', n: 6_000 + (i % 3_000), unit: 'count' }] }) : i % 6 === 3 ? { id, role: 'note', name: text, text: `${text}. ${word(i + 2)} and ${word(i + 5)}.`, by: 'meera', via: 'said', made: at } : i % 6 === 4 ? { id, role: 'task', name: text, by: 'meera', via: 'said', made: at, state: 'done', closed: at } : h({ when: { day, start: at, minutes: 45 } }));
  }
  return out;
}
const options = { clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' };
try {
  const store = new Store('phone', () => NOW), demo = demoEngine().store; store.join(demo.snapshot()); store.commit('meera', past(COUNT - store.recs.size));
  print(`records`, String(store.recs.size)); print('written for the first time', (await time(() => { createEngine({ ...options, records: store, sql: nodeSql(file) }); }))[0]); print('size on disk', `${(statSync(file).size / 1e6).toFixed(0)} MB`);
  const [start, e] = await time<Host>(() => createEngine({ ...options, sql: nodeSql(file) })); print('start from disk', start);
  const once = (x: Engine, v: (typeof ALL)[number][0], i: object) => x.once(v, i as never);
  print('the first day', (await time(() => once(e, 'day', { day: '2026-12-17' })))[0]); print('a day', await middle(9, () => once(e, 'day', { day: '2026-12-17' }))); print('a week', await middle(9, () => once(e, 'week', { day: '2026-12-17' })));
  for (const words of ['Goa budget', 'mango', 'zebra', 'balcny']) print(`search: ${words}`, await middle(5, () => once(e, 'find', { words })));
  const [plan, d] = await time(() => e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' })); print('plan a week and write it', plan); print('the page of that plan', (await time(() => once(e, 'planned', { change: d.change! })))[0]);
  for (const v of ['day', 'week', 'tasks', 'bell'] as const) e.watch(v, ALL.find(([k]) => k === v)![1][0] as never, () => {}); e.status(() => {}); e.agenda(() => {}); await Promise.resolve();
  print('tick a task, with six things drawn', (await time(() => e.run({ do: 'tick', id: 'electricity', done: true })))[0]); print('what rings', await middle(5, () => new Promise<void>((done) => { const stop = e.agenda(() => { done(); }); queueMicrotask(stop); })));
  const slow: [string, number][] = []; for (const [v, ins] of ALL) for (const i of ins) slow.push([`${v} ${JSON.stringify(i)}`, await middle(3, () => once(e, v, i as object))]); for (const [v, ms] of slow.sort((a, b) => b[1] - a[1]).slice(0, 6)) print(`slowest pages: ${v}`, ms);
  print('memory in use', `${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB`);
} finally { rmSync(dir, { recursive: true, force: true }); }
