// The first screen's script, compressed, without the engine. The limit is 90 KB.
import { readFileSync } from 'node:fs';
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
if (total > LIMIT) process.exit(1);
