// The old half of the history may come later. Whoever asks must get what somebody gets who read everything at once.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { canon, type Change, type Rec, type Stamp, Store } from '../src/index.ts';

const DAY = 86_400_000, task = (id: string, name: string, from?: string): Rec => ({ id, role: 'task', name, by: 'me', via: 'said', state: 'open', ...(from ? { from: [{ id: from }] } : {}) }) as unknown as Rec;
const all = (s: Store) => canon({ log: [...s.log], recs: [...s.recs], size: s.log.size });
/** A change or an undo every five days. All but the last six are older than a month and written short. */
function life(names: number[]) {
  let now = 100 * DAY; const s = new Store('aaaa', () => now), at: Stamp[] = [];
  names.forEach((n, i) => { now += 5 * DAY; const said = `said${n % 5}`; const c = n % 7 === 6 && at.length ? s.undo(at.at(-1)!, 'me').change : s.commit('me', [task(`t${n % 9}`, `n${i}`)], { from: said }); if (c.ops.length && !c.undoes) at.push(c.at); });
  s.trim(now - 30 * DAY); return { s, now, at };
}
function both(names: number[], cut: number) {
  const { s, now, at } = life(names), log = [...s.log.values()].sort((a, b) => (a.at < b.at ? -1 : 1)), upto = log[Math.min(cut, log.length - 1)]?.at ?? '', open = (later: boolean) => {
    const x = new Store('bbbb', () => now), is = (c: Change) => !!c.old && c.at <= upto; let asked = 0;
    x.restore(structuredClone(s.snapshot()), later ? log.filter((c) => !is(c)) : log, later ? { upto, step: () => true, rest: () => { asked++; return log.filter(is); } } : undefined); return { x, asked: () => asked };
  };
  return { at, one: open(false).x, two: open(true), log };
}
test('whatever is asked first, the answer is that of a store that had read everything', async () => {
  let olds = 0; await fc.assert(fc.property(fc.array(fc.nat(60), { minLength: 12, maxLength: 60 }), fc.nat(60), fc.array(fc.tuple(fc.nat(9), fc.nat(60)), { minLength: 1, maxLength: 6 }), (names, cut, asks) => {
    const { at, one, two, log } = both(names, cut), { x } = two;
    for (const [what, n] of asks) {
      const stamp = log[n % log.length].at, said = `said${n % 5}`, ask = (s: Store): unknown => { switch (what) {
        case 0: return s.causedBy(said); case 1: return s.undone(stamp); case 2: return s.history.get(stamp) ?? null; case 3: return s.writes(`t${n % 9}`); case 4: return s.log.has(stamp);
        case 5: return s.commit('me', [task(`t${n % 9}`, `later ${n}`)], { from: said }).at.slice(0, 11); case 6: return s.trim(1000 * DAY).map((c) => c.at);
        case 9: return [...s.history]; case 7: { s.forget([`t${n % 9}`], 'me'); return null; } default: try { return s.undo(at[n % at.length] ?? stamp, 'me').change.ops; } catch (e) { return (e as Error).message; }
      } };
      assert.equal(canon(ask(x)), canon(ask(one)), `${what} ${n}`); assert.equal(canon([...x.history.fresh()]), canon([...one.history.values()].filter((c) => !c.old)));
    }
    assert.equal(all(x), all(one)); if (log.some((c) => c.old)) olds++;
  }), { numRuns: 400 }); assert.ok(olds >= 400, 'there was something old in every one');
});
test('it is fetched once, by whoever needs it, and by nobody else', () => {
  const { one, two: { x, asked } } = both(Array.from({ length: 60 }, (_, i) => i % 5), 20); const c = x.commit('me', [task('new', 'new')], { from: 'nobody' });
  assert.equal(x.log.get(c.at)!.at, c.at); assert.ok([...x.history.fresh()].length > 3); x.trim(300 * DAY); assert.equal(asked(), 0);
  assert.ok(x.log.size > one.log.size); assert.ok(x.log.size && [...x.log].length && asked() === 1);
});
test('a device gets another number while the old half is still on the disk: as if it had been here, and a disk that fails then leaves everything as it was', () => {
  const names = Array.from({ length: 40 }, (_, i) => i % 5); for (const retold of [true, false]) { const { one, two: { x }, log } = both(names, 30), go = (s: Store) => s.renumber('cccc', retold ? s.retold() : structuredClone(log.filter((c) => !c.old))); assert.equal(canon(go(x)), canon(go(one))); assert.equal(all(x), all(one)); }
  const { one, log } = both(names, 30), old = log.filter((c) => c.old), upto = old.at(-1)!.at, x = new Store('bbbb', () => 1e12); let busy = true; x.restore(structuredClone(one.snapshot()), log.filter((c) => !c.old), { upto, step: () => true, rest: () => { if (busy) throw new Error('busy'); return old; } });
  assert.throws(() => x.renumber('cccc', structuredClone(log.filter((c) => !c.old))), /busy/); busy = false; assert.equal(x.device, 'bbbb'); assert.equal(all(x), all(one));
});
