// What can be held without a Mac: what the iPhone app asks for, what it lets out, and that its page has the rules of the other phone.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { policy } from '../../android/build.ts';
import { CONFIG } from '../build.ts';

const root = join(import.meta.dirname, '..'), read = (f: string) => readFileSync(join(root, f), 'utf8'), swift = readdirSync(join(root, 'Vidura')).filter((f) => f.endsWith('.swift')), code = (f: string) => read(`Vidura/${f}`).replace(/^\s*\/\/.*$/gm, '');
const plist = read('Info.plist'), rights = read('Vidura.entitlements'), project = read('Vidura.xcodeproj/project.pbxproj');

test('what Capacitor brings and the page does not need is off, and it writes nothing to the phone’s log', () => {
  assert.equal(CONFIG.loggingBehavior, 'none'); assert.equal(CONFIG.ios.webContentsDebuggingEnabled, false); assert.equal(CONFIG.ios.handleApplicationNotifications, false, 'the buttons of a ring come to us and to nobody else');
  for (const p of ['CapacitorHttp', 'CapacitorCookies', 'SystemBars'] as const) assert.deepEqual(CONFIG.plugins[p], { disabled: true }, p); assert.ok(!('url' in CONFIG.server) && !('allowNavigation' in CONFIG.server), 'no other page is ever shown');
  const screen = code('Screen.swift'); assert.match(screen, /setURLSchemeHandler\(files, forURLScheme: "capacitor"\)/); assert.match(screen, /isInspectable = false/); assert.match(screen, /NoWebView\(\)/);
});
test('it asks for nothing but Face ID, and each right has a reason', () => {
  const asks = [...plist.matchAll(/<key>(NS\w+UsageDescription)<\/key>/g)].map((m) => m[1]); assert.deepEqual(asks, ['NSFaceIDUsageDescription']);
  assert.doesNotMatch(plist, /NSAppTransportSecurity|UIBackgroundModes|UIFileSharingEnabled|CFBundleURLTypes|LSApplicationQueriesSchemes/); assert.match(plist, /<key>LSSupportsOpeningDocumentsInPlace<\/key><false\/>/);
  assert.deepEqual([...rights.matchAll(/<key>([^<]+)<\/key>/g)].map((m) => m[1]), ['com.apple.developer.associated-domains', 'com.apple.developer.usernotifications.time-sensitive']);
});
test('nothing of a person’s is written to a log or sent by the shell', () => {
  assert.ok(swift.length > 7); for (const f of swift) assert.doesNotMatch(code(f), /\b(print|NSLog|debugPrint|dump|os_log|Logger|URLSession|URLRequest|CLLocation|registerForRemoteNotifications)\b/, f);
});
test('every key stays on this phone and opens only when it is open', () => {
  const k = code('Keychain.swift'), used = [...k.matchAll(/kSecAttrAccessible\w+/g)].map((m) => m[0]); assert.ok(used.length > 1); for (const u of used) assert.ok(['kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly', 'kSecAttrAccessibleWhenUnlockedThisDeviceOnly'].includes(u), u);
  assert.match(k, /\.biometryCurrentSet/, 'a new finger or face ends it'); assert.doesNotMatch(k, /Synchronizable/);
});
test('the paper behind the page is the design’s', () => {
  const { light, dark } = (JSON.parse(read('../../docs/design/tokens.json')) as { color: Record<'light' | 'dark', { canvas: string }> }).color;
  const made = (JSON.parse(read('Vidura/Assets.xcassets/Canvas.colorset/Contents.json')) as { colors: { color: { components: Record<string, string> } }[] }).colors.map(({ color: { components: c } }) => `#${[c.red, c.green, c.blue].map((x) => x.slice(2)).join('')}`);
  assert.deepEqual(made, [light.canvas, dark.canvas]);
});
test('the page has the same rules as on the other phone, and iOS is not older than the page can use', () => {
  const p = policy('vidura.day'); assert.match(p, /connect-src 'self' https:\/\/vidura\.day wss:\/\/vidura\.day/); assert.match(p, /default-src 'none'/);
  assert.match(project, /IPHONEOS_DEPLOYMENT_TARGET = 18\.0/); assert.match(read('../web/vite.config.ts'), /'safari18'/);
});
test('the project signs with nobody’s name, and the repository holds none', () => { assert.doesNotMatch(project, /DEVELOPMENT_TEAM|PROVISIONING_PROFILE/); });

test('iOS is told on the main thread that a button was heard', () => {
  // As `async` methods these two answer from another thread, and iOS ended the app at every "Done" (run 51882270610).
  const b = code('Bell.swift'); assert.match(b, /didReceive response: UNNotificationResponse, withCompletionHandler done: [^{]+\{ Task \{ @MainActor in await heard\(response\); done\(\) \} \}/);
  assert.doesNotMatch(b, /func userNotificationCenter\([^{]*\) async/); assert.match(b, /willPresent [^{]+withCompletionHandler show/);
});
