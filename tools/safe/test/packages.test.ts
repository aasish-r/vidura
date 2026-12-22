import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name: string) => readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');
interface Entry { version?: string; resolved?: string; integrity?: string; link?: boolean; hasInstallScript?: boolean }
type Lock = Record<string, Entry>;
const lock = (JSON.parse(read('package-lock.json')) as { packages: Lock }).packages;

/** Packages that bring an install script. None of them runs (.npmrc, and every workflow says so too), and none has to: esbuild and workerd
 *  fall back to the program in their package for this system, and fsevents is for a Mac's file watcher. */
const SCRIPTS = ['esbuild', 'fsevents', 'workerd'];
function wrong(all: Lock): string[] {
  const bad: string[] = [];
  for (const [at, p] of Object.entries(all)) {
    if (!at.includes('node_modules/') || p.link) continue;
    const name = at.slice(at.lastIndexOf('node_modules/') + 13);
    if (!p.resolved?.startsWith(`https://registry.npmjs.org/${name}/-/`)) bad.push(`${name} does not come from npm under its own name`);
    if (!p.integrity?.startsWith('sha512-')) bad.push(`${name} has no checksum`);
    if (p.hasInstallScript && !SCRIPTS.includes(name)) bad.push(`${name} wants to run a script when it is installed`);
  }
  return bad;
}

test('every package comes from npm, with a checksum, and wants no new script', () => { assert.deepEqual(wrong(lock), []); });
test('a package from elsewhere, one without a checksum and one with a script are found', () => {
  const good = lock['node_modules/preact'], at = (p: Entry) => wrong({ 'node_modules/preact': { ...good, ...p } }).length;
  assert.equal(at({}), 0); assert.equal(at({ resolved: 'https://example.com/preact.tgz' }), 1); assert.equal(at({ resolved: 'https://registry.npmjs.org/preakt/-/preakt-1.0.0.tgz' }), 1);
  assert.equal(at({ integrity: undefined }), 1); assert.equal(at({ integrity: 'sha1-x' }), 1); assert.equal(at({ hasInstallScript: true }), 1);
});
test('install scripts are off, also by hand', () => { assert.match(read('.npmrc'), /^ignore-scripts=true$/m); });
test('our own packages name exact versions', () => {
  for (const [at, p] of Object.entries(lock) as [string, { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }][]) {
    if (at.includes('node_modules')) continue;
    for (const [name, v] of Object.entries({ ...p.dependencies, ...p.devDependencies })) assert.ok(name.startsWith('@vidura/') ? v === '*' : /^\d+\.\d+\.\d+$/.test(v), `${at || 'package.json'}: ${name} ${v}`);
  }
});
