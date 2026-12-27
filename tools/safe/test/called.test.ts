import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { every, faults, uncalled } from '../called.ts';
import { RULES } from '../quick.ts';

const root = path.resolve(import.meta.dirname, '../../..'), of = (files: Record<string, string>, beside: Record<string, string> = {}) => uncalled(new Map(Object.entries(files)), new Map(Object.entries(beside))).map((b) => `${b.file} ${b.name}`);
test('a method that only a test calls is found, as the way to the bucket was', () => {
  const sync = '/** sendFile sends. */ export class Sync { async sendFile(): Promise<void> {} go(): void {} #own(): void {} private inner(): void {} }';
  assert.deepEqual(of({ 'a/sync.ts': sync, 'a/app.ts': "import { Sync } from './sync.ts'; new Sync().go(); // and sendFile, one day" }), ['a/sync.ts Sync.sendFile']);
  assert.deepEqual(of({ 'a/sync.ts': sync.replace('<void> {}', '<void> { return this.sendFile(); }'), 'a/app.ts': "import { Sync } from './sync.ts'; new Sync().go();" }), ['a/sync.ts Sync.sendFile'], 'one that calls itself');
  assert.deepEqual(of({ 'a/sync.ts': sync, 'a/app.ts': "import { Sync } from './sync.ts'; const { sendFile } = new Sync(); new Sync().go(); void sendFile;" }), []);
});
test('an import, a passing on and a call of its own are no use; a real one is, under whatever name it comes', () => {
  const a = 'export const one = (): number => one(); export const two = 2;', use = (s: string) => of({ 'a/a.ts': a, 'a/index.ts': "export { one, two as zwei } from './a.ts';", 'a/app.ts': s });
  assert.deepEqual(use("import { one } from './index.ts'; import './a.ts';"), ['a/a.ts one', 'a/a.ts two']);
  assert.deepEqual(use("import { one as eins, zwei } from './index.ts'; eins(zwei);"), []);
  assert.deepEqual(of({ 'a/a.ts': a, 'a/b.ts': "import { one as x } from './a.ts'; export { x as y };", 'a/index.ts': "export { y as z } from './b.ts';", 'a/app.ts': "import { z } from './index.ts'; z();" }), ['a/a.ts two'], 'renamed on every step');
  assert.deepEqual(of({ 'a/a.ts': 'export function f(x: string): void; export function f(x: number): void; export function f(x: unknown): void { void x; }' }), ['a/a.ts f'], 'with several signatures');
  assert.deepEqual(use("const m = await import('./index.ts'); m.one(); m.two;"), []);
  assert.deepEqual(use("import { one } from './other.ts'; one(); const two = 1; f(two);"), ['a/a.ts one', 'a/a.ts two'], 'another thing of the same name');
  assert.deepEqual(use("import { one, two } from './a.ts'; type X = typeof two; f(one);"), []);
});
test('what builds the app may call, and is not asked about itself', () => assert.deepEqual(of({ 'a/a.ts': 'export const rules = 1;' }, { 'a/build.ts': "import { rules } from './a.ts'; export const unused = rules;" }), []));
test('the list: what is missing, what is no longer true, what has no reason', () => {
  const found = [{ file: 'a.ts', name: 'x', member: false }], n = (list: string) => faults(found, list).length;
  assert.equal(n('# a word\na.ts x: waits for its page'), 0); assert.equal(n(''), 1); assert.equal(n('a.ts x: waits for its page\na.ts y: waits for its page'), 1); assert.equal(n('a.ts x: later'), 2); assert.equal(n('a.ts x: waits for its page\na.ts x: waits for its page'), 1);
});
test('in the app itself nothing is without a caller but what stands in the list', () => { const { n, found, bad } = every(root); assert.deepEqual(bad, []); assert.ok(n > 300 && found.length > 10, `${n} files, ${found.length} found`); });
test('it stands in the check that runs before every push', () => {
  assert.equal((JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as { scripts: { lines: string } }).scripts.lines, 'node tools/safe/quick.ts lines'); assert.ok(RULES.some((r) => !r.quick && r.run.join(' ') === 'node tools/safe/called.ts'));
});
