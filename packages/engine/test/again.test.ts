// Said, forgotten, said again: it is there. A forgotten id never comes back, so what is said again takes the next one, and every page finds it there.
// And "ok" is never said when nothing was kept.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { type Rec, Store } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { glimpse, load, save } from '../src/saved.ts';
import { ALL } from './every-view.ts';
import { nodeSql } from './node-sql.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
const NOW = Date.parse('2026-12-17T11:12:00Z');
function engine(records?: Store): { e: Host; say: (text: string, ...acts: Act[]) => ReturnType<Host['say']> } {
  let acts: Act[] = []; const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(records ? { records } : {}), relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  if (!records) e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', state: 'open' }])); return { e, say: (text, ...a) => { acts = a; return e.say(text); } };
}
type Life = ReturnType<typeof engine>;
const thing = (e: Host, fits: (t: { role: string; name: string; line?: { unit: string } }) => boolean) => e.store.things().find(fits)?.id;
/** Every record with a name of its own that a person can make by saying or tapping something: how it is made, which one it is, and what must be there afterwards. */
const NAMED: Record<string, { make: (x: Life) => Promise<unknown>; find: (e: Host) => string | undefined; there: (e: Host) => Promise<unknown> }> = {
  'how I am addressed': { make: (x) => x.say('Call me madam'), find: (e) => e.store.find('address')?.id, there: async (e) => assert.equal(e.ctx().address, 'madam') },
  'the calendar is read': { make: (x) => x.e.run({ do: 'connect', source: 'calendar', on: true } as never), find: (e) => e.store.find('reads:calendar')?.id, there: async (e) => assert.equal(e.store.find('reads:calendar')?.state, 'open') },
  'sleep': { make: (x) => x.say('Slept 7 hours', A('log', { what: 'slept', amount: '7 hours' })), find: (e) => thing(e, (t) => t.role === 'line' && t.name === 'Sleep'), there: async (e) => assert.match((await e.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).find((c) => c.name === 'Sleep')?.value ?? '', /7h/) },
  'weight': { make: (x) => x.say('Weight 64 kg', A('log', { what: 'weight', amount: '64 kg' })), find: (e) => thing(e, (t) => t.role === 'line' && t.name === 'Weight'), there: async (e) => assert.match((await e.once('track', { page: 'body' })).groups.flatMap((g) => g.cards).find((c) => c.name === 'Weight')?.value ?? '', /64/) },
  'work': { make: (x) => x.say('Finish the plan for work', A('task', { what: 'finish the office plan', day: 'tomorrow' })), find: (e) => thing(e, (t) => t.role === 'task'), there: async (e) => assert.equal(e.store.things('task').length, 1) },
  'a kind of spending': { make: (x) => x.say('Lunch 400', A('spend', { what: 'lunch', amount: '400' })), find: (e) => thing(e, (t) => t.role === 'line' && t.name === 'Food'), there: async (e) => assert.ok(e.store.things('line').some((t) => t.name === 'Food' && e.store.touching(t.id).length === 1)) },
  'the account': { make: (x) => x.say('Lunch 400', A('spend', { what: 'lunch', amount: '400' })), find: (e) => e.store.find('account')?.id, there: async (e) => assert.ok(e.store.touching(e.store.find('account')!.id).length) },
  'a tick on a routine': { make: async (x) => { if (!x.e.store.find('walk')) x.e.change(() => x.e.store.commit(x.e.ctx().w.me, [{ id: 'walk', role: 'rhythm', name: 'Walk', by: 'me', via: 'said', give: 'skip', rule: { freq: 'day', from: '2026-12-17' } }])); return x.e.run({ do: 'tick', id: x.e.store.between('2026-12-17', '2026-12-17').find((h) => h.thing === 'walk')!.id, done: true }); }, find: (e) => [...e.store.haps()].find((h) => h.thing === 'walk' && h.state === 'done')?.id, there: async (e) => assert.deepEqual(e.store.between('2026-12-17', '2026-12-17').filter((h) => h.thing === 'walk').map((h) => h.state), ['done']) },
};

for (const [name, { make, find, there }] of Object.entries(NAMED)) {
  test(`said, forgotten, said again: it is there, also after a restart and on a second device: ${name}`, async () => {
    const x = engine(), other = new Store('other', () => NOW); await make(x); let id = find(x.e); assert.ok(id, name);
    for (let i = 0; i < 3; i++) {
      other.join(x.e.store.snapshot()); assert.ok((await x.e.run({ do: 'forget', id: id! })).ok, name); assert.equal(find(x.e), undefined, `${name} is gone`);
      const said = await make(x) as { state?: string; ok?: boolean }; assert.ok(said.state === 'done' || said.ok, `${name}: ${JSON.stringify(said)}`); const now = find(x.e); assert.ok(now && now !== id, `${name}, the ${i + 2}. time: ${now}`); id = now; await there(x.e);
      const again = new Store('again', () => NOW); again.restore(structuredClone(x.e.store.snapshot())); await there(engine(again).e); other.join(x.e.store.snapshot()); await there(engine(other).e);
    }
  });
}
test('a night that was said without its hours breaks no page', async () => {
  const x = engine(); await x.say('Slept 7 hours', A('log', { what: 'slept', amount: '7 hours' })); for (const [view, inputs] of ALL) for (const input of inputs) await x.e.once(view as 'day', input as never);
  // The card stands there from the moment it was asked for, also with nothing on it. So the hours are looked at, and not only its name.
  const card = (await x.e.once('track', { page: 'body' })).groups[0].cards.find((k) => k.id === 'sleep')!; assert.equal(card.name, 'Sleep'); assert.equal(card.value, '7h');
});
test('for any record: what is said again is kept, its old words are gone, and every device ends the same in any order', async () => {
  await fc.assert(fc.property(fc.constantFrom('address', 'reads:calendar', 'plan:x', 'sleep', 'known-7'), fc.integer({ min: 1, max: 4 }), fc.integer({ min: 0, max: 1e6 }), (id, times, seed) => {
    let t = NOW; const a = new Store('a', () => ++t), b = new Store('b', () => t), note = (n: number): Rec => ({ id, role: 'note', name: `word${n}`, by: 'me', via: 'said', made: '2026-12-17T10:00' }), all = [a.commit('me', [note(0)])];
    for (let n = 1; n <= times; n++) { all.push(a.forget(a.get(id)!.id, 'me')); assert.equal(a.get(id), undefined); const c = a.commit('me', [note(n)]); assert.ok(c.ops.length); all.push(c); assert.equal(a.find(id)!.name, `word${n}`); }
    let k = seed; const next = () => { k = (k * 48271 + 11) % 2147483647; return k; }; for (const c of all.map((c) => ({ c, k: next() })).sort((x, y) => x.k - y.k)) b.receive(structuredClone(c.c));
    assert.equal(b.find(id)!.name, `word${times}`); assert.deepEqual([...b.recs].sort(), [...a.recs].sort()); for (let n = 0; n < times; n++) assert.ok(!JSON.stringify([a.snapshot(), [...a.log.values()], b.snapshot(), [...b.log.values()]]).includes(`"word${n}"`), `word${n}`);
  }));
});
test('what a source brings again stays forgotten, and that nothing was kept is seen', () => {
  let t = NOW; const s = new Store('a', () => ++t), mail: Rec = { id: 'mail:1', role: 'known', name: 'Flat 4', about: 'me', by: 'me', via: 'read', from: [{ id: 'm', as: 'bank mail' }] }; s.commit('me', [mail]); s.forget('mail:1', 'me'); const c = s.commit('me', [mail]); assert.equal(c.ops.length, 0); assert.equal(s.get('mail:1'), undefined);
});
test('a new record that names a forgotten one means the one that is there now, and an old one keeps what it named', () => {
  let t = NOW; const s = new Store('a', () => ++t), line = { id: 'sleep', role: 'line' as const, name: 'Sleep', by: 'me', via: 'said' as const, line: { unit: 'min', shape: 'mean' as const, kind: 'body' as const } }, night = (id: string): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', when: { day: '2026-12-17' }, effects: [{ thing: 'sleep', kind: 'reads', n: 400, unit: 'min' }] });
  s.commit('me', [line, night('n1')]); s.forget('sleep', 'me'); s.commit('me', [line, night('n2')]); s.commit('me', [night('n3')]); s.commit('me', [{ ...s.get('n1')!, text: 'x' } as Rec]);
  assert.deepEqual(s.touching('sleep').map((h) => h.id).sort(), ['n2', 'n3']);
});
test('the first look, before everything is read, knows it too', () => {
  let t = NOW; const sql = nodeSql(), life = load(sql, () => ++t, () => 'aaaa'), s = life.store, address = (text: string): Rec => ({ id: 'address', role: 'known', name: 'How I am addressed', text, about: 'me', by: 'me', via: 'said' });
  s.commit('me', [address('sir')]); s.forget('address', 'me'); s.commit('me', [address('madam')]); save(sql, life); assert.equal(glimpse(sql, '2026-12-17', () => NOW).find('address')?.text, 'madam');
});
test('two devices: one forgets and says again, the other changes the old one while it is away. The new one stands on both, and the old one stays away', () => {
  const address = (text: string, more = {}): Rec => ({ id: 'address', role: 'known', name: 'How I am addressed', text, about: 'me', by: 'me', via: 'said', ...more });
  // Whichever clock is ahead, and whichever way the changes travel first.
  for (const ahead of [-5_000, 5_000]) for (const first of ['a', 'b']) {
    let t = NOW; const a = new Store('aaaa', () => ++t), b = new Store('bbbb', () => t + ahead), made = a.commit('me', [address('sir')]); b.receive(structuredClone(made));
    const gone = a.forget('address', 'me'), anew = a.commit('me', [address('madam')]), away = b.commit('me', [address('sir Arjun', { always: true })]), undo = b.undo(away.at, 'me').change, again = b.commit('me', [address('old sir')]);
    const to = (s: Store, cs: typeof made[]) => { for (const c of cs) s.receive(structuredClone(c)); }; if (first === 'a') { to(b, [gone, anew]); to(a, [away, undo, again]); } else { to(a, [away, undo, again]); to(b, [anew, gone]); }
    for (const s of [a, b]) { assert.equal(s.find('address')?.text, 'madam'); assert.equal(s.things('known').length, 1); assert.doesNotMatch(JSON.stringify([s.snapshot(), [...s.log.values()]]), /"(old sir|sir|sir Arjun)"/); }
    assert.deepEqual([...a.recs], [...b.recs]);
    // And what the other one says from now on goes to the new one.
    const c = b.commit('me', [{ ...b.find('address')!, text: 'Meera' }]); a.receive(structuredClone(c)); assert.equal(a.find('address')?.text, 'Meera');
  }
});
