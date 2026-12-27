import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { all, type Rule, RULES } from '../quick.ts';

const root = path.resolve(import.meta.dirname, '../../..');
const says = (name: string, code: string): Rule => ({ name, run: ['node', '-e', code] });
test('every quick rule is played, also after a red one, and each red one is named with what it said', async () => {
  const red = await all([says('one', 'console.log("why one"); process.exit(1)'), says('two', ''), says('three', 'console.error("why three"); process.exit(2)'), { ...says('four', 'process.exit(1)'), alone: true }, { name: 'five', run: ['no-such-program'] }], 2);
  assert.deepEqual(red.map((r) => r.name).sort(), ['five', 'four', 'one', 'three']); assert.match(red.find((r) => r.name === 'one')!.out, /why one/); assert.match(red.find((r) => r.name === 'three')!.out, /why three/);
});
test('no list of planted faults and no rule that names `npm run lines` is left out', () => {
  const runs = RULES.map((r) => r.run.join(' ')), files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => !/node_modules|\/dist\/|\/build\/|^\.git|^\.claude/.test(f));
  const lists = files.filter((f) => /(?:^|\/)(?:[\w-]*breaks\.mjs|mutate\.ts)$/.test(f) && readFileSync(path.join(root, f), 'utf8').includes("'--lines'")); assert.ok(lists.length > 5, `${lists.length} found`); for (const f of lists) assert.ok(runs.includes(`node ${f} --lines`), f);
  const rules = files.filter((f) => /^tools\/safe\/[\w-]+\.ts$/.test(f) && readFileSync(path.join(root, f), 'utf8').split('\n').slice(0, 3).join('\n').includes(`node ${f}`) && readFileSync(path.join(root, f), 'utf8').includes('in `npm run lines`')); assert.ok(rules.length > 3); for (const f of rules) assert.ok(runs.includes(`node ${f}`), f);
});
