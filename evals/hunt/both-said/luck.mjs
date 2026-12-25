// Plays each planted fault that names `file` n times, three at a time, and says which are noticed only sometimes.
import { readFileSync } from 'node:fs'; import { spawn } from 'node:child_process';
const [file, n, skip] = process.argv.slice(2), src = readFileSync('packages/engine/tools/breaks.mjs', 'utf8');
const names = src.split('\n').filter((l) => l.startsWith("  ['") && l.includes(`'${file}', '`)).map((l) => /^ {2}\['((?:[^'\\]|\\.)*)'/.exec(l)[1].replace(/\\'/g, "'"));
const jobs = names.flatMap((x) => Array.from({ length: +n }, () => x)), miss = new Map(); let i = 0;
const run = (x) => new Promise((y) => { const p = spawn(process.execPath, ['packages/engine/tools/breaks.mjs', x], { stdio: ['ignore', 'pipe', 'ignore'] }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.on('close', () => { y(o.split('\n').filter((l) => !l.startsWith('caught') && l.includes(x)).length); }); });
await Promise.all([0, 1, 2].map(async () => { while (i < jobs.length) { const x = jobs[i++]; if (await run(x)) miss.set(x, (miss.get(x) ?? 0) + 1); } }));
console.log(`${names.length} faults, ${n} times each`); for (const [k, v] of miss) console.log(`${v} of ${n} missed: ${k}`);
