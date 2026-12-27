// node tools/short-pieces.mjs   Looks for the pieces that the rules are made of, and writes tools/short-pieces.json. Four minutes.
// Needed only when a build is over its limit again and the pieces no longer fit: they are chosen by what they save, and an older list still works. Needs a build made with PLAIN=1.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SIGNS, texts } from './short.ts';

const at = new URL('../dist/assets/', import.meta.url), size = (s) => Buffer.byteLength(s), files = readdirSync(at).filter((f) => f.endsWith('.js') && /^(?:care|tender|turn|turns|clock|numbers|lines|must-not|tongues|dose|stops|gate|understood)-/.test(f)).map((f) => readFileSync(new URL(f, at), 'utf8')).filter((c) => c.length > 5_000);
let all = [...new Set(files.flatMap(texts))].join('\n'); const before = size(all), pieces = [], began = Date.now(), one = SIGNS.filter((c) => c < ' ').length;
while (pieces.length < SIGNS.length && Date.now() - began < 240_000) {
  const seen = new Map(); for (let n = 2; n <= 22; n += n < 8 ? 1 : 2) for (let i = 0; i + n <= all.length; i++) { const s = all.slice(i, i + n); seen.set(s, (seen.get(s) ?? 0) + 1); }
  const wide = pieces.length < one ? 1 : 2, best = [...seen].filter(([s, n]) => n > 3 && !/[\t\n]/.test(s)).map(([s, n]) => [s, n * (size(s) - wide)]).sort((a, b) => b[1] - a[1]).slice(0, 400), taken = [];
  for (const [s] of best) {
    if (pieces.length >= SIGNS.length || taken.length >= 6) break; if (taken.some((x) => x.includes(s) || s.includes(x) || x.slice(-2) === s.slice(0, 2) || s.slice(-2) === x.slice(0, 2))) continue;
    const w = pieces.length < one ? 1 : 2, saves = (all.split(s).length - 1) * (size(s) - w) - size(s) - 1; if (saves < 12) continue; all = all.split(s).join(SIGNS[pieces.length]); pieces.push(s); taken.push(s);
  }
  if (!taken.length) break;
}
writeFileSync(new URL('./short-pieces.json', import.meta.url), `${JSON.stringify(pieces, null, 1)}\n`); console.log(`${pieces.length} pieces: ${before} bytes are ${size(all)}`);
