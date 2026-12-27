import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// phone.sh with an Android SDK of paper. `answers` says, question by question, whether the phone is there (1) or its connection is gone (0); after the last one it stays as it was then.
// `patience` is short only where it is meant to run out. With two seconds for every start, a slow machine made a phone anew that was only being waited for, and the count of starts was red.
function start(answers: string, { emulator = 'exec sleep 45', patience = 40 } = {}) {
  const at = mkdtempSync(join(tmpdir(), 'phone-')), put = (name: string, text: string) => { writeFileSync(join(at, name), `#!/bin/bash\n${text}\n`); chmodSync(join(at, name), 0o755); };
  put('sdkmanager', 'exit 0'); put('avdmanager', 'mkdir -p "$HOME/.android/avd/test.avd"'); put('emulator', `echo started >> "${at}/starts"; ${emulator}`);
  put('adb', `case "$*" in start-server|kill-server) exit 0 ;; esac
n=$(cat "${at}/n" 2> /dev/null || echo 0); echo $((n + 1)) > "${at}/n"; all=${answers}; [ $n -lt \${#all} ] || n=$((\${#all} - 1))
[ "\${all:$n:1}" = 1 ] || { echo 'error: closed' >&2; exit 1; }
echo "$*" >> "${at}/heard"
case "$*" in *boot_completed|*device_provisioned) echo 1 ;; *'get global animator'*) echo 0.0 ;; esac`);
  try {
    const { status, stdout } = spawnSync('bash', [join(import.meta.dirname, '../phone.sh'), 'an-image', 'a-phone', 'hw.cpu.ncore=4'],
      { encoding: 'utf8', timeout: 60_000, env: { ...process.env, HOME: at, PATH: `${at}:${process.env.PATH}`, PHONE_PAUSE: '0.02', PHONE_PATIENCE: String(patience), PHONE_LOG: join(at, 'log') } });
    const read = (f: string) => { try { return readFileSync(join(at, f), 'utf8'); } catch { return ''; } };
    return { status, stdout, starts: read('starts').split('\n').length - 1, heard: read('heard') };
  } finally { rmSync(at, { recursive: true, force: true }); }
}

test('a phone that says "booted" and drops its connection right after is waited for, and not given up', () => {
  const { status, stdout, starts, heard } = start('0001100001');
  assert.equal(status, 0, stdout); assert.equal(starts, 1); assert.match(stdout, /with 1 gaps/); assert.match(heard, /put global animator_duration_scale 0\.0/);
});

test('a connection that drops while the phone is being set up is waited for too', () => {
  // Five times two answers, the key, the first setting, and then the gap.
  const { status, stdout, starts } = start('1111111111110001');
  assert.equal(status, 0, stdout); assert.equal(starts, 1); assert.match(stdout, /with 1 gaps/);
});

test('an emulator that ends or never answers is made anew twice, and then the step is red and says that nothing was tested', () => {
  for (const dead of [start('0', { emulator: 'exit 1' }), start('0', { patience: 2 })]) {
    assert.equal(dead.status, 1); assert.equal(dead.starts, 3); assert.match(dead.stdout, /::error title=Not run, the emulator did not start::/);
  }
});

/** box.sh with an adb that shows this window. What it told the phone to do, and what it said. */
function box(windows: string) {
  const home = mkdtempSync(join(tmpdir(), 'box-')), heard = join(home, 'heard'); writeFileSync(heard, '');
  try {
    writeFileSync(join(home, 'adb'), `#!/usr/bin/env bash\necho "$*" >> "${heard}"\ncase "$*" in *dumpsys*) printf '%s\\r\\n' "$WINDOWS";; esac\n`, { mode: 0o755 });
    const r = spawnSync('bash', [join(import.meta.dirname, '../box.sh')], { encoding: 'utf8', env: { ...process.env, PATH: `${home}:${process.env.PATH}`, WINDOWS: windows } }); return { status: r.status, said: r.stdout.trim(), ended: readFileSync(heard, 'utf8').split('\n').filter((l) => l.includes('force-stop')) };
  } finally { rmSync(home, { recursive: true, force: true }); }
}
test("the box about another app that stopped answering is taken away with that app, and one about Vidura or the phone's own bars stays", () => {
  const of = (app: string) => box(`  Window #4 Window{eabae57 u0 Application Not Responding: ${app}}:`);
  const start = of('com.google.android.apps.nexuslauncher'); assert.deepEqual([start.status, start.ended], [0, ['shell am force-stop com.google.android.apps.nexuslauncher']]); assert.match(start.said, /^note .*nexuslauncher was in the way/);
  for (const x of [of('day.vidura.app.debug'), of('com.android.systemui'), box('  Window #1 Window{1 u0 day.vidura.app.debug/day.vidura.app.MainActivity}:')]) assert.deepEqual(x, { status: 0, said: '', ended: [] });
});
