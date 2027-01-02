import assert from 'node:assert/strict';
import { cpSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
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
  // Since 1 January 2027 one line of Google's Firebase is let through, by its whole text: the library for messages, and in the debug app alone (docs/decisions/262). What it brings along is no longer seen here: for the app that people install shipped.txt holds that none of it is there.
  const all = read('app/build.gradle.kts') + read('build.gradle.kts'), one = /^ {4}debugImplementation\("com\.google\.firebase:firebase-messaging:[\d.]+"\).*$/gm; assert.equal(all.match(one)?.length, 1);
  assert.doesNotMatch(all.replace(one, ''), /firebase|crashlytics|sentry|analytics|bugsnag/i); assert.doesNotMatch(read('shipped.txt'), /firebase|datatransport|crashlytics|measurement|analytics/i);
});

test('the way in with Google is switched on by the same one setting as on the web, and brings no address of Google into the app’s rules (#171)', () => {
  const build = read('build.ts'), { way } = JSON.parse(read('../front/google.json')) as { way: string }, html = read('../web/index.html');
  assert.match(build, /google\.json/); assert.ok(withIds(html, { way }, 'vidura.example').includes(`<meta name="google-way" content="${way}" data-at="https://vidura.example" />`));
  assert.doesNotMatch(policy('vidura.example'), /google/, 'the page never speaks to Google by itself: the phone does');
  const kotlin = read('app/src/main/java/day/vidura/app/Google.kt'); assert.doesNotMatch(kotlin, /Log\.|json\("(?:leave|token)"|accessToken"/, 'and the leave does not cross to the page');
});

test('the app for people: signed with the one certificate that the site names, with ours for a name, shut to a computer, and with the number that is asked for', () => {
  // Android's two tools are played, and say what theirs say. The script itself is the real one, in a copy, because it reads the settings of the site beside it. With the real tools: way.sh, in the job `way`.
  const home = mkdtempSync(join(tmpdir(), 'final-')), at = join(home, 'apps/android'), tools = join(home, 'sdk/build-tools/37.0.0'), colons = (hex: string) => hex.toUpperCase().match(/../g)!.join(':'), final = 'ab'.repeat(32), test = /^SHA256: (.*)$/m.exec(read('signed-by.txt'))![1].replaceAll(':', '').toLowerCase();
  try {
    for (const d of [at, tools, join(home, 'apps/front')]) mkdirSync(d, { recursive: true });
    for (const f of ['final.sh', 'signed-by.txt']) cpSync(join(root, f), join(at, f)); writeFileSync(join(home, 'a.apk'), 'an app');
    const run = ({ certs = [colons(final)], by = [final], holds = true, name = 'day.vidura.app', number = '512', open = false, ask = [] as string[], known = final, size = 6 } = {}) => {
      writeFileSync(join(at, 'registered.json'), JSON.stringify({ package: 'day.vidura.app', sha256: colons(known) })); writeFileSync(join(home, 'a.apk'), 'a'.repeat(size));
      writeFileSync(join(home, 'apps/front/android.json'), JSON.stringify({ package: 'day.vidura.app', certs, app: null }));
      writeFileSync(join(tools, 'apksigner'), `#!/bin/sh\n${by.map((c, i) => `echo "Signer #${i + 1} certificate SHA-256 digest: ${c}"`).join('\n')}\nexit ${holds ? 0 : 1}\n`, { mode: 0o755 });
      writeFileSync(join(tools, 'aapt2'), `#!/bin/sh\necho "package: name='${name}' versionCode='${number}' versionName='0.1.${number}'"\n${open ? 'echo application-debuggable' : ''}\n`, { mode: 0o755 });
      const r = spawnSync(join(at, 'final.sh'), [join(home, 'a.apk'), ...ask], { encoding: 'utf8', env: { ...process.env, ANDROID_HOME: join(home, 'sdk') } }); return { ok: r.status === 0, said: r.stdout.trim().split('\n').at(-1)! };
    };
    const good = run({ ask: ['512'] }); assert.ok(good.ok, good.said); assert.match(good.said, /^512 [0-9a-f]{64}$/); assert.ok(run().ok);
    for (const [what, how, why] of [['no certificate is named', { certs: [] }, /has to name one/], ['two are', { certs: [colons(final), colons('cd'.repeat(32))] }, /has to name one/], ['the test key', { by: [test] }, /test key/], ['the test key, and the site names it', { by: [test], certs: [colons(test)] }, /test key/], ['another key', { by: ['cd'.repeat(32)] }, /another key/], ['two keys', { by: [final, 'cd'.repeat(32)] }, /another key/], ['no signature', { by: [] }, /another key/], ['a broken one', { holds: false }, /does not hold/],
      ['another name', { name: 'day.vidura.app.debug' }, /name is/], ['open over USB', { open: true }, /open to a computer/], ['another number', { ask: ['513'] }, /number is 512/], ['a key that Google does not know, and the site names it', { known: 'cd'.repeat(32) }, /registered at Google/], ['one that the site cannot hold', { size: 26 * 1024 * 1024 + 1 }, /larger than the 25 MB/]] as const) { const r = run(how as Parameters<typeof run>[0]); assert.ok(!r.ok, what); assert.match(r.said, why, what); }
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test('the app for people is looked at after it is signed and before it is kept, and is made only on main, after the build, its tests and lint, and with the approval of its environment', () => {
  const flow = read('../../.github/workflows/android.yml'), release = flow.slice(flow.indexOf('\n  release:'), flow.indexOf('\n  page:')), way = flow.slice(flow.indexOf('\n  way:'), flow.indexOf('\n  release:'));
  assert.ok(release.indexOf('sign.sh') < release.indexOf('final.sh') && release.indexOf('final.sh') < release.indexOf('upload-artifact')); assert.match(release, /^ {4}needs: \[build, tests, green, check\]$/m); for (const j of ['build', 'tests']) assert.match(release, new RegExp(`if: .*&& needs\\.${j}\\.result == 'success' &&`), j); assert.match(release, /^ {4}environment: signing$/m);
  const quick = flow.slice(flow.indexOf('\n  tests:'), flow.indexOf('\n  next:')); assert.match(quick, /gradlew testDebugUnitTest lintRelease /);
  assert.doesNotMatch(way, /secrets\.|environment:/); assert.match(way, /path: pictures/); assert.equal(way.split('upload-artifact').length, 2, 'neither the key nor an app that is signed with it is kept');
});
test('Google knows one name and one key, and they are the ones that the site names', () => { const known = JSON.parse(read('registered.json')) as { package: string; sha256: string }, site = JSON.parse(read('../front/android.json')) as { package: string; certs: string[] }; assert.deepEqual([[known.sha256], known.package], [site.certs, site.package]); });
test('the app installs nothing by itself: it asks Android for no leave to, and the browser gets the file', () => { assert.doesNotMatch(manifest, /INSTALL_PACKAGES|UPDATE_PACKAGES|DOWNLOAD_WITHOUT/); });

test('a build with another signature than the one Google knows, or with none, is red and makes no new one by itself (#171)', () => {
  const flow = read('../../.github/workflows/android.yml'), sign = flow.slice(flow.indexOf('\n  sign:'), flow.indexOf('\n  release:'));
  assert.match(sign, /if: inputs\.new_key\n\s+run: \|\n[^\n]*\n\s+keytool -genkeypair/); assert.equal(sign.split('-genkeypair').length, 2, 'only where somebody asked for it'); assert.ok(sign.indexOf('signed-by.sh') > 0 && sign.indexOf('signed-by.sh') < sign.indexOf('sign.sh ~'), 'looked at before anything is signed');
  assert.match(read('signed-by.txt'), /^SHA1: ([0-9A-F]{2}:){19}[0-9A-F]{2}$/m); assert.equal(spawnSync(join(root, 'signed-by.sh'), ['/nowhere'], { encoding: 'utf8' }).status, 1);
});
