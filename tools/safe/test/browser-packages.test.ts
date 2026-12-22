// The packages of a browser: a slow server is not asked a second time.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const tools = path.resolve(import.meta.dirname, '../..'), SLOW = 'http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n';
/** `npx`: what stands in for the installer. It finds the list of servers in $LIST. */
function run(npx: string) {
  const d = mkdtempSync(path.join(tmpdir(), 'packages-')), list = path.join(d, 'apt/apt-mirrors.txt'), asked = path.join(d, 'asked'); mkdirSync(path.join(d, 'apt/sources.list.d'), { recursive: true }); mkdirSync(path.join(d, 'bin'));
  writeFileSync(list, SLOW); writeFileSync(path.join(d, 'apt/sources.list.d/other.list'), 'deb https://packages.example.org stable main\n'); writeFileSync(path.join(d, 'bin/npx'), `#!/bin/bash\necho "$* $(cut -f1 "$LIST")" >> "$ASKED"\n${npx}\n`); chmodSync(path.join(d, 'bin/npx'), 0o755);
  const r = spawnSync(path.join(tools, 'again.sh'), [path.join(tools, 'browser-packages.sh'), 'chromium', 'webkit'], { encoding: 'utf8', env: { ...process.env, PATH: `${d}/bin:${process.env.PATH}`, APT: path.join(d, 'apt'), TRIED: path.join(d, 'tried'), LIST: list, ASKED: asked, AGAIN: '0 0', MOST: '0.5' } });
  return { code: r.status, asked: readFileSync(asked, 'utf8').trim().split('\n'), other: readFileSync(path.join(d, 'apt/sources.list.d/other.list'), 'utf8') };
}
const NEAR = 'playwright install-deps chromium webkit http://azure.archive.ubuntu.com/ubuntu/', OWN = 'playwright install-deps chromium webkit http://archive.ubuntu.com/ubuntu/';
test('the near server is asked first, and when it is well nothing is changed', () => { assert.deepEqual(run('exit 0').asked, [NEAR]); });
test('when it hangs, the next try asks another one, and other sources stay as they are', () => { const r = run('grep -q azure "$LIST" && exec sleep 20; exit 0'); assert.deepEqual([r.code, r.asked], [0, [NEAR, OWN]]); assert.match(r.other, /packages\.example\.org/); });
test('when neither gives anything it is red, after three tries', () => { const r = run('exec sleep 20'); assert.deepEqual([r.code, r.asked], [124, [NEAR, OWN, OWN]]); });
