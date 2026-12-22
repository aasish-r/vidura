import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inFront } from '../in-front.ts';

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
