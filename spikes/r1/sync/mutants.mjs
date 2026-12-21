// Break one merge rule at a time and check that the property tests notice. Run: node mutants.mjs
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync('core.ts', 'utf8');
const M = [
  ['snapshot brings back replaced words', 'if (s in kb || !has(b, s)) m[s] = ka[s];', 'm[s] = ka[s];'],
  ['snapshot re-adds words replaced here', 'if (s in ka || !has(a, s)) m[s] = kb[s];', 'm[s] = kb[s];'],
  ['late edit revives a forgotten record', 'if (r.gone) continue;', ''],
  ['snapshot revives a forgotten record', 'if (ra?.gone) continue;', ''],
  ['clock ignores what it has seen', /  saw\(s: Stamp\) \{.*\}/, '  saw(s: Stamp) {}'],
  ['last to arrive wins', 'if (!cur || c.s > cur[0])', 'if (true)'],
  ['snapshot overwrites unsent edits', 'if (!out.reg[f] || v[0] > out.reg[f][0]) out.reg[f] = v;', 'out.reg[f] = v;'],
  ['retries applied twice', "if (has(st, c.s)) return false;", ''],
];
let survived = 0;
try {
  for (const [name, from, to] of M) {
    const out = src.replace(from, to); if (out === src) throw new Error('no match: ' + name);
    fs.writeFileSync('core.ts', out);
    const r = spawnSync('node', ['--test', 'sync.test.ts'], { encoding: 'utf8', env: { ...process.env, RUNS: '2000' } });
    const dead = [...new Set([...r.stdout.matchAll(/^✖ (\d+) /gm)].map(m => m[1]))];
    const why = /AssertionError[^\n]*only \d+ histories folded/.test(r.stdout) ? ' (only the coverage guard!)' : '';
    if (!dead.length) survived++;
    console.log(dead.length ? `caught by ${dead}${why}` : 'SURVIVED', '-', name);
  }
} finally { fs.writeFileSync('core.ts', src); }
process.exitCode = survived ? 1 : 0;
