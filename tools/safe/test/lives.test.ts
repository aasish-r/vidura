// The many lives that are thrown once a day. What must never happen: a run is green although a life failed, or although nothing was thrown.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ALL, came, everyOrder, lives, seen } from '../lives.ts';

const root = path.resolve(import.meta.dirname, '../../..'), GOOD = 'ℹ tests 1\nℹ pass 1\nℹ fail 0\n', BAD = "  { seed: -298528865, path: \"11:11\", endOnFailure: true }\n  Counterexample: [[{\"d\":0,\"act\":\"tick\"}]]\nℹ tests 1\nℹ pass 0\nℹ fail 1\n";
test('a life that failed, and a test that did not run, are no good lives', () => {
  assert.equal(came(GOOD, 0), 'ok'); assert.equal(came(BAD, 1), 'failed'); assert.equal(came(GOOD, 1), 'failed'); assert.equal(came('ℹ tests 0\nℹ pass 0\nℹ fail 0\n', 0), 'did not run'); assert.equal(came('', 1), 'did not run'); assert.equal(came('', null), 'did not run');
  assert.match(seen(BAD), /seed: -298528865[\s\S]*Counterexample/);
});
test('one bad throw among good ones makes the run red, says its seed, and the others go on', async () => {
  for (const [bad, red] of [[BAD, 1], ['', 1], [GOOD, 0]] as const) {
    const said: string[] = []; let n = 0; const all = await lives(0.0005, async () => { n++; await new Promise((r) => { setTimeout(r, 1); }); return n === 2 ? { out: bad, code: bad === GOOD ? 0 : 1 } : { out: GOOD, code: 0 }; }, (s) => { said.push(s); }, 2);
    assert.equal(all, red); assert.ok(n > 2, 'the others went on'); assert.equal(said.some((s) => s.includes('-298528865')), bad === BAD); assert.ok(said.some((s) => /lives went well/.test(s)));
  }
  assert.equal(await lives(0, async () => ({ out: '', code: 0 }), () => {}, 1), 1, 'nothing was thrown');
});
test('each of the dice is there, under this name and with this switch', () => {
  for (const d of ALL) { const f = path.join(root, `packages/engine/test/${d.file}.test.ts`); assert.ok(existsSync(f), f); const s = readFileSync(f, 'utf8'), at = s.indexOf(`test('${d.name}`); assert.ok(at >= 0, d.name); assert.match(s.slice(at, s.indexOf('\n});', at)), new RegExp(`process\\.env\\.${d.env} \\?\\?`), `${d.name} asks ${d.env}`); }
});
test('of the orders each share is played once, and one that failed or did not run makes it red', async () => {
  for (const [bad, red] of [[GOOD, 0], [BAD, 1], ['', 1]] as const) {
    const played: string[] = [], all = await everyOrder(7, async (d) => { played.push(`${d.share} ${d.env}=${d.each}`); return d.share === '1/3' ? { out: bad, code: bad === GOOD ? 0 : 1 } : { out: GOOD, code: 0 }; }, () => {}, 3);
    assert.equal(all, red); assert.deepEqual(played.sort(), ['0/3 DEEP=7', '1/3 DEEP=7', '2/3 DEEP=7']);
  }
  const s = readFileSync(path.join(root, 'packages/engine/test/every-order.test.ts'), 'utf8'); assert.ok(s.includes("test('every order of marks") && s.includes('process.env.DEEP') && s.includes('process.env.SHARE'));
});
