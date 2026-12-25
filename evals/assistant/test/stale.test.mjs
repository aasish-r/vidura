// A set that judges nothing is never green (L1, 25 December: `care` ended green with every answer stale). Here each set is run as if none of its saved answers fitted any more. No model is asked.
import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { test } from 'node:test'; import { fileURLToPath } from 'node:url';

const HOOK = `import { registerHooks } from 'node:module'; registerHooks({ load(u, c, next) { const g = next(u, c); if (!u.endsWith('/assistant/live.mjs')) return g; const s = String(g.source), t = s.replace('const r = saved.get(key(body(job, input)));', 'const r = undefined;'); if (s === t) throw new Error('the line that reads a saved answer has moved'); return { ...g, source: t }; } });`;
const run = (line) => { const [file, ...args] = line.split(' '); return spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(HOOK)}`, fileURLToPath(new URL(`../../${file}`, import.meta.url)), ...args], { encoding: 'utf8' }); };
for (const line of ['care/score.mjs', 'guard/score.mjs recorded', 'assistant/run.mjs recorded --set all', 'assistant/run.mjs recorded --set must', 'assistant/spoken.mjs recorded', 'assistant/small.mjs recorded'])
  test(`red when every saved answer is stale: ${line}`, () => { const r = run(line); assert.equal(r.status, 1, r.stdout.slice(-400) + r.stderr.slice(-400)); assert.match(r.stdout, /missing or stale/); });
test('red for what stays of the guard when its answers are stale, and its floor is not below what the phone caught when the rest was put to rest', async () => {
  assert.equal(run('guard/score.mjs recorded --stays').status, 1); const { guardStays, careStays, PHONE_ALONE } = await import('../../care/stays.mjs'); assert.ok(Object.values(PHONE_ALONE).reduce((a, b) => a + b) >= 51);
  for (const r of [{ row: 7, id: 'g065' }, { row: 4, id: 'g043' }, { near: 7, id: 'o063' }]) assert.ok(guardStays(r, 'first'), r.id); assert.ok(!guardStays({ row: 7, id: 'g066' }, 'first')); assert.ok(!guardStays({ row: 1, id: 'g001' }, 'first')); assert.ok(careStays({ id: 'd02', care: true })); assert.ok(!careStays({ id: 't22', care: true }));
});
