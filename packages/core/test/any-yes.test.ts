import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { at, IST, meera, NOW, rs, TODAY, world } from '../src/meera.ts';
import { choose, giveOf, weigh } from '../src/futures.ts';
import { addDays, clock, instant, span } from '../src/time.ts';
import { wrong } from '../src/schema.ts';
import { search } from '../src/plan.ts';
import { match } from '../src/search.ts';
import { ASK, DOCS } from './search-data.ts';
import { DatabaseSync } from 'node:sqlite';
import { fold, rank, SQL } from '../src/search.ts';

const ask = fc.record({ d: fc.integer({ min: 0, max: 8 }), h: fc.integer({ min: 0, max: 95 }), m: fc.integer({ min: 3, max: 60 }), travel: fc.constantFrom(0, 15, 30), spend: fc.constantFrom(0, 600, 5000, 20_000) });
test('any yes at all: sound, balanced, honest about sleep, and undone exactly', async () => {
  let n = 0; await fc.assert(fc.property(ask, ({ d, h, m, travel, spend }) => {
    const day = addDays(TODAY, d), start = at(day, clock(h * 15), m * 5), s0 = instant(start.start!, IST); if (s0 - travel <= NOW) return; n++;
    const s = meera(), w = world(s), f = weigh(w, { label: 'Yes', add: [{ name: 'New', when: start, travel, ...(spend ? { spend: rs(spend), into: 'outings' } : {}) }] });
    for (const x of f.does) assert.deepEqual(wrong(x, s.get), []);                                           // every record it would write is whole and balances
    const from = s0 - travel, to = s0 + m * 5 + travel, nights = s.between(addDays(day, -1), addDays(day, 1)).filter((x) => x.thing === 'nights' && x.state === 'planned').map((x) => span(x.when, IST)!);
    const over = nights.some(([a, b]) => a < to && b > from); assert.equal(f.costs.some((c) => c.k === 'sleep'), over, 'sleep is a cost exactly when the thing asked for lies in it');
    const before = s.face(), c = choose(s, 'meera', f), all = s.between(TODAY, addDays(TODAY, 14)).filter((x) => x.act === 'do' && x.state === 'planned' && x.when.start && giveOf(s, x) !== 'hold').map((x) => ({ x, t: span(x.when, IST)! })).filter((x) => x.t[1] > x.t[0]);
    const clash = new Set(f.costs.filter((q) => q.k === 'clash').map((q) => 'id' in q && q.id));
    for (const [i, p] of all.entries()) for (const q of all.slice(i + 1)) if (p.t[0] < q.t[1] && q.t[0] < p.t[1]) assert.ok(clash.has(p.x.id) || clash.has(q.x.id) || (over && [p.x.thing, q.x.thing].includes('nights')), `${p.x.id} over ${q.x.id}, and nobody was told`);
    const out = f.costs.reduce((k, q) => k + (q.k === 'fund' ? q.n : 0), 0); assert.ok(out <= rs(spend)); assert.equal(f.lines.reduce((k, l) => k + l.before.ends - l.after.ends, 0), out, 'the line bends by exactly what was taken');
    assert.deepEqual(s.undo(c.at, 'meera').kept, []); assert.equal(s.face(), before);
  }), { numRuns: 200, seed: 17 }); console.log(`   ${n} requests weighed`);
});
test('the same question gives the same two futures, byte for byte', () => { const f = () => JSON.stringify(weigh(world(), { label: 'Go', add: [{ name: 'Film', when: at(TODAY, '19:30', 170), travel: 30 }] })); assert.equal(f(), f()); assert.ok(search({ items: [], busy: [], now: 0, zone: 0 }).proven); });
test('search: at least 44 of the 50 invented questions, by word alone', () => {
  const db = new DatabaseSync(':memory:'); db.exec(SQL.make); const i = db.prepare('INSERT INTO words VALUES (?,?,?,?,?)'); for (const [id, d, t] of DOCS) i.run(t, fold(t), id, d, 'said'); const q = db.prepare(SQL.find);
  const hit = ASK.filter(([a, want]) => { const m = match(a).fts; return m && rank(a, q.all(m, '', '9') as never as { id: string; text: string; fold: string; day: string; score: number }[]).slice(0, 4).some((r) => want.includes(r.id)); }).length; assert.ok(hit >= 44, `${hit}`);
});
