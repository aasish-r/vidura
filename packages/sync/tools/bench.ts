// How large and how slow: a new device that takes in a whole life, and the formats that were weighed. `node packages/sync/tools/bench.ts 50000`
// The life is made up: one record in fifteen is a thing, the rest are happenings, a third of them with words, most with effects.
import { type Happening, type Thing, mergeOf, openChange, packChange } from '@vidura/core';
import { b64, rand } from '@vidura/crypto';
import { decode, encode } from '../src/cbor.ts';
import { World } from '../test/world.ts';

const N = Number(process.argv[2] ?? 50_000), ms = (from: number) => `${Math.round(performance.now() - from)} ms`, kb = (n: number) => `${Math.round(n / 1000)} kB`;
const WORDS = 'paid lunch with the usual place walk before rain call back about lease train ticket moved dentist tea notes from meeting guitar an hour slept late medicine taken bill shared rent quiet evening book again'.split(' ');
let seed = 1; const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
const id = () => b64(rand(16)), words = (n: number) => Array.from({ length: n }, () => WORDS[rnd(WORDS.length)]).join(' ');
const things: string[] = [];
const thing = (): Thing => { const t = id(); things.push(t); return { id: t, role: 'task', name: words(4), by: 'me', via: 'said', state: rnd(3) ? 'done' : 'open', minutes: 15 * (1 + rnd(8)) }; };
const happening = (i: number): Happening => {
  const day = new Date(Date.UTC(2021, 0, 1) + Math.floor(i / 25) * 86_400_000).toISOString().slice(0, 10), amount = 100 * (1 + rnd(3000));
  return { id: id(), act: 'do', by: 'me', via: 'said', state: 'done', thing: things[rnd(things.length)], when: { day, start: `${day}T${String(8 + rnd(12)).padStart(2, '0')}:${rnd(2) ? '30' : '00'}` as `${string}T${string}`, minutes: 30 },
    effects: rnd(3) ? [{ thing: 'card', kind: 'moves', n: -amount, unit: 'INR' }, { thing: 'food', kind: 'moves', n: amount, unit: 'INR' }] : [], ...(rnd(3) ? {} : { text: words(8) }) };
};

const w = new World(400_000), a = w.devices[0]; let t = performance.now(), sent = 0;
for (let i = 0; i < N;) { const some = Array.from({ length: Math.min(1 + rnd(4), N - i) }, () => (i++ % 15 ? happening(i) : thing())); w.time += 1000; sent += packChange(a.sent(a.core.commit('me', some))).length; }
console.log(`${a.core.recs.size} records in ${a.core.log.size} changes, ${kb(sent)} of parcels, written in ${ms(t)}`);
t = performance.now(); await a.sync.push(); console.log(`sent in ${w.space.log.length} boxes, ${kb(w.space.bytes)}, ${ms(t)}`);
t = performance.now(); await a.sync.pull(); const late = w.join(1); w.devices.push(late); console.log(`read back, ${ms(t)}`);
t = performance.now(); await late.sync.pull(); console.log(`another device reads the whole log: ${ms(t)}`);
t = performance.now(); const face = a.merge.face(); console.log(`the checksum of everything: ${ms(t)}`);
t = performance.now(); await a.sync.fold(); console.log(`folded into ${w.space.live!.parts} parts, ${kb(w.space.bytes)}, ${ms(t)}`);
const n = w.fresh(); let first = ''; n.heardEarly = () => { first = ms(t); };
t = performance.now(); await n.sync.pull(); console.log(`a new device: part 0 after ${first}, everything after ${ms(t)}${n.merge.face() === face ? '' : ', AND IT DIFFERS'}`);

// ---- the formats ----
const squeeze = async (b: Uint8Array) => (await new Response(new Blob([new Uint8Array(b)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()).byteLength;
const all = [...a.core.log.values()].slice(-3000), text = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));
console.log('\nbytes per change             JSON   JSON squeezed   CBOR   CBOR squeezed');
for (const [what, per] of [['2 s of work, 1 change', 1], ['a busy box, 20 changes', 20], ['offline for days, 1000', 1000]] as const) {
  const sizes = [0, 0, 0, 0]; let many = 0;
  for (let i = 0; i + per <= all.length && many < 100; i += per, many++) { const some = all.slice(i, i + per), j = text(some), c = encode(some); for (const [k, x] of [j.length, await squeeze(j), c.length, await squeeze(c)].entries()) sizes[k] += x / per; }
  console.log(what.padEnd(26), ...sizes.map((x) => String(Math.round(x / many)).padStart(9)));
}
const speed = (f: () => void) => { f(); const from = performance.now(); for (let i = 0; i < 5; i++) f(); return `${((performance.now() - from) / 5).toFixed(1)} ms`; };
const j = all.map(packChange), c = all.map((x) => encode(x));
console.log(`reading ${all.length} changes: JSON ${speed(() => { for (const b of j) openChange(b); })}, CBOR ${speed(() => { for (const b of c) decode(b); })}`);
console.log(`writing them: JSON ${speed(() => { for (const x of all) packChange(x); })}, CBOR ${speed(() => { for (const x of all) encode(x); })}`);
const [p] = mergeOf(a.core).parts(); console.log(`one part: ${kb(p.length)}, squeezed ${kb(await squeeze(p))}; as CBOR ${kb(encode(JSON.parse(new TextDecoder().decode(p))).length)}, squeezed ${kb(await squeeze(encode(JSON.parse(new TextDecoder().decode(p)))))}`);
