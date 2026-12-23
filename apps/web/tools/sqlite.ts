// SQLite comes with every way there is of keeping files in a browser, and one more for calling it from a page. We use one (packages/engine/src/browser.ts).
// The others are switched off when it starts (`sqlite3ApiConfig` in worker.ts), and were still read by every phone at every opening, before the first day.
// They are left out of the build here. The file in packages/engine/vendor stays as its makers published it, and a test holds its sum.
import type { Plugin } from 'vite';

const BLOCK = '\nglobalThis.sqlite3ApiBootstrap.initializers.push(function(sqlite3){', END = /\ntry\{\s*const bootstrapConfig/;
/** Each part that we never start, by a line that only it has. */
const UNUSED: Record<string, string> = {
  'calling it from a page': 'sqlite3.initWorker1API = function(){', 'tables made of code': 'sqlite3.vtab = vtab;', 'files in localStorage': 'if( sqlite3.config.disable?.vfs?.kvvfs ){',
  'files with a second thread': 'const opfsUtil = sqlite3.opfs = Object.create(null);', 'the first way of those': 'const installOpfsVfs = async function(options){', 'the second way of those': 'const installOpfsWlVfs = async function(options){',
};
/** The library without them. It throws when a part is not there exactly once: then the library is a new one, and somebody has to look. */
export function slim(code: string): string {
  const at: number[] = []; for (let i = code.indexOf(BLOCK); i >= 0; i = code.indexOf(BLOCK, i + 1)) at.push(i); const end = code.search(END); if (end < 0) throw new Error('SQLite: its end was not found');
  const parts = at.map((from, i) => ({ from, to: at[i + 1] ?? end })).map((x) => ({ ...x, text: code.slice(x.from, x.to) })); let out = code;
  for (const [what, line] of Object.entries(UNUSED)) { const mine = parts.filter((p) => p.text.includes(line)); if (mine.length !== 1) throw new Error(`SQLite: ${what} is there ${mine.length} times`); out = out.replace(mine[0].text, () => '\n'); }
  return unnamed(out);
}
/** Each function of the library is handed over twice: as an export of the program, which is what the library calls, and as `Module['_sqlite3_open']`, which nobody does. The second one is left out. */
const TWICE = /^ {2}(_\w+) = Module\['(_\w+)'\] = wasmExports\['\w+'\];\n/gm;
function unnamed(code: string): string {
  const names = new Set<string>(); const out = code.replace(TWICE, (line, name: string, as: string) => { if (name !== as) return line; names.add(name); return ''; }); if (names.size < 200) throw new Error(`SQLite: only ${names.size} functions were handed over twice`);
  // Each still stands once, where it is declared. Anywhere else would be a use.
  const seen = new Map<string, number>(); for (const m of out.matchAll(/(?<![\w$])_\w+/g)) if (names.has(m[0])) seen.set(m[0], (seen.get(m[0]) ?? 0) + 1); for (const [name, n] of seen) if (n > 1) throw new Error(`SQLite: ${name} is used by its second name`);
  return out;
}
export const sqlite = (): Plugin => ({ name: 'vidura-sqlite', transform: { order: 'pre', handler: (code, id) => (id.split('?')[0].endsWith('/vendor/sqlite3.mjs') ? { code: slim(code), map: null } : undefined) } });
