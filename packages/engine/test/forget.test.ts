// "Forget" never breaks a page. Every record of the example life goes in turn, and then random pairs, and every view that could notice is opened after it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { canon } from '@vidura/core';
import type { In, ViewName } from '../src/api.ts';
import { comes, everyView } from '../src/answers/index.ts';
import { goesWith } from '../src/commands.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import { ALL } from './every-view.ts';
import { hears, out, type Said } from './read-as.ts';

await comes('time');   // a file of its own
const answers = everyView();

const BROKEN = /undefined|NaN|Infinity|\[object|"name":""|"title":"","text"/;
type Page = [string, () => unknown];
const READ: [RegExp, Said][] = [[/headphones/, { do: 'choice', kind: 'buy', what: 'Headphones', sum: '20000', day: '2026-12-17' }], [/Lunch/, { do: 'spend', what: 'Lunch', sum: '400' }], [/camera/, { do: 'goal', what: 'A camera', sum: '60000', until: '2027-06-30' }], [/week/, { do: 'plan_week', day: '2026-12-17' }]];
/** The example life after a day of use: things were said, a week was planned, a choice stands open. Those pages name records too. */
async function lived(): Promise<{ e: Host; pages: Page[] }> {
  const e = demoEngine({ relay: async (job, input) => { const hit = job === 'act' ? READ.find(([r]) => r.test((input as { said: string }).said)) : undefined; return hit ? ({ ok: true, out: out([hit[1]], input) } as never) : { ok: false, why: 'late' }; } });
  const said = []; for (const x of ['Plan my week', 'Should I buy headphones for 20,000?', 'Lunch 400', 'I want a camera by June, 60,000']) { const t = await e.say(x); assert.ok(t.change || t.state === 'choosing', x); said.push(t); }
  const ins: [ViewName, In<ViewName>[]][] = [...ALL.filter(([v]) => v !== 'planned'), ...said.flatMap((t): [ViewName, In<ViewName>[]][] => [['turn', [{ id: t.id }]], ['said', [{ id: t.id }]], ['used', [{ answer: t.id }]], ...(t.change ? [['changed', [{ change: t.change }]]] as [ViewName, In<ViewName>[]][] : [])]), ['planned', [{ change: said[0].change! }]]];     // the plan is worked out again by each `planned`, so it is opened once
  const pages: Page[] = ins.flatMap(([v, xs]) => xs.map((x): Page => [`${v} ${JSON.stringify(x)}`, () => (answers[v] as (c: unknown, i: unknown) => unknown)(e.ctx(), x)]));
  return { e, pages };
}
/** What is wrong while these are not there. They are looked past and not marked as gone: a person, a goal or a line that is marked stays as long as something leans on it, and then no page was ever opened without it. */
function without(e: Host, ids: string[], pages: Page[]): string[] {
  const c = e.ctx(), all = [...new Set(ids.flatMap((id) => [id, ...goesWith(c, id)]))], bad: string[] = [];
  e.store.without(all, () => {
    for (const id of all) assert.equal(e.store.get(id), undefined, `${id} is still there, so this test would prove nothing`);
    for (const [name, open] of pages) try { const out = canon(open()), odd = BROKEN.exec(out); if (odd) bad.push(`${ids.join(' and ')}, ${name}: ${out.slice(Math.max(0, odd.index - 60), odd.index + 40)}`); } catch (x) { bad.push(`${ids.join(' and ')}, ${name}: ${(x as Error).message}`); }
  });
  return bad;
}

test('forget every record of the example life in turn, and every page still opens', async () => {
  const { e, pages } = await lived(), s = e.store, asked = new Map<string, Set<Page>>(), get = s.get, between = s.between.bind(s); let own = false; assert.deepEqual(without(e, [], pages), []);
  // A page can miss a record only if it asks for it by its name. Which pages ask for which record is written down once, so that 500 records do not mean 50,000 pages.
  // What the store asks itself while it lists the days is not asked by a page.
  s.between = (a, b) => { own = true; try { return between(a, b); } finally { own = false; } };
  for (const p of pages) { s.get = (id) => { if (!own) asked.set(id, (asked.get(id) ?? new Set()).add(p)); return get(id); }; p[1](); } s.get = get; s.between = between;
  const recs = [...s.recs.values()].filter((r) => !r.gone && r.id !== 'meera'), bad = recs.flatMap((r) => { const on = new Set([r.id, ...goesWith(e.ctx(), r.id)].flatMap((id) => [...asked.get(id) ?? []])); return on.size ? without(e, [r.id], [...on]) : []; });
  assert.ok(recs.length > 450); assert.deepEqual(bad, []);
});
test('forget two at random, and every page still opens', async () => {
  const { e, pages } = await lived(), ids = [...e.store.things()].map((t) => t.id).filter((id) => id !== 'meera');
  await fc.assert(fc.property(fc.uniqueArray(fc.constantFrom(...ids), { minLength: 2, maxLength: 2 }), (two) => { assert.deepEqual(without(e, two, pages), []); }), { numRuns: 12, examples: [[['hotstar', 'appraisal']], [['worktime', 'food']], [['fund', 'goa']], [['account', 'spending']]] });
});
test('the forgetting itself: a thing goes with its days, its money stays, and "Plan my week" still answers', async () => {
  for (const id of ['hotstar', 'appraisal', 'hours', 'food']) { const e = demoEngine({ relay: hears({ do: 'plan_week', day: '2026-12-17' }) }); assert.equal((await e.run({ do: 'forget', id })).ok, true); const t = await e.say('Plan my week'); assert.equal(t.state, 'done', id); assert.match(t.line!, /placed|place/i, `${id}: ${t.line}`); for (const [v, xs] of ALL) for (const x of xs) await e.once(v, x as never); }
});
test('no page asks for a record as if it had to be there', () => {
  // `thing` throws. Whoever has an id out of another record asks `find`, and says what stands there when it is gone.
  for (const dir of ['../src', '../src/answers', '../../core/src']) for (const f of readdirSync(path.join(import.meta.dirname, dir)).filter((x) => x.endsWith('.ts') && !/^(store|meera|meera-autumn)\.ts$/.test(x))) assert.ok(!/\bs\.thing\(/.test(readFileSync(path.join(import.meta.dirname, dir, f), 'utf8')), `${dir}/${f}`);
});
