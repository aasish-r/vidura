// One record that cannot be worked out never takes a page with it. It is left out, that is said, and it can be found and forgotten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Id, type Rec, Store } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { load, save } from '../src/saved.ts';
import { ALL } from './every-view.ts';
import { nodeSql } from './node-sql.ts';

const at = () => NOW * 60_000, base = { clock: at, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera' };
const every = async (e: ReturnType<typeof createEngine>, why: string) => { for (const [view, inputs] of ALL) for (const input of inputs) try { await e.once(view as 'day', input as never); } catch (x) { assert.fail(`${why}: ${view} ${JSON.stringify(input)}: ${(x as Error).stack?.split('\n').slice(0, 3).join(' ')}`); } };
/** As another device would hand it over: past every rule of this one. */
const arrives = (s: Store, r: Record<string, unknown>) => { const other = new Store('zzzz', at); s.receive({ at: other.commit('meera', [{ id: 'x', role: 'note', name: 'x', by: 'meera', via: 'said' }]).at.replace(/^.{11}/, (t) => (parseInt(t, 36) + ++count).toString(36).padStart(11, '0')), by: 'meera', ops: Object.entries(r).filter(([f]) => f !== 'id').map(([f, v]) => ({ id: r.id as Id, f, v })) }); }; let count = 0;
const T = { by: 'meera', via: 'read' }, H = { ...T, state: 'done', when: { day: '2026-12-17' }, effects: [] };
const BROKEN: Record<string, Record<string, unknown>> = {
  'a day that is none': { ...H, act: 'do', text: 'Zebra', when: { day: '2026-31-12' } }, 'no day': { ...H, act: 'do', text: 'Zebra', when: undefined }, 'an hour that is none': { ...H, act: 'do', text: 'Zebra', when: { day: '2026-12-17', start: 'noon' } }, 'a zone that is none': { ...H, act: 'do', text: 'Zebra', when: { day: '2026-12-17', start: '2026-12-17T10:00', minutes: 30, zone: 'Mars/Base' } },
  'effects that are no list': { ...H, act: 'do', text: 'Zebra', effects: 'none' }, 'an amount in words': { ...H, act: 'do', text: 'Zebra', effects: [{ thing: 'account', kind: 'moves', n: 'five', unit: 'INR' }] }, 'a unit that is none': { ...H, act: 'do', text: 'Zebra', effects: [{ thing: 'food', kind: 'moves', n: 5, unit: '!' }, { thing: 'account', kind: 'moves', n: -5, unit: '!' }] }, 'a sentence with no words': { ...H, act: 'said', via: 'said', text: 7 },
  'a line without a unit': { ...T, role: 'line', name: 'Zebra', page: 'body', line: { shape: 'mean' } }, 'a goal without a day': { ...T, role: 'line', name: 'Zebra', page: 'goals', line: { unit: 'INR', shape: 'level', kind: 'fund' }, target: { value: 5 } }, 'a routine without a rule that works': { ...T, role: 'rhythm', name: 'Zebra', rule: { freq: 'moon', from: '2026-12-01' } }, 'a routine every nought days': { ...T, role: 'rhythm', name: 'Zebra', rule: { freq: 'day', every: 0, from: '2026-12-01' } },
  'a task with a bad date': { ...T, role: 'task', name: 'Zebra', state: 'open', due: { day: 'soon' } }, 'a question without ways': { ...T, role: 'question', name: 'Zebra', state: 'open', question: { kind: 'spare' } }, 'a card that asks nothing': { ...T, role: 'card', name: 'Zebra', ask: 'x' }, 'a known line without a name': { ...T, role: 'known', name: null, about: 'meera' }, 'a note that is a number': { ...T, role: 'note', name: 4, text: 4 }, 'a file without a size': { ...T, role: 'file', name: 'Zebra', file: {} }, 'a person whose name is a list': { ...T, role: 'person', name: ['Zebra'] },
  'a kind nobody knows': { ...T, role: 'hologram', name: 'Zebra' }, 'an act nobody knows': { ...H, act: 'dreamt', text: 'Zebra' },
};
for (const [why, r] of Object.entries(BROKEN)) test(`a broken record takes no page with it: ${why}`, async () => {
  const records = meera(), sql = nodeSql(), life = load(sql, at, () => 'aaaa'); life.store.join(records.snapshot()); arrives(life.store, { id: 'odd', ...r }); save(sql, life);
  // Without a database every record is read for a search, and not only what its index names.
  const bare = () => { const s = meera(); arrives(s, { id: 'odd', ...r }); return createEngine({ rules: true, ...base, records: s }); };
  for (const e of [createEngine({ rules: true, ...base, sql }), ...(why.startsWith('a person') || why === 'no day' ? [bare()] : [])]) {
    await every(e, why); if (why.includes('nobody knows')) { e.stop(); continue; }
    const bell = await e.once('bell', {}), row = bell.questions.find((q) => q.id === 'aside:odd'); assert.ok(row?.asks, 'the bell says that one cannot be shown'); let n = 0; const stop = e.status((s) => { n = s.bell; }); await e.idle(); await new Promise((y) => { setTimeout(y, 5); }); const had = n; assert.ok(had >= 1);
    if (r.text === 'Zebra' || r.name === 'Zebra') { assert.match(row.title, /Zebra/); const f = await e.once('find', { words: 'zebra' }); assert.deepEqual(f.groups.flatMap((g) => g.rows.map((x) => x.name)), ['Zebra']); }
    assert.equal((await e.run({ do: 'paper', paper: 'odd', key: 'aside', option: 'forget' })).ok, true); assert.ok(!(await e.once('bell', {})).questions.some((q) => q.id === 'aside:odd')); await new Promise((y) => { setTimeout(y, 5); }); assert.equal(n, had - 1); stop(); e.stop();
  }
});
