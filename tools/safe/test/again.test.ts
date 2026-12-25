// A download that is refused is tried again. A fault of ours is not, and is never called a refused download.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const again = path.resolve(import.meta.dirname, '../../again.sh');
/** `script` finds in $1 a file to count in. */
const run = (script: string) => { const f = path.join(mkdtempSync(path.join(tmpdir(), 'again-')), 'n'), r = spawnSync(again, ['bash', '-c', script, 'x', f], { encoding: 'utf8', env: { ...process.env, AGAIN: '0 0' } }); return { code: r.status, out: r.stdout, times: readFileSync(f, 'utf8').length }; };
const REFUSED = "echo \"> Could not GET 'https://repo.maven.apache.org/x.pom'. Received status code 429 from server: Too Many Requests\"; exit 1";

test('refused once: it is fetched the second time', () => { const r = run(`printf x >> "$1"; [ "$(cat "$1")" = xx ] && exit 0; ${REFUSED}`); assert.deepEqual([r.code, r.times], [0, 2]); assert.match(r.out, /::warning title=Download refused::/); });
test('refused three times: it is red, and says why', () => { const r = run(`printf x >> "$1"; ${REFUSED}`); assert.deepEqual([r.code, r.times], [1, 3]); assert.match(r.out, /::error title=Not run, a download did not come::/); });
test('a fault of ours ends at once, with its own code', () => { const r = run('printf x >> "$1"; echo "FAILED: 1 test completed, 1 failed" >&2; exit 7'); assert.deepEqual([r.code, r.times], [7, 1]); assert.doesNotMatch(r.out, /refused/); });
test('one that hangs is stopped and tried again', () => { const r = run('printf x >> "$1"; [ "$(cat "$1")" = xx ] && exit 0; exec timeout -k 1 0.3 sleep 20'); assert.deepEqual([r.code, r.times], [0, 2]); assert.match(r.out, /It hung, and was stopped/); });
test('three times hung: it is red, and says that it was no fault of ours', () => { const r = run('printf x >> "$1"; exec timeout -k 1 0.2 sleep 20'); assert.deepEqual([r.code, r.times], [124, 3]); assert.match(r.out, /::error title=Not run, a download did not come::.*It hung/); });
