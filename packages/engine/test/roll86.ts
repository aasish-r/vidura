import { play, rnd } from './dice86.ts';
const [kind, from, secs, kinds, late] = [process.argv[2] as 'Z', +process.argv[3], +process.argv[4], process.argv[5].split(','), process.argv[6] === 'late'];
const end = Date.now() + secs * 1000; let lives = 0, bads = 0; const found = new Map<string, number>(), sig = (x: string) => x.replace(/^\w+: /, '');
if (process.argv[7]) { console.log(await play(kind, process.argv[7].split(' ').map((x) => [x.slice(0, -1), +x.slice(-1)]), true, late)); process.exit(); }
for (let s = from; Date.now() < end; s++) {
  const r = rnd(s), len = 2 + Math.floor(r() * 6); let steps = Array.from({ length: len }, () => [kinds[Math.floor(r() * kinds.length)], Math.floor(r() * 2)] as [string, number]);
  let bad = await play(kind, steps, false, late); lives++; if (!bad) continue; bads++;
  for (let again = true; again && Date.now() < end + 15000;) { again = false; for (let i = 0; i < steps.length; i++) { const less = steps.filter((_, j) => j !== i), b = await play(kind, less, false, late); if (b && sig(b) === sig(bad!)) { steps = less; bad = b; again = true; break; } } }
  const key = `${steps.map((x) => x.join('')).join(' ')} => ${bad}`; found.set(key, (found.get(key) ?? 0) + 1);
}
console.log(`${kind} ${late ? 'late' : ''} seeds from ${from}: ${lives} lives, ${bads} bad`); for (const [k, v] of [...found].sort((a, b) => a[0].length - b[0].length).slice(0, 12)) console.log(v, k);
process.exit();
