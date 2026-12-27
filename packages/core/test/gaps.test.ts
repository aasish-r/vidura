// What a device never got, and which words of it are known to be replaced, takes about as much room as what was said of it, however much that is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '../src/schema.ts';
import { type Gap, type Snapshot, Store } from '../src/index.ts';

let clock = 1; const NOW = 1_797_000_000_000, made = (tag: string) => new Store(tag, () => NOW + clock++ * 1000), note = (id: string, text: string): Rec => ({ id, role: 'note', name: id, by: 'me', via: 'said', text }) as Rec;
const at = (n: number, d: string) => `${n.toString(36).padStart(11, '0')}${d}`, kept = (s: Store) => s.gaps.reduce((n, g) => n + (g.over?.length ?? 0), 0);
/** What one device writes down: `g` gaps for each of `d` others, each with `w` words that were replaced in it. */
function told(d: number, g: number, w: number): { a: Store; snap: Snapshot; said: number } {
  const a = made('aaaaaa'); for (let i = 0; i < 20; i++) a.commit('me', [note(`n${i}`, `words ${i}`)]); const gaps: Gap[] = [];
  for (let k = 0; k < d; k++) { const dev = `d${String(k).padStart(5, '0')}`; for (let i = 0; i < g; i++) gaps.push({ id: `x${i}`, d: dev, from: '', over: Array.from({ length: w }, (_, j) => `${at(1000 + i * w + j, dev)} n1 text`) }); }
  return { a, snap: { ...a.snapshot(), gaps }, said: d * g * w };
}
const ROOM = 10_000;

for (const [d, g, w] of [[1, 300, 30], [1, 700, 30], [1, 3000, 10], [40, 20, 20]] as const) test(`${g} gaps of ${d} devices with ${w} words each stay that much on whoever takes them in, and on the next`, () => {
  const { snap, said } = told(d, g, w), b = made('bbbbbb'), c = made('cccccc'); b.join(snap); assert.ok(kept(b) <= said + ROOM, `${kept(b)} for ${said}`); assert.equal(b.recs.size, 20);
  // A box that is lost, words written over, the same said again, and a third that takes it from this one: none of it makes them more.
  b.lack('lost', ['d00000']); assert.ok(kept(b) <= said + ROOM, `lost: ${kept(b)}`); for (let i = 0; i < 40; i++) b.commit('me', [note(`n${i % 20}`, `again ${i}`)]); b.join(snap); assert.ok(kept(b) <= said + ROOM, `again: ${kept(b)}`);
  c.join(b.snapshot()); assert.ok(kept(c) <= said + ROOM, `next: ${kept(c)}`); assert.equal((c.recs.get('n1') as { text?: string }).text, 'again 21');
});
test('one word after the other that is replaced in many gaps does not fill them all', () => {
  const a = made('aaaaaa'), b = made('bbbbbb'), first = Array.from({ length: 60 }, (_, i) => a.commit('me', [note(`n${i}`, 'first')])); b.join({ ...made('eeeeee').snapshot(), gaps: Array.from({ length: 2000 }, (_, i) => ({ id: `x${i}`, d: 'aaaaaa', from: '' })) });
  const c = made('cccccc'); for (const x of first) c.receive(x); for (let i = 0; i < 60; i++) b.receive(c.commit('me', [note(`n${i}`, 'second')])); assert.ok(kept(b) <= ROOM + 60, `${kept(b)}`);
  // Each of them is known to be replaced all the same: whoever still has it does not bring it back.
  b.join(a.snapshot()); for (let i = 0; i < 60; i++) assert.equal((b.recs.get(`n${i}`) as { text?: string }).text, 'second');
});
test('gaps of many devices on both sides do not multiply with each other', () => {
  const side = (from: string): Gap[] => Array.from({ length: 60 }, (_, k) => Array.from({ length: 90 }, (_, i) => ({ id: `${from}${i}`, d: `d${String(k).padStart(5, '0')}`, from: at(i * 2 + (from === 'x' ? 0 : 1), ''), to: at(100_000 + i, '') }))).flat();
  const b = made('bbbbbb'), empty = made('eeeeee').snapshot(); b.join({ ...empty, gaps: side('x') }); b.join({ ...empty, gaps: side('y') }); assert.ok(b.gaps.length <= 2 * 60 * 90 + ROOM, `${b.gaps.length}`);
});
