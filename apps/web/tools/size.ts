// The first screen's script, compressed, without the engine. The limit is 90 KB.
// Then the engine, as it is read by its thread and so not compressed: what it loads before the first day, and that together with what it may fetch after it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 90_000;
const dist = path.resolve(import.meta.dirname, '../dist');
type Chunk = { file: string; imports?: string[]; isEntry?: boolean };
const chunks = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>;

const files = new Set<string>();
const add = (name: string) => { const c = chunks[name]; if (files.has(c.file)) return; files.add(c.file); for (const i of c.imports ?? []) add(i); };
add('index.html');
const total = [...files].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f)), { level: 9 }).length, 0);
console.log(`First screen's script: ${(total / 1000).toFixed(1)} KB compressed, of ${LIMIT / 1000} KB`);

// 699 KB was the engine on the morning of 22 December 2026. Six hours and some hundred languages of word lists later it was 1,152, and the first day took half as long again (decision 073).
const BEFORE = 700_000, ALL = 1_900_000, assets = path.join(dist, 'assets'), size = (f: string) => statSync(path.join(assets, f)).size;
const engine = readdirSync(assets).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]; if (!engine) throw new Error('the engine is not in this build');
/** Every file that `from` needs, itself included. `later`: also the ones it fetches only when they are asked for. */
const closure = (from: string, later: boolean): Set<string> => {
  const all = new Set<string>(), look = (f: string) => { if (all.has(f)) return; all.add(f); const s = readFileSync(path.join(assets, f), 'utf8'); for (const m of s.matchAll(later ? /(?:from|import)\s*\(?\s*["'`]\.\/([\w.-]+\.js)["'`]/g : /(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g)) look(m[1]); }; look(from); return all;
};
const sum = (files: Set<string>) => [...files].reduce((n, f) => n + size(f), 0), before = sum(closure(engine, false)), all = sum(closure(engine, true));
console.log(`The engine before the first day: ${Math.round(before / 1000)} KB, of ${BEFORE / 1000} KB. With what it may fetch after it: ${Math.round(all / 1000)} KB, of ${ALL / 1000} KB`);
if (total > LIMIT || before > BEFORE || all > ALL) process.exit(1);
