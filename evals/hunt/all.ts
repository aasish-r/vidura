// Every find so far, played again, three at a time. It prints which scripts broke off, and lays what each one said beside it (`<name>.out`) for a person to read: they judge nothing by themselves.
import { spawn } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname, todo = readdirSync(here).filter((f) => f.endsWith('.ts') && !['all.ts', 'life.ts', 'prepare.ts'].includes(f)), broke: string[] = [];
const one = (f: string) => new Promise<void>((done) => { let out = ''; const p = spawn(process.execPath, [path.join(here, f)], { timeout: 110_000 }); p.stdout.on('data', (x) => { out += x; }); p.stderr.on('data', (x) => { out += x; }); p.on('close', (code) => { writeFileSync(path.join(here, f.replace(/ts$/, 'out')), out); if (code) broke.push(f); console.log(`${code ? 'BROKE OFF' : 'played   '} ${f.padEnd(28)} ${out.split('\n').length} lines`); done(); }); });
await Promise.all([0, 1, 2].map(async () => { for (let f = todo.shift(); f; f = todo.shift()) await one(f); }));
console.log(broke.length ? `Broke off: ${broke.join(', ')}` : 'All were played. Now read them.'); process.exitCode = broke.length ? 1 : 0;
