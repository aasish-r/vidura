// The rules are long expressions made of the same few pieces: `(?:`, `\w+ )`, the same endings. In the finished files each piece stands once, and a sign that no rule uses stands in its place. The sources are not touched.
// The thread reads that much less at every opening. What it pays for it is one pass over the text while the file starts (docs/decisions, "short in the finished files").
// Nothing is guessed: each text is put back together here in the build, and the build stops if a letter is different.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseAst } from 'rolldown/parseAst';
import type { Plugin } from 'vite';

/** The pieces, most useful first. Later ones are made of earlier ones. Made by tools/short-pieces.mjs from the finished files; a rule that is added later is only a little longer than it could be. */
const PIECES = JSON.parse(readFileSync(new URL('./short-pieces.json', import.meta.url), 'utf8')) as string[];
/** Signs that no rule and no line of ours uses. A text that has one of them stays as it is. */
export const SIGNS = [...[...Array(31)].map((_, i) => String.fromCharCode(i + 1)).filter((c) => !/[\t\n\r]/.test(c)), ...[...Array(180)].map((_, i) => String.fromCharCode(0x700 + i))];
if (PIECES.length > SIGNS.length) throw new Error('more pieces than signs');
const MARKS = new RegExp(`[${SIGNS.join('')}]`, 'g');
const ONE = SIGNS.filter((c) => c < '\x20').join('');
/** Every piece written out in full, so that putting a text back is one pass and not one for each piece. */
const FULL = PIECES.reduce<string[]>((all, p) => [...all, back(p, all)], []);
function back(text: string, full: string[]): string { return text.replace(MARKS, (c) => full[SIGNS.indexOf(c)]); }
const LONGEST = PIECES.map((p, i) => [p, SIGNS[i]] as const);
export function pack(text: string): string | undefined {
  if (SIGNS.some((c) => text.includes(c))) return undefined; const short = LONGEST.reduce((s, [p, c]) => s.replaceAll(p, c), text);
  if (back(short, FULL) !== text) throw new Error(`a text is not the same after it was put back: ${text.slice(0, 60)}`); return short;
}
/** What puts them back: one small file that the others ask for. The pieces are written as the signs have them, and are written out once. */
export const HEAD = `export const r=s=>u(s.raw[0]),u=(()=>{let k=${quoted(ONE)},f=[],b=s=>s.replace(/[\\x01-\\x08\\x0b\\x0c\\x0e-\\x1f\\u0700-\\u07b3]/g,c=>f[c<" "?k.indexOf(c):c.charCodeAt()-${0x700 - ONE.length}]);for(let p of ${quoted(PIECES.join('\t'))}.split("\\t"))f.push(b(p));return b})();`;
const VERSION = createHash('sha256').update(HEAD).digest('hex').slice(0, 8); export const FILE = `short-${VERSION}.js`; const ASK = `import{u as $u,r as $r}from"./${FILE}";`;
/** A string as a script holds it, with our signs as they are: escaped, each would be four letters. Between raw marks a backslash stands once and not twice. */
function quoted(s: string): string { return `"${s.replace(/[\\"\n\r\u2028\u2029]/g, (c) => ({ '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r' })[c] ?? `\\u${c.charCodeAt(0).toString(16)}`)}"`; }

/** Every long text of a file that is made once, for the tool that looks for the pieces. */
export function texts(code: string): string[] { const all: string[] = []; shorten(code, (t) => all.push(t)); return all; }
type Node = { type: string; start: number; end: number; [k: string]: unknown };
/** One finished file, shorter. Only what stands outside of every function: that is made once, and never again while somebody waits. */
export function shorten(code: string, see?: (text: string) => void): string {
  const cuts: { from: number; to: number; text: string }[] = [];
  const take = (n: Node, text: string, wrap: (packed: string) => string): void => { if (see) { see(text); return; } const p = pack(text); if (p === undefined) return; const made = wrap(/`|\$\{|\\$|[\n\r]/.test(p) ? `$u(${quoted(p)})` : [`$u(${quoted(p)})`, `$r\`${p}\``].sort((a, b) => Buffer.byteLength(a) - Buffer.byteLength(b))[0]); if (Buffer.byteLength(made) < Buffer.byteLength(code.slice(n.start, n.end)) - 8) cuts.push({ from: n.start, to: n.end, text: made }); };
  const walk = (n: unknown, inside: boolean, raw = false): void => {
    if (Array.isArray(n)) { for (const x of n) walk(x, inside, raw); return; } if (!n || typeof n !== 'object') return; const x = n as Node;
    if (/^(?:Import|Export(?:All|Named))/.test(x.type) && x.source) return; if (x.type === 'Property' && !x.computed) { walk(x.value, inside); return; }
    if (x.type === 'Literal' && typeof x.value === 'string' && x.value.length > 24) { if (!inside) take(x, x.value, (p) => p); return; }
    const re = x.regex as { pattern: string; flags: string } | undefined; if (x.type === 'Literal' && re) { if (!inside && re.pattern.length > 50) take(x, re.pattern, (p) => `new RegExp(${p},"${re.flags}")`); return; }
    if (x.type === 'TaggedTemplateExpression') { walk(x.quasi, inside, /^String\.raw$/.test(code.slice((x.tag as Node).start, (x.tag as Node).end)) ? true : undefined as never); return; }
    if (x.type === 'TemplateLiteral') { if (raw !== undefined && !inside) for (const q of x.quasis as (Node & { value: { raw: string; cooked: string } })[]) { const text = raw ? q.value.raw : q.value.cooked; if (text.length > 24 && !(raw && /`|\$\{/.test(text))) take(q, text, (p) => `\${${p}}`); } walk(x.expressions, inside); return; }
    const fn = inside || /Function|^MethodDefinition$|^PropertyDefinition$/.test(x.type); for (const k in x) if (k !== 'type') walk(x[k], fn);
  };
  walk(parseAst(code).body, false); if (!cuts.length) return code;
  let out = '', at = 0; for (const c of cuts.sort((a, b) => a.from - b.from)) { out += code.slice(at, c.from) + c.text; at = c.to; } out = ASK + out + code.slice(at);
  return Buffer.byteLength(out) < Buffer.byteLength(code) ? out : code;
}
/** For the engine's thread only. The page's own script goes compressed over the wire and is small. */
export function short(): Plugin {
  return {
    name: 'vidura-short',
    // A file's name says what is in it, and that hangs on the pieces as well.
    augmentChunkHash: () => VERSION + shorten.toString().length,
    generateBundle: { order: 'post', handler(_, bundle) { let any = false; for (const f of Object.values(bundle)) if (f.type === 'chunk' && f.code.length > 5_000) { const is = shorten(f.code); any ||= is !== f.code; f.code = is; } if (any) this.emitFile({ type: 'asset', fileName: `assets/${FILE}`, source: HEAD }); } },
  };
}
