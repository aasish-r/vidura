// Who may import what: the table in docs/architecture.md, held against every import in the sources. And the core reads no clock and draws no lots.
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = `${import.meta.dirname}/../../..`, read = (f: string) => readFileSync(`${root}/${f}`, 'utf8');
/** Each row: the folder it is about, and the names in its second column. */
const rows = [...read('docs/architecture.md').split('## Who may import what')[1].split('\n## ')[0].matchAll(/^\| `([^`]+)` \| (.*?) \| .* \|$/gm)].map((m) => ({ name: m[1], folder: m[1].includes('/') ? m[1] : `packages/${m[1]}`, may: [...m[2].matchAll(/`([^`]+)`/g)].map((x) => x[1]) }));
const imports = (folder: string) => new Set(globSync(`${folder}/src/**/*.{ts,tsx}`, { cwd: root }).flatMap((f) => [...read(f).matchAll(/^(?:import(?:[\s\w{},*$]*?\bfrom)?|export[\s\w{},*$]*?\bfrom) ?'([^'.][^']*)'|\bimport\('([^'.][^']*)'\)/gm)].map((m) => (m[1] ?? m[2]).replace(/\?.*$/, ''))));
const fits = (what: string, may: string) => what === may || (may.endsWith('/*') ? what.startsWith(may.slice(0, -1)) : may.includes('/') && may.startsWith('@vidura') ? false : what.startsWith(`${may}/`) || what === `@vidura/${may}` || what.startsWith(`@vidura/${may}/`));

test('every package imports only what the table allows', () => {
  assert.ok(rows.length >= 11, `${rows.length} rows`);
  // "#india": a package's own name for one of its own files, which Node and a browser read differently. It has to stay inside the package.
  const own = (folder: string, what: string) => { if (!what.startsWith('#')) return false; const to = (JSON.parse(read(`${folder}/package.json`)) as { imports?: Record<string, Record<string, string>> }).imports?.[what]; assert.ok(to, `${folder} has no ${what}`); for (const f of Object.values(to)) assert.ok(/^\.\/src\/(?:[\w-]+\/)*[\w-]+\.ts$/.test(f) && existsSync(`${root}/${folder}/${f}`), `${what} is ${f}`); return true; };
  for (const { name, folder, may } of rows) for (const what of imports(folder)) if (!own(folder, what) && !/^(node:|cloudflare:|virtual:)/.test(what) && what !== `@vidura/${name}` && !what.startsWith(`@vidura/${name}/`)) assert.ok(may.some((m) => fits(what, m)), `${name} imports ${what}`);
});
test('every package has a row, and no row allows what nobody uses', () => {
  for (const p of globSync('packages/*/package.json', { cwd: root })) assert.ok(rows.some((r) => `${r.folder}/package.json` === p), p);
  for (const { name, folder, may } of rows) { assert.ok(existsSync(`${root}/${folder}`), folder); if (folder === 'apps/android') continue; const used = [...imports(folder)]; for (const m of may) assert.ok(used.some((u) => fits(u, m)), `${name} no longer imports ${m}`); }
});
test('the core reads no clock, no random numbers and no network', () => {
  for (const f of globSync('packages/core/src/**/*.ts', { cwd: root })) assert.doesNotMatch(read(f).replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''), /\bDate\.now\b|\bnew Date\(\)|\bMath\.random\b|\bcrypto\.|\bfetch\(|\bperformance\.now\b/, f);
});
