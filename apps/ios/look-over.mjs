// node look-over.mjs <archive>   What would be sent to Apple: is it whole, for a real iPhone, and without anything that is only for us? On a Mac.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const app = join(process.argv[2], 'Products/Applications/Vidura.app'), run = (cmd, ...a) => execFileSync(cmd, a, { encoding: 'utf8' }).trim();
const info = JSON.parse(run('plutil', '-convert', 'json', '-o', '-', join(app, 'Info.plist'))), files = readdirSync(app, { recursive: true, encoding: 'utf8' });
assert.equal(info.CFBundleIdentifier, 'day.vidura.app'); assert.equal(info.MinimumOSVersion, '18.0'); assert.match(info.CFBundleVersion, /^\d+$/); assert.ok(info.DTSDKName.startsWith('iphoneos'), info.DTSDKName);
assert.equal(run('lipo', '-archs', join(app, 'Vidura')), 'arm64', 'for a real iPhone and nothing else');
for (const f of ['public/index.html', 'rules.txt', 'host.txt', 'capacitor.config.json', 'PrivacyInfo.xcprivacy', 'Assets.car']) assert.ok(existsSync(join(app, f)), `${f} is not in it`);
const page = readFileSync(join(app, 'public/index.html'), 'utf8'); assert.ok(page.includes(readFileSync(join(app, 'rules.txt'), 'utf8')), 'the page has its rules in it');
for (const f of files) assert.doesNotMatch(f, /\.(map|swift|xctest|p8|p12|mobileprovision)$|(^|\/)(parts|long|sw)\.(html|js)$/, f);
const frameworks = files.filter((f) => /^Frameworks\/[^/]+$/.test(f)); let size = 0; for (const f of files) { const s = statSync(join(app, f)); if (s.isFile()) size += s.size; }
console.log(`Vidura ${info.CFBundleShortVersionString} (${info.CFBundleVersion}), ${info.DTSDKName}, ${(size / 1e6).toFixed(1)} MB unpacked, frameworks: ${frameworks.join(', ') || 'none'}. Whole, and not signed.`);
