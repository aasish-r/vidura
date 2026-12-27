import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { page as withIds } from '../../front/build.ts';
import { page, policy } from '../build.ts';

const root = join(import.meta.dirname, '..'), read = (f: string) => readFileSync(join(root, f), 'utf8');
const manifest = read('app/src/main/AndroidManifest.xml');

test('the colours of the shell are the design’s', () => {
  const { light, dark } = (JSON.parse(read('../../docs/design/tokens.json')) as { color: Record<'light' | 'dark', Record<string, string>> }).color;
  const has = (f: string) => Object.fromEntries([...read(`app/src/main/res/${f}/colors.xml`).matchAll(/<color name="(\w+)">([^<]+)</g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(has('values'), { canvas: light.canvas, ink: light.ink, mark: light.sleep, now: light.plan, surface: light.surface, ink2: light.ink2, edge: light.edge, field: light.field, rule: light.rule, behind: light.sleep, on_action: light.onAction, icon_canvas: light.canvas, icon_sleep: light.sleep, icon_now: light.plan });
  assert.deepEqual(has('values-night'), { canvas: dark.canvas, ink: dark.ink, mark: dark.sleepEdge, now: dark.plan, surface: dark.surface, ink2: dark.ink2, edge: dark.edge, field: dark.field, rule: dark.rule, behind: dark.sleep, on_action: dark.onAction });
});

test('the page may reach Vidura’s own address and nothing else', () => {
  const p = policy('vidura.example');
  assert.match(p, /connect-src 'self' https:\/\/vidura\.example wss:\/\/vidura\.example;/);
  assert.match(p, /^default-src 'none'; script-src 'self' 'wasm-unsafe-eval';/);
  assert.doesNotMatch(p, /frame-ancestors|unsafe-inline|\*/);
  assert.ok(page('<head><meta charset="utf-8" /><script src="x"></script>', p).indexOf('Content-Security-Policy') < 60, 'the rules stand before the first script');
  assert.throws(() => page('<head>', p));
});

test('the shell does without what is for a browser: the page follows no text size of its own, or it would be large twice', () => {
  for (const f of ['index.html', 'privacy.html']) {
    const web = read(`../web/${f}`), out = page(web, policy('vidura.example')); assert.match(web, /<meta name="text-scale" content="scale" \/>/); assert.match(web, /<meta name="color-scheme" content="light dark" \/>/);
    assert.doesNotMatch(out, /text-scale|rel="manifest"|apple-touch-icon/); assert.match(out, /color-scheme/); assert.match(out, /Content-Security-Policy/);
  }
});

test('a new text size makes the screen anew, because the web view takes it only then', () => { assert.doesNotMatch(manifest, /configChanges="[^"]*fontScale/); });

test('no call between the page and the phone is written to the phone’s log: one of them carries the key to everything', () => {
  assert.equal((JSON.parse(read('app/src/main/assets/capacitor.config.json')) as { loggingBehavior?: string }).loggingBehavior, 'none', 'left out, it means "debug"');
});

test('nothing is backed up, nothing is sent in the clear, and only what the design asks for is asked of the phone', () => {
  assert.match(manifest, /android:allowBackup="false"/); assert.match(manifest, /android:usesCleartextTraffic="false"/);
  const asked = [...manifest.matchAll(/<uses-permission android:name="android\.permission\.([\w.]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(asked, ['ACCESS_BACKGROUND_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'INTERNET', 'PACKAGE_USAGE_STATS', 'POST_NOTIFICATIONS', 'READ_CALENDAR', 'RECEIVE_BOOT_COMPLETED', 'RECORD_AUDIO', 'SCHEDULE_EXACT_ALARM', 'SYSTEM_ALERT_WINDOW', 'USE_BIOMETRIC', 'USE_EXACT_ALARM',
    'health.READ_EXERCISE', 'health.READ_HEALTH_DATA_IN_BACKGROUND', 'health.READ_MENSTRUATION', 'health.READ_SLEEP', 'health.READ_STEPS', 'health.READ_WEIGHT'], 'no messages, no notifications of other apps, no contacts, nothing written');
});

test('a place is asked for only when somebody spoke of one, no other app can say that they came, and it stands in no log and in nothing that is handed to the core', () => {
  const code = globSync('app/src/main/java/**/*.kt', { cwd: join(import.meta.dirname, '..') }).map((f) => [f.split('/').at(-1), read(f)] as const), places = read('app/src/main/java/day/vidura/app/Places.kt');
  assert.match(manifest, /<receiver android:name="\.PlaceReceiver" android:exported="false" \/>/);
  assert.deepEqual(code.filter(([, k]) => /ACCESS_\w+_LOCATION|LocationManager|LocationServices/.test(k)).map(([f]) => f), ['Places.kt'], 'one file knows where the phone is');
  // Asked by the page alone, after its reason was read. Nothing asks while the app starts or in the background.
  assert.deepEqual([...places.matchAll(/requestPermissionForAlias\("\w+", call, "(\w+)"\)/g)].map((m) => new RegExp(`@PermissionCallback\\s+fun ${m[1]}\\(`).test(places)), [true, true], 'Capacitor finds the one that hears the answer'); assert.doesNotMatch(places, /override fun load/);
  // Whoever says it while out is known as out at once. Without that, coming home rang nothing when Google's service first heard a position there (27 December).
  assert.match(places, /anew = true\)\s+look\(ctx\)/);
  // The core is never told that a place rang: each change of the records carries its minute (decision 171).
  assert.doesNotMatch(places + read('app/src/main/java/day/vidura/app/Near.kt'), /\bLog\.|println|printStackTrace|Inbox\./);
  const kept = places.match(/const val \w+ = "[^"]*"/g)!.join(); assert.doesNotMatch(kept, /lat|lon/i);
});

test('which app is in front is looked at only during a focus somebody started, the question never locks an app, and nothing of it stands in a log (#191)', () => {
  const all = globSync('app/src/main/java/**/*.kt', { cwd: join(import.meta.dirname, '..') }).map((f) => [f.split('/').at(-1), read(f)] as const), focus = read('app/src/main/java/day/vidura/app/Focus.kt'), card = read('app/src/main/java/day/vidura/app/Card.kt');
  assert.match(manifest, /<service android:name="\.FocusService" android:exported="false" android:foregroundServiceType="specialUse">/); assert.match(manifest, /<receiver android:name="\.FocusReceiver" android:exported="false" \/>/); assert.doesNotMatch(manifest, /AccessibilityService|BIND_ACCESSIBILITY/);
  assert.deepEqual(all.filter(([, k]) => /FocusService::class/.test(k)).map(([f]) => f), ['Focus.kt'], 'one file starts it'); assert.equal(focus.split('startForegroundService(').length, 2);
  assert.deepEqual(all.filter(([, k]) => /TYPE_APPLICATION_OVERLAY/.test(k)).map(([f]) => f), ['Card.kt'], 'one file draws over another app');
  assert.doesNotMatch(focus + card + read('app/src/main/java/day/vidura/app/Pull.kt'), /\bLog\.|println|printStackTrace|killBackgroundProcesses/);
});

test('no part of the build watches the person who uses it', () => {
  assert.doesNotMatch(read('app/build.gradle.kts') + read('build.gradle.kts'), /firebase|crashlytics|sentry|analytics|bugsnag/i);
});

test('the way in with Google is switched on by the same one setting as on the web, and brings no address of Google into the app’s rules (#171)', () => {
  const build = read('build.ts'), { way } = JSON.parse(read('../front/google.json')) as { way: string }, html = read('../web/index.html');
  assert.match(build, /google\.json/); assert.ok(withIds(html, { way }, 'vidura.example').includes(`<meta name="google-way" content="${way}" data-at="https://vidura.example" />`));
  assert.doesNotMatch(policy('vidura.example'), /google/, 'the page never speaks to Google by itself: the phone does');
  const kotlin = read('app/src/main/java/day/vidura/app/Google.kt'); assert.doesNotMatch(kotlin, /Log\.|json\("(?:leave|token)"|accessToken"/, 'and the leave does not cross to the page');
});

test('a build with another signature than the one Google knows, or with none, is red and makes no new one by itself (#171)', () => {
  const flow = read('../../.github/workflows/android.yml'), sign = flow.slice(flow.indexOf('\n  sign:'), flow.indexOf('\n  release:'));
  assert.match(sign, /if: inputs\.new_key\n\s+run: \|\n[^\n]*\n\s+keytool -genkeypair/); assert.equal(sign.split('-genkeypair').length, 2, 'only where somebody asked for it'); assert.ok(sign.indexOf('signed-by.sh') > 0 && sign.indexOf('signed-by.sh') < sign.indexOf('sign.sh ~'), 'looked at before anything is signed');
  assert.match(read('signed-by.txt').split('\n')[1], /^([0-9A-F]{2}:){19}[0-9A-F]{2}$/); assert.equal(spawnSync(join(root, 'signed-by.sh'), ['/nowhere'], { encoding: 'utf8' }).status, 1);
});
