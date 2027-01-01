// The checks on the simulated phone are dealt out to several phones. None may be lost on the way.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ASKED_FOR, GROUPS, share } from '../groups.ts';

const root = join(import.meta.dirname, '..'), device = readFileSync(join(root, 'device.ts'), 'utf8'), shell = readFileSync(join(root, 'emulator.sh'), 'utf8'), yml = readFileSync(join(root, '../../.github/workflows/android.yml'), 'utf8');

test('however many phones there are, every group is played on exactly one of them', () => {
  for (let of = 1; of <= 30; of++) assert.deepEqual(Array.from({ length: of }, (_, i) => [...share(`${i + 1}/${of}`)]).flat().sort(), [...GROUPS].sort(), `${of} phones`);
  for (const bad of ['', '0/8', '9/8', '1', '1/0', 'a/b', '1/8 ']) assert.throws(() => share(bad), /is no share/, bad);
});
test('the workflow starts every phone among which the groups are dealt out', () => {
  const parts = [.../part: "\$\{\{ fromJSON\(.*\|\| '(\[.*\])'\) \}\}"/.exec(yml)![1].matchAll(/\\"(\d+)\/(\d+)\\"/g)].map((m) => [+m[1], +m[2]]), of = parts[0][1];
  assert.deepEqual(parts, Array.from({ length: of }, (_, i) => [i + 1, of])); assert.match(yml, /PART: '\$\{\{ matrix\.part \}\}'/);
});
test('each group is played in one place, and each check stands in a group', () => {
  const named = [...device.matchAll(/\bbegins\(([^;]*?)(?:, (?:opened|onExample|async)\b|\);)/g)].filter((m) => !m[1].startsWith('name:')).flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  const played = [...[...shell.matchAll(/! here ([\w ]+?) \|\|/g)].map((m) => m[1]), ...named];
  assert.deepEqual(played.sort(), [...GROUPS, ...ASKED_FOR].sort());
  assert.ok(device.indexOf("begins('first')") < device.indexOf('\nawait check('), 'a check stands before the first group');
});
test('a check that is played only when it is asked for stands in a group that says so, or beside others of its group', () => {
  // A group of which nothing is played would be a phone that waits for nothing.
  for (const g of ASKED_FOR) assert.ok(!GROUPS.includes(g as never), g);
});
