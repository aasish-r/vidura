// The version after this one, for the tests of a new version: the same app, whose records have one table more, as a real later release would.
//   node e2e/later.ts <folder>
// With a third word it is this version with one mistake of ours in it: `view`, `page` or `start`. Or with none, and it tells the site what trace it finds: `seen`. The app itself has no way to show that.
//   node e2e/later.ts <folder> view
// `online`: a version like those that were online until 1 January 2027, as far as its files go: a newer one waits there until every window is closed, and the page asks for none.
import { readFileSync } from 'node:fs';
import { build, type Plugin } from 'vite';

const outDir = process.argv[2], wrong = process.argv[3];
/** Which file, what stands there, and what comes after it. The message holds a word that no trace may hold. */
const WRONG: Record<string, [string, RegExp, string]> = {
  view: ['/packages/engine/src/host.ts', /const fn = viewOf\(view\)[^\n]*\n/, "if (view === 'day') throw new TypeError('the ladder');\n"],
  page: ['/apps/web/src/screens/day/day.tsx', /export function DayScreen\([^\n]*\{\n/, "if (at) throw new TypeError('the ladder');\n"],
  // Read where the engine reads it, under the lock of the records: so what is told here was really kept on the disk.
  seen: ['/packages/engine/src/host.ts', /let mistakes: Mistake\[\] = [^\n]*\n/, "if (o.sql) void fetch(`/noted/${encodeURIComponent(JSON.stringify(mistakes))}`).catch(() => {});\n"],
  start: ['/packages/engine/src/host.ts', /export function createEngine\([^\n]*\{\n/, "if (arguments[0].sql) throw new RangeError('the ladder');\n"],
};
if (!outDir) throw new Error('where to?');
let found = false;
const later: Plugin = {
  name: 'vidura-later', enforce: 'pre',
  transform(code, id) {
    if (wrong === 'online') {
      if (id.endsWith('/apps/web/src/sw.ts')) { found = true; return readFileSync(`${import.meta.dirname}/online-sw.txt`, 'utf8'); }
      if (!id.endsWith('/apps/web/src/offline.ts')) return undefined;
      const FOLLOWS = ".then(() => import('./newest.tsx')).then((n) => { n.follow(navigator.serviceWorker); })"; if (!code.includes(FOLLOWS)) throw new Error('that line is not where it was');
      return code.replace(FOLLOWS, '');
    }
    if (wrong) {
      const [file, where, more] = WRONG[wrong]; if (!id.endsWith(file)) return undefined;
      const out = code.replace(where, (x) => x + more); if (out === code) throw new Error('that line is not where it was');
      found = true; return out;
    }
    if (!id.endsWith('/packages/engine/src/saved.ts')) return undefined;
    const out = code.replace(/\]\];(\s+export const VERSION)/, "], ['CREATE TABLE later (x TEXT)']];$1");
    if (out === code) throw new Error('the steps of the records are not where they were');
    found = true; return out;
  },
};
await build({ configFile: `${import.meta.dirname}/../vite.config.ts`, mode: 'pictures', logLevel: 'warn', plugins: [later], worker: { plugins: () => [later] }, build: { outDir, emptyOutDir: true } });
if (!found) throw new Error('nothing is new in it');
