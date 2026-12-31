// The table in which a file says which letters its codes stand for (tools/pdf-limits.ts). Each file here has some two kilobytes, and is read in a process of its own with little memory.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { deflateSync } from 'node:zlib';
import { limited } from '../tools/pdf-limits.ts';

const cmap = (body: string) => `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n${body}\nendcmap end end`;
const LETTERS = '1 beginbfrange <0001> <0006> <0041> endbfrange', long = (n: number) => '0041'.repeat(n), hex = (n: number, w: number) => n.toString(16).padStart(w, '0');
/** One page that writes "ABCDEF" in a font with this table. */
function file(table: string): Buffer {
  const parts = [Buffer.from('%PDF-1.7\n')], at: number[] = [], size = () => parts.reduce((n, b) => n + b.length, 0), put = (s: string, data?: string) => { at.push(size()); const d = data === undefined ? undefined : deflateSync(Buffer.from(data, 'latin1'), { level: 9 }); parts.push(Buffer.from(`${at.length} 0 obj\n${d ? `<< /Filter /FlateDecode /Length ${d.length} >>\nstream\n` : s}`), ...(d ? [d, Buffer.from('\nendstream')] : []), Buffer.from('\nendobj\n')); };
  put('<< /Type /Catalog /Pages 2 0 R >>'); put('<< /Type /Pages /Count 1 /Kids [3 0 R] >>'); put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 7 0 R >>'); put('<< /Type /Font /Subtype /Type0 /BaseFont /T /Encoding /Identity-H /DescendantFonts [5 0 R] /ToUnicode 8 0 R >>');
  put('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /T /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 600 /FontDescriptor 6 0 R >>'); put('<< /Type /FontDescriptor /FontName /T /Flags 32 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 900 /Descent -200 /CapHeight 700 /StemV 80 >>'); put('', 'BT /F1 9 Tf 1 0 0 1 50 800 Tm <000100020003000400050006> Tj ET'); put('', table);
  const xref = size(); parts.push(Buffer.from(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${at.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)); return Buffer.concat(parts);
}
const here = (p: string) => JSON.stringify(new URL(p, import.meta.url).href);
const LIBRARY = readFileSync(new URL(import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')), 'utf8'), home = mkdtempSync(path.join(tmpdir(), 'tables-')), ours = path.join(home, 'worker.mjs'); writeFileSync(ours, limited(LIBRARY)); after(() => rmSync(home, { recursive: true, force: true }));
/** What stands on the page, read with the limits as the build puts them in, or how the process ended. */
function read(b: Buffer): Promise<string> {
  const run = `import { registerHooks } from 'node:module'; import { readFileSync } from 'node:fs'; registerHooks({ load(u, c, n) { const r = n(u, c); return u.endsWith('/legacy/build/pdf.worker.mjs') ? { ...r, source: readFileSync(${JSON.stringify(ours)}, 'utf8') } : r; } });
    await import(${here('../src/pdf-thread.ts')}); const { open } = await import(${here('../src/pdf.ts')}); const r = await open(new Uint8Array(Buffer.from(process.argv[1], 'base64')), { shapes: [], thread: 'here' }); console.log(r.ok ? 'read ' + r.pages[0].map((x) => x.s).join('') : 'not read'); process.exit(0);`;
  return new Promise((done) => { const p = spawn(process.execPath, ['--max-old-space-size=256', '--input-type=module', '-e', run, b.toString('base64')], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = ''; p.stdout.on('data', (x) => { out += x; }); p.on('close', (code, by) => done(code === 0 ? out.trim() : `ended by ${by ?? code}`)); });
}
test('an ordinary table is read, also a full one and one with the longest word that is allowed', async () => {
  const full = Array.from({ length: 256 }, (_, i) => `1 beginbfrange <${hex(i, 2)}00> <${hex(i, 2)}ff> <${hex(i === 0 ? 0x40 : i, i === 0 ? 4 : 2)}${i === 0 ? '' : '00'}> endbfrange`).join('\n');
  assert.deepEqual(await Promise.all([LETTERS, full, `1 beginbfchar <0001> <${long(256)}> endbfchar`].map((t) => read(file(cmap(t))))), ['read ABCDEF', 'read ABCDEF', `read ${'A'.repeat(256)}\x02\x03\x04\x05\x06`]);
});
test('a table that asks for more than a font can need is set aside, whichever way it asks, and the reader goes on', async () => {
  const wide = (t: string) => Array.from({ length: 255 }, (_, i) => `1 beginbfrange <${hex(i + 1, 2)}0000> <${hex(i + 1, 2)}ffff> <${t}> endbfrange`).join('\n');
  const all = { range: `1 beginbfrange <0000> <ffff> <${long(20_000)}> endbfrange`, 'one letter too long': `1 beginbfchar <0001> <${long(257)}> endbfchar`, 'in a list': `1 beginbfrange <0001> <0002> [<${long(257)}> <0041>] endbfrange`, 'many of the allowed length': wide(long(256)), 'more codes than there are': wide('0041'), 'numbers in place of letters': Array.from({ length: 255 }, (_, i) => `1 begincidrange <${hex(i + 1, 2)}0000> <${hex(i + 1, 2)}ffff> 65 endcidrange`).join('\n'), 'as text': `1 beginbfrange <0000> <ffff> (${'\\000A'.repeat(20_000)}) endbfrange`, 'one string without an end': `1 beginbfchar <0001> <${long(5_000_000)}> endbfchar` };
  for (const [what, table] of Object.entries(all)) { const b = file(cmap(table)); assert.ok(b.length < 60_000, what); const said = await read(b); assert.match(said, /^(?:read|not read)/, what); assert.ok(!/A{200}|^read ABCDEF$/.test(said), `${what}: ${said.slice(0, 80)}`); }
});
test('a library in which a place is missing, or there twice, stops the build', () => {
  const code = LIBRARY; assert.notEqual(limited(code), code); assert.throws(() => limited(code.replace('const MAX_MAP_RANGE = 2 ** 24 - 1;', '')), /0 times/); assert.throws(() => limited(limited(code)), /times/);
});
