
import { play, rnd, type St } from './dice98.ts';
const [n, from, secs, kinds, max] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5].split(','), +(process.argv[6] ?? 9)];
const end = Date.now() + secs * 1000; let lives = 0, same = 0, bads = 0; const found = new Map<string, number>();
const sig = (b: string) => b.replace(/after \w+, device \d, \d+: /, '');
for (let s = from; Date.now() < end; s++) {
  const r = rnd(s), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)], order = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5), len = 2 + Math.floor(r() * (max - 1));
  let steps: St[] = Array.from({ length: len }, () => [pick(kinds), Math.floor(r() * n)]); for (let i = 1; i < n; i++) steps.splice(Math.floor(r() * (steps.length + 1)), 0, ['link', i]);
  const a = await play(n, order, steps); lives++; if (!a.bad) continue; { const w = await play(n, order, steps, true); if (w.bad && sig(w.bad) === sig(a.bad)) { same++; continue; } } bads++; let bad = a.bad; if (process.env.NORED) { found.set(sig(bad), (found.get(sig(bad)) ?? 0) + 1); continue; }
  for (let again = true; again && Date.now() < end + 30000;) { again = false; for (let i = 0; i < steps.length; i++) { const less = steps.filter((_, j) => j !== i), b = await play(n, order, less); if (b.bad && sig(b.bad) === sig(bad) && (await play(n, order, less, true)).bad !== b.bad) { steps = less; bad = b.bad; again = true; break; } } }
  const tw = await play(n, order, steps, true), key = `${order.join('')} ${steps.map((x) => x.join('')).join(' ')} => ${bad} || twin: ${tw.bad ?? 'fine'}`; found.set(key, (found.get(key) ?? 0) + 1);
}
console.log(`n=${n} seeds from ${from}: ${lives} lives, ${bads} bad, ${same} as the twin`); for (const [k, v] of [...found].sort((a, b) => a[0].length - b[0].length)) console.log(v, k);
