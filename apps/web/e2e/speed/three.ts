// `node apps/web/e2e/speed/three.ts <folder>`: the figures of three machines, one file each, and the middle of the three counts (web.yml, speed-middle).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { type Machine, ofThree } from './judge.ts';

const dir = process.argv[2] ?? 'figures', rows = ofThree(readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as Machine));
for (const r of rows) console.log(`${r.over ? 'OVER ' : '     '}${r.what.padEnd(66)} ${r.all.map(Math.round).join(', ')} ${r.unit}, the middle ${Math.round(r.middle)}, at most ${r.most}`);
const over = rows.filter((r) => r.over); console.log(over.length ? `More than promised: ${over.map((r) => r.what).join('; ')}` : 'Green'); if (over.length) process.exitCode = 1;
