// How big is a life of 50,000 records, and what does a new device have to do? Run: node bench.ts
import { randomBytes } from 'node:crypto';
import { apply, canon, empty, join, stamp, type Change, type State } from './core.ts';
import { open, padded, seal } from './device.ts';

const N = 50_000, id = () => randomBytes(12).toString('base64url');
const shops = ['Fresh Basket', 'City Metro', 'Corner Pharmacy', 'Blue Cab', 'Green Leaf Dosa', 'Book Nook'], say = 'Paid six hundred for dinner with Asha and moved the review to Saturday morning'.split(' ');
const rnd = (n: number) => Math.floor(Math.random() * n);
const things = Array.from({ length: 400 }, id), changes: Change[] = [];
let t = 1_730_000_000_000_000;
for (let i = 0; i < N; i++) {
  const s = stamp((t += rnd(1_200_000_000)), i % 3 ? 'aaaa' : 'bbbb'), r = id(), at = Math.floor(t / 1000);
  const k = i % 10;
  const F: Record<string, unknown> = k < 4 ? { kind: 'effect', of: id(), on: things[rnd(400)], amt: -rnd(500000), unit: 'INR' }
    : k < 7 ? { kind: 'happening', at, end: at + rnd(9e6), what: shops[rnd(6)], src: 'mail', by: 'me' }
    : k < 9 ? { kind: 'happening', at, what: say.slice(rnd(6)).join(' '), src: 'said', by: 'me' }
    : { kind: 'thing', name: say.slice(rnd(9)).join(' '), day: at, goal: things[rnd(400)], state: 'open' };
  changes.push({ s, ops: Object.entries(F).map(([f, v]) => ({ k: 'set', r, f, v })) });
}
const ms = (f: () => void) => { const a = performance.now(); f(); return Math.round(performance.now() - a); };
const mb = (n: number) => (n / 1e6).toFixed(2) + ' MB';
const st = empty(); console.log('apply', N, 'changes:', ms(() => changes.forEach(c => apply(st, c))), 'ms');

const one = changes.slice(0, 2000).map(c => seal(JSON.stringify([c]), 'a').length);
console.log('one box per change:', mb((one.reduce((a, b) => a + b) / one.length) * N), 'in', N, 'boxes');
for (const size of [10, 100, 500]) {
  let bytes = 0, boxes = 0; for (let i = 0; i < N; i += size) { bytes += seal(JSON.stringify(changes.slice(i, i + size)), 'a').length; boxes++; }
  console.log(`${size} changes per box:`, mb(bytes), 'in', boxes, 'boxes');
}
// Snapshot: columns, not JSON objects with repeated keys. One stamp per record when all its fields agree.
const recs = [...st.rec], per = 5000; let boxes: Uint8Array[] = [];
const enc = (part: typeof recs) => JSON.stringify(part.map(([r, x]) => { const f = Object.entries(x.reg), s = f[0][1][0]; return [r, s, Object.fromEntries(f.map(([k, v]) => [k, v[0] === s ? v[1] : { s: v[0], v: v[1] }]))]; }));
console.log('snapshot seal:', ms(() => { boxes = []; for (let i = 0; i < N; i += per) boxes.push(seal(enc(recs.slice(i, i + per)), 'a')); }), 'ms');
const total = boxes.reduce((a, b) => a + b.length, 0); console.log('snapshot:', mb(total), 'in', boxes.length, 'parts, largest', mb(Math.max(...boxes.map(b => b.length))), '·', Math.round(total / N), 'bytes a record');
let back: State = empty();
console.log('new device, open + parse + join:', ms(() => { back = empty(); for (const b of boxes) { const s = empty(); for (const [r, st0, o] of JSON.parse(open(b, 'a'))) s.rec.set(r, { reg: Object.fromEntries(Object.entries(o as object).map(([k, v]) => [k, v && typeof v === 'object' ? [(v as any).s, (v as any).v] : [st0, v]])), keep: {} }); join(back, s); } }), 'ms', canon(back) === canon(st) ? 'same state' : 'DIFFERENT');
console.log('padding:', [100, 600, 5_000, 70_000, 900_000].map(n => `${n}->${padded(n)}`).join('  '));
console.log('resident memory', mb(process.memoryUsage().rss));
