// The finished files are written shorter than the sources (tools/short.ts). What comes back out must be what went in, letter for letter, and a file that was shortened must do what it did.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { FILE, HEAD, pack, SIGNS, shorten } from '../tools/short.ts';

const LONG = String.raw`(?:chest|heart|breath) (?:pain|\p{L}+ )(?:is|was|\w+ )?(?:very|so|really) (?:bad|heavy|tight)`;
const SOURCE = [
  `const w = (s) => new RegExp('(?:' + s + ')', 'u');`, `export const text = ${JSON.stringify(`${LONG} "quoted" \\ back`)};`, `export const one = w(${JSON.stringify(LONG)});`, `export const re = /${LONG}(?!x)/giu;`,
  `const part = 'x|y'; export const mixed = \`(?:\${part}) ${LONG.replaceAll('\\', '\\\\')} \${part}\`;`, `export const raw = String.raw\`${LONG} \${part}\`;`, `export const script = 'నాకు ఊపిరి ఆడటం లేదు (?:మూతి|ముఖం) మూచ్చు విட முடியவில்லை (?:அப்பா|அம்மா)';`,
  `export const later = () => /${LONG}/u;`, `export const o = { 'a key that is long enough to be taken for a text': 1 };`,
].join('\n');
async function load(code: string, name: string, dir: string): Promise<Record<string, unknown>> { writeFileSync(path.join(dir, name), code); return import(pathToFileURL(path.join(dir, name)).href); }
test('a shortened file holds the same texts and rules as before', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'short-')); try {
    writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); writeFileSync(path.join(dir, FILE), HEAD); const made = shorten(SOURCE), a = await load(SOURCE, 'a.js', dir), b = await load(made, 'b.js', dir);
    assert.ok(Buffer.byteLength(made) < Buffer.byteLength(SOURCE), 'it is shorter'); assert.match(made, /later = \(\) => \/\(\?:chest/, 'what is inside a function is left alone: it would be put back each time');
    for (const k of Object.keys(a)) if (typeof a[k] !== 'function') assert.equal(k === 'o' ? JSON.stringify(b[k]) : String(b[k]), k === 'o' ? JSON.stringify(a[k]) : String(a[k]), k);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('a text with one of our signs in it is left as it is', () => { assert.equal(pack(`${LONG}${SIGNS[3]}`), undefined); assert.equal(pack(`${LONG}${SIGNS.at(-1)}`), undefined); });
test('no source of ours uses one of the signs', () => { for (const f of ['care', 'medicine-words', 'guard', 'numbers', 'one-road', 'answered']) { const s = readFileSync(new URL(`../../../packages/assistant/src/${f}.ts`, import.meta.url), 'utf8'); assert.ok(!SIGNS.some((c) => s.includes(c)), f); } });
