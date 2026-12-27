// node unblock/said.mjs <folder>      makes packages/engine/test/said.json from what RECORD=<folder>/<test>.jsonl wrote down. Where a sentence was read in more than one way on one day, the most frequent one is taken.
import { globSync, readFileSync, writeFileSync } from 'node:fs';
const all = new Map(), two = new Set();
for (const f of globSync(`${process.argv[2]}/*.jsonl`)) for (const l of readFileSync(f, 'utf8').split('\n')) { if (!l) continue; let r; try { r = JSON.parse(l); } catch { continue; } const [k, a] = r, s = JSON.stringify(a), m = all.get(k) ?? new Map(); m.set(s, (m.get(s) ?? 0) + 1); all.set(k, m); if (m.size > 1) two.add(k); }
const out = [...all].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, m]) => [k, JSON.parse([...m].sort((a, b) => b[1] - a[1])[0][0])]);
writeFileSync('packages/engine/test/said.json', `{\n${out.map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`); console.log(out.length, 'sentences,', two.size, 'read in more than one way');
