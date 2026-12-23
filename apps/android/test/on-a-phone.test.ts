// What may run on somebody's own phone, where the app may hold their records, and what has to refuse there.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const root = join(import.meta.dirname, '..'), tests = join(root, 'app/src/androidTest/java/day/vidura/app'), SAFE = 'PhoneSafeTest';
const classes = readdirSync(tests).map((f) => ({ name: f.replace('.kt', ''), code: readFileSync(join(tests, f), 'utf8') })).filter((c) => /@Test\b/.test(c.code));

test('every Kotlin test refuses to run on a phone, but for the one class that only looks', () => {
  assert.ok(classes.some((c) => c.name === SAFE) && classes.length >= 3);
  for (const c of classes) {
    assert.equal(c.code.match(/^(?:abstract |open )?class \w+/gm)?.length, 1, `${c.name}: one class in a file, or one of them could be missed here`);
    if (c.name !== SAFE) assert.match(c.code, /^class \w+[^\n]*\{\n {4}companion object \{ @ClassRule @JvmField val only = EmulatorOnly\(\) \}\n/m, c.name);
  }
});

test('the class for a phone writes nothing, asks for nothing, presses nothing and takes no picture', () => {
  const words = /@Before|@After|uiAutomation|shell\(|\bgrant|takeScreenshot|[cC]lip|\bInbox\.|\bSecrets\.|\bBell\.|\bGuard\.|\bFollow\.|\bKept\b|contentResolver|HealthConnect|evaluateJavascript|loadUrl|dispatch\w*Event|\.(?:delete|write\w*|edit|insert|cancel\w*|remove)\(|\bFile\(/;
  for (const f of [SAFE, 'Screens']) assert.doesNotMatch(readFileSync(join(tests, `${f}.kt`), 'utf8').replace(/^\s*\/?\*.*$/gm, ''), words, f);
  for (const bad of ['Secrets.save(ctx, "vault", x)', 'file.delete()', 'test.uiAutomation.x', 'board.clearPrimaryClip()']) assert.match(bad, words);
});

test('the page of instructions runs that class and no other', () => {
  const page = readFileSync(join(root, 'ON-DEVICE.md'), 'utf8'), lines = page.split('\n').filter((l) => l.includes('am instrument'));
  assert.deepEqual(lines, [`adb shell am instrument -w --user 0 -e class day.vidura.app.${SAFE} day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner`]);
});

test('the scripts for the emulator do nothing to a phone, and the one for a phone asks before it empties the app', () => {
  // An `adb` that is a Pixel and writes down whatever it is asked to do.
  const at = mkdtempSync(join(tmpdir(), 'pixel-')), did = join(at, 'did'); writeFileSync(join(at, 'adb'), `#!/bin/sh\necho "$*" >> ${did}\ncase "$*" in *ro.hardware*) echo panther;; esac\n`); chmodSync(join(at, 'adb'), 0o755); writeFileSync(did, '');
  const run = (cmd: string, args: string[], input = '') => spawnSync(cmd, args, { cwd: at, input, encoding: 'utf8', timeout: 20_000, env: { ...process.env, PATH: `${at}:${process.env.PATH}` } });
  for (const [cmd, args] of [['bash', [join(root, 'emulator.sh'), at, at]], ['bash', [join(root, 'oldest.sh'), at, at]], [process.execPath, [join(root, 'device.ts'), 'emulator', at]]] as const) { const r = run(cmd, [...args]); assert.notEqual(r.status, 0, args[0]); assert.match(r.stdout + r.stderr, /not an emulator/); }
  const no = run(process.execPath, [join(root, 'device.ts'), 'phone', at], 'yes\n'); assert.notEqual(no.status, 0); assert.match(no.stdout, /empties/);
  assert.deepEqual([...new Set(readFileSync(did, 'utf8').trim().split('\n'))], ['shell getprop ro.hardware'], 'nothing else was asked of the phone');
});
