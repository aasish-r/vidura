import { play, type St } from './dice98.ts';
const parse = (s: string): St[] => s.split(' ').map((x) => [x.replace(/\d+$/, ''), +x.match(/\d+$/)![0]]);
const [order, steps, mode] = process.argv.slice(2);
if (mode === 'all') { const p = (a: number[]): number[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => p([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]))); for (const o of p([...order].map(Number))) { const r = await play(o.length, o, parse(steps)); console.log(o.join(''), r.bad ?? 'fine'); } }
else { const r = await play(order.length, [...order].map(Number), parse(steps), mode === 'twin', true); console.log(r.bad ?? 'fine'); }
