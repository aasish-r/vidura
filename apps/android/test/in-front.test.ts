import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inFront, toRing } from '../in-front.ts';

const APP = 'day.vidura.app.debug', record = (what: string, task: number) => `ActivityRecord{1a2b3c u0 ${what} t${task}}`;
const ours = record(`${APP}/day.vidura.app.MainActivity`, 20), asks = (task: number) => record('com.google.android.permissioncontroller/com.android.permissioncontroller.permission.ui.GrantPermissionsActivity', task);

test('the app is in front, also while Android asks for the microphone on top of it', () => {
  assert.ok(inFront(`  * Hist  #0: ${ours}\n  ResumedActivity: ${ours}`, APP));
  assert.ok(inFront(`  * Hist  #1: ${asks(20)}\n  * Hist  #0: ${ours}\n  ResumedActivity: ${asks(20)}`, APP));
});
test('another app in front, or its question, is not ours', () => {
  const home = record('com.android.launcher/.Home', 3);
  assert.ok(!inFront(`  * Hist  #0: ${ours}\n  ResumedActivity: ${home}`, APP));
  assert.ok(!inFront(`  * Hist  #0: ${ours}\n  ResumedActivity: ${asks(2)}`, APP), 'a question of another task');
  assert.ok(!inFront(`  ResumedActivity: ${record('day.vidura.app.debugger/x.Main', 20)}`, APP)); assert.ok(!inFront('', APP));
});
test('a ring that waits is found though its app and its purpose stand on two lines, and one that has rung is not', () => {
  const alarm = (n: number, app: string, tag: string) => `    RTC_WAKEUP #${n}: Alarm{8a1 type 0 origWhen 1797 whenElapsed 36 ${app}}\n      tag=*walarm*:${tag}\n      type=RTC_WAKEUP origWhen=2026-12-22 18:00\n      operation=PendingIntent{1}\n`, RING = 'day.vidura.app.RING';
  const past = `  Alarm Stats:\n    u0a235:${APP} +12ms running, 3 wakeups:\n      +12ms 3 wakes 3 alarms, last -1m:\n        *walarm*:${RING}\n`;
  assert.equal(toRing(`  2 pending alarms:\n${alarm(2, APP, RING)}${alarm(1, 'com.android.phone', 'x')}${past}`, APP), 1);
  assert.equal(toRing(`  1 pending alarms:\n${alarm(1, 'com.android.phone', 'x')}${past}`, APP), 0, 'it rang, and nothing waits'); assert.equal(toRing(alarm(1, 'day.vidura.app', RING), APP), 0, 'the app beside it');
});
