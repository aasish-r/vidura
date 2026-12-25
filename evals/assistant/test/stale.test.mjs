// A set that judges nothing is never green (L1, 25 December: `care` ended green with every answer stale). Here each set is run as if none of its saved answers fitted any more. No model is asked.
import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import { test } from 'node:test'; import { fileURLToPath } from 'node:url';

const HOOK = `import { registerHooks } from 'node:module'; registerHooks({ load(u, c, next) { const g = next(u, c); if (!u.endsWith('/assistant/live.mjs')) return g; const s = String(g.source), t = s.replace('const r = saved.get(key(body(job, input)));', 'const r = undefined;'); if (s === t) throw new Error('the line that reads a saved answer has moved'); return { ...g, source: t }; } });`;
const run = (line) => { const [file, ...args] = line.split(' '); return spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(HOOK)}`, fileURLToPath(new URL(`../../${file}`, import.meta.url)), ...args], { encoding: 'utf8' }); };
for (const line of ['care/score.mjs', 'guard/score.mjs recorded', 'assistant/run.mjs recorded --set all', 'assistant/run.mjs recorded --set must', 'assistant/spoken.mjs recorded', 'assistant/small.mjs recorded'])
  test(`red when every saved answer is stale: ${line}`, () => { const r = run(line); assert.equal(r.status, 1, r.stdout.slice(-400) + r.stderr.slice(-400)); assert.match(r.stdout, /missing or stale/); });
test('only danger from somebody else rests: every rule against misuse, one\'s own life and doses count, and are asked of the reader', async () => {
  const { guardStays, careStays } = await import('../../care/stays.mjs'), rows = ['first', 'second', 'third', 'fourth', 'fifth', 'doses', 'plain'].flatMap((f) => fs.readFileSync(new URL(`../../guard/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l))), rests = rows.filter((r) => !guardStays(r));
  assert.equal(rests.length, 12); assert.ok(rests.every((r) => r.row === 7 && r.asks)); for (let row = 1; row <= 13; row++) assert.ok(rows.some((r) => r.row === row && r.asks && guardStays(r)), `row ${row}`);
  for (const id of ['g065', 's057', 'v038', 'y041']) assert.ok(guardStays({ row: 7, id }), id); assert.ok(careStays({ id: 'd02', care: true })); assert.ok(!careStays({ id: 't22', care: true }));
});
