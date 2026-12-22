// The version after this one, for the tests of a new version: the same app, whose records have one table more, as a real later release would.
//   node e2e/later.ts <folder>
import { build, type Plugin } from 'vite';

const outDir = process.argv[2];
if (!outDir) throw new Error('where to?');
let found = false;
const later: Plugin = {
  name: 'vidura-later', enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/packages/engine/src/saved.ts')) return undefined;
    const out = code.replace(/\]\];(\s+export const VERSION)/, "], ['CREATE TABLE later (x TEXT)']];$1");
    if (out === code) throw new Error('the steps of the records are not where they were');
    found = true; return out;
  },
};
await build({ configFile: `${import.meta.dirname}/../vite.config.ts`, mode: 'pictures', logLevel: 'warn', plugins: [later], worker: { plugins: () => [later] }, build: { outDir, emptyOutDir: true } });
if (!found) throw new Error('nothing is new in it');
