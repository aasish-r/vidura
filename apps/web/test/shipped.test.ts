import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { build, type Plugin } from 'vite';
import { LIST, compare, folder } from '../tools/shipped.ts';

const root = path.resolve(import.meta.dirname, '..');
/** The app's real build, with nothing written to the disk. */
const built = (...plugins: Plugin[]) => build({ root, configFile: path.join(root, 'vite.config.ts'), mode: 'production', logLevel: 'silent', plugins, build: { write: false } });

test('what the build puts on a device is what the list says', async () => { await built(); });
test('a package that is new in the build stops it', async () => {
  const smuggled: Plugin = { name: 'smuggled', transform: { order: 'pre', handler: (code, id) => (id.endsWith('/src/main.tsx') ? `import * as extra from 'jsqr'; globalThis.extra = extra;\n${code}` : undefined) } };
  await assert.rejects(built(smuggled), /jsqr 1\.4\.0 would reach people's devices/);
});
test('packages that only a worker uses are on the list too', () => {
  const list = readFileSync(LIST, 'utf8');
  for (const name of ['@noble/ciphers', 'hpke']) assert.match(list, new RegExp(`^${name} \\d`, 'm'));
});
test('nothing that could read a file is delivered: a PDF is kept and not read (#142)', async () => {
  assert.doesNotMatch(readFileSync(LIST, 'utf8'), /pdf|ocr|tesseract/i);
  const out = await built(), files = (Array.isArray(out) ? out : [out]).flatMap((o) => ('output' in o ? o.output.map((f) => f.fileName) : [])); assert.ok(files.length > 20); assert.deepEqual(files.filter((f) => /pdf|paper-rules|bank-papers/i.test(f)), []);
});
test('new, changed and gone are each said', () => {
  assert.deepEqual(compare('# a note\na 1.0.0\n', ['a 1.0.0']), []);
  assert.equal(compare('a 1.0.0\n', ['a 1.0.0', 'b 1.0.0']).length, 1); assert.equal(compare('a 1.0.0\n', ['a 1.0.1']).length, 2); assert.equal(compare('a 1.0.0\n', []).length, 1);
});
test('a module is counted for the innermost package', () => {
  assert.equal(folder('/x/node_modules/@a/b/node_modules/c/lib/i.js?v=1'), '/x/node_modules/@a/b/node_modules/c');
  assert.equal(folder('\0/x/node_modules/@a/b/i.js'), '/x/node_modules/@a/b'); assert.equal(folder('/x/packages/core/src/index.ts'), undefined);
});
