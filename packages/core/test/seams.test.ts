import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { at, H, meera, pay, rs, T, TODAY, world } from '../src/meera.ts';
import { agreed, stay, weigh } from '../src/futures.ts';
import { balance } from '../src/lines.ts';
import { currencyOf, facts, pick } from '../src/facts.ts';
import { join, rescale, trust, witness } from '../src/proof.ts';
import { history } from '../src/lines.ts';
import { search } from '../src/plan.ts';
import { Store } from '../src/store.ts';
import { wrong, type Effect, type Happening, type Proposal, type Rec, type Thing } from '../src/schema.ts';

test('what is wrong is said: every invariant can fail', () => {
  const s = meera(), bad = (r: Rec) => wrong(r, s.get).join('; '), h = H({ day: TODAY }, {}), E = (thing: string, kind: Effect['kind'], n: number, unit: string): Effect => ({ thing, kind, n, unit });
  assert.match(bad({ ...h, effects: [E('account', 'moves', -100, 'INR'), E('food', 'moves', 99, 'INR')] }), /does not balance: -1/);
  assert.match(bad({ ...h, effects: pay('account', 'food', 10, { thing: 'goa', kind: 'serves', n: rs(11), unit: 'INR' }) }), /more than/); assert.match(bad({ ...h, effects: [E('x', 'reads', 1.5, 'g')] }), /whole number/);
  assert.match(bad({ ...h, with: 'arjun', effects: pay('account', 'homefund', 5) }), /account, which the others cannot see/); assert.match(bad({ ...h, with: 'arjun', copyOf: 'jan' }), /private twin/);
  assert.match(bad(T('k', 'known', 'loose')), /about something/); assert.match(bad(T('p', 'known', 'PAN 1234F', { about: 'meera', sealed: true })), /showing/); assert.match(bad({ ...s.thing('goa'), parent: 'fund' }), /circle/); assert.match(bad(T('l', 'task', 'x', { holder: 'arjun' })), /holder/);
});
test('a place already given is not taken back for an equal newcomer', () => {
  const one = (id: string, more = {}) => ({ id, name: id, minutes: 60, opens: [[600, 660]] as [number, number][], ...more });
  for (const [a, b] of [['a', 'b'], ['b', 'a']]) assert.equal(search({ items: [one(a, { at: 600, due: 700 }), one(b)], busy: [], now: 0, zone: 0 }).at.get(a), 600);
});
test('the film as facts: ids and values for the phone, words with holes for the model', () => {
  const p: Proposal = { label: 'Go', add: [{ name: 'Film with Asha', when: at(TODAY, '19:30', 170), travel: 30, spend: rs(600), into: 'outings' }] }, w = world(), f = facts(weigh(w, p), stay(p), currencyOf(w.s));
  assert.deepEqual(f.facts.map((x) => `${x.id} ${x.side} ${x.text}`), ['F1 yes {F1} from Goa fund', 'F2 yes Review: Q4 plan, moved to {F2}', 'F3 yes Dinner, moved to {F3}', 'F4 yes Call Amma, moved to {F4}', 'F5 yes Wind down is shorter by {F5}', 'F6 no Film with Asha']);
  assert.deepEqual(f.facts[0].value, { n: rs(600), unit: 'INR' }); assert.deepEqual(f.ways, [{ id: 'W1', moves: ['F2', 'F3', 'F4'] }]); assert.ok(f.facts.every((x) => !/\d/.test(x.text.replace(/\{F\d+\}|Q4/g, ''))));
});
test('money not earned is less for the fund, and is never said to be taken from it', () => {
  const p: Proposal = { label: 'Take it', add: [{ name: 'Extra shift', when: at('2026-12-19', '14:00', 240), earn: { n: rs(4000), fund: 'fund' } }] }, w = world(), go = weigh(w, p), no = stay(p, undefined, w.s), f = facts(go, no, currencyOf(w.s));
  assert.deepEqual(no.costs, [{ k: 'less', id: 'fund', name: 'Goa fund', n: rs(4000) }]); const last = f.facts.at(-1)!; assert.equal(last.side, 'no'); assert.equal(last.text, `{${last.id}} less for Goa fund`); assert.deepEqual(last.value, { n: rs(4000), unit: 'INR' });
  assert.ok(!f.facts.some((x) => x.kind === 'fund')); assert.ok(go.does.every((h) => wrong(h, w.s.get).length === 0)); assert.equal(balance(w.s, w.s.thing('fund'), TODAY), rs(74_000), 'nothing has moved yet');
});
test('money in the facts is in the currency of the account and the fund, not in rupees for everyone', () => {
  const s = new Store('wanjiru-phone', () => 1); s.commit('wanjiru', [T('wanjiru', 'person', 'Wanjiru'), T('account', 'line', 'Till', { line: { unit: 'KES', shape: 'level', kind: 'account', start: 100_000 } }), T('stock', 'line', 'Stock money', { line: { unit: 'KES', shape: 'level', kind: 'fund', start: 0 } }), T('abroad', 'line', 'Paris fund', { line: { unit: 'EUR', shape: 'level', kind: 'fund', start: 0 } }), H({ day: TODAY }, { act: 'reading', state: 'done', text: 'Till', effects: [{ thing: 'account', kind: 'reads', n: 100_000, unit: 'KES' }] })]);
  const w = { ...world(), s, me: 'wanjiru' }, unit = currencyOf(s), p: Proposal = { label: 'Take it', add: [{ name: 'Sugar', when: { day: TODAY }, spend: 900_000 }] }, go = weigh(w, p);
  assert.deepEqual(facts(go, stay(p), unit).facts[0].value, { n: 800_000, unit: 'KES' }); assert.ok(go.does[0].effects.every((e) => e.unit === 'KES'));
  const e: Proposal = { label: 'Work', add: [{ name: 'Market day', when: { day: TODAY }, earn: { n: 5000, fund: 'stock' } }, { name: 'Translation', when: { day: TODAY }, earn: { n: 700, fund: 'abroad' } }] }, both = weigh(w, e);
  assert.deepEqual(facts(both, stay(e, undefined, s), unit).facts.filter((f) => f.kind === 'less').map((f) => f.value), [{ n: 5000, unit: 'KES' }, { n: 700, unit: 'EUR' }]); assert.deepEqual(both.does.map((h) => h.effects.map((x) => x.unit)), [['KES', 'KES'], ['EUR', 'EUR']]);
  assert.equal(unit('nobody'), 'KES'); assert.equal(currencyOf(new Store('new', () => 1))('account'), 'XXX');
});
test('which one did she mean: one, two, or none', () => {
  const s = meera(), n = (w: string) => { const r = pick(s, w); return 'one' in r ? r.one.name : 'many' in r ? r.many.map((t) => t.name).sort() : 'none'; };
  assert.deepEqual(n('the review'), ['Appraisal self-review', 'Review: Q4 plan'], 'two reviews are open, so it asks'); assert.equal(n('the Q4 review'), 'Review: Q4 plan'); assert.equal(n('the call'), 'Call Amma'); assert.deepEqual(n('book'), ['Book the dentist', 'Book the flights', 'Book the restaurant', 'Book the stay']); assert.equal(n('book the stay'), 'Book the stay'); assert.equal(n('the aeroplane'), 'none');
});
test('one sentence, three acts, one undo: "Migraine since morning, took the tablet, move the call to tomorrow"', () => {
  const s = meera(), before = s.face(), call = s.get('call1') as Happening;
  const c = s.commit('meera', [H(at(TODAY, '16:50'), { id: 'said9', act: 'said', state: 'done', text: 'Migraine since morning, took the tablet, move the call to tomorrow' }), H({ day: TODAY }, { id: 'mig', text: 'Migraine', state: 'done', from: [{ id: 'said9', as: 'said' }] }), H({ day: TODAY }, { id: 'tab', text: 'Tablet', state: 'done', from: [{ id: 'said9', as: 'said' }] }), { ...call, when: at('2026-12-18', '21:00', 25) }], { from: 'said9' });
  assert.deepEqual(s.undo(c.at, 'meera').kept, []); assert.equal(s.face(), before);
});
test('one plan, two logs: the others get only their piece, and one undo takes back both', () => {
  const s = meera(), flat = s.get('flats1') as Happening, rev = s.get('review1') as Happening, before = s.face(); const base = [...s.log.values()], tablet = new Store('tablet', () => 1), arjun = new Store('arjun', () => 1);
  for (const c of base) for (const p of s.wire(c)) { tablet.receive(p); if (p.part === 'arjun') arjun.receive(p); } assert.equal(tablet.face(), before, 'my second device sees all of it');
  const seen = arjun.face(); assert.ok(!/Goa|review|Hotstar|account|personal/.test(seen), 'and he sees none of the rest'); assert.ok(/Shortlist three flats/.test(seen));
  const c = s.commit('meera', [{ ...flat, when: at('2026-12-19', '15:30', 60) }, { ...rev, when: at('2026-12-19', '09:00', 90) }], { from: 'said1', say: 'Moved two' }), parts = s.wire(c); assert.deepEqual(parts.map((p) => p.part).sort(), ['arjun', undefined]);
  const his = parts.find((p) => p.part)!; assert.ok(!('from' in his) && !('say' in his)); assert.deepEqual(his.ops.map((o) => o.id), ['flats1']); for (const p of [...parts].reverse()) tablet.receive(p); assert.equal(tablet.face(), s.face()); for (const p of parts) s.receive(p); assert.equal(tablet.face(), s.face(), 'my own pieces coming back change nothing');
  assert.deepEqual(tablet.undo(c.at, 'meera').kept, []); assert.equal(tablet.face(), before);
});
test('sharing a private thing for the first time sends all of it, but not where I filed it', () => {
  const s = meera(), c = s.commit('meera', [{ ...s.thing('dentist'), with: 'arjun', holder: 'meera' }]), p = s.wire(c).find((x) => x.part === 'arjun')!, a = new Store('arjun', () => 1); a.receive(p); assert.equal(a.thing('dentist').name, 'Book the dentist'); assert.equal(a.thing('dentist').parent, undefined);
});
test('undoing a creation leaves the thing alone if someone has worked on it since', () => {
  const s = meera(), a = new Store('arjun', () => Date.UTC(2026, 11, 17, 12)); const c = s.commit('meera', [T('plumber', 'task', 'Plumber visit', { with: 'arjun', holder: 'meera' }), T('tap', 'task', 'Buy a tap', { with: 'arjun' })]); a.receive(c); const his = a.commit('arjun', [{ ...a.thing('plumber'), holder: 'arjun' }]); s.receive(his);
  const u = s.undo(c.at, 'meera'); assert.deepEqual([...new Set(u.kept.map((o) => o.id))], ['plumber']); assert.equal(s.thing('plumber').holder, 'arjun'); assert.equal(s.get('tap'), undefined);
});
test('a change that needs both waits for both', () => {
  const s = meera(), yes = (by: string, text = 'yes') => H(at(TODAY, '18:00'), { act: 'answer', by, thing: 'q', text, state: 'done', with: 'arjun' }); s.commit('arjun', [T('q', 'question', 'Aim for 2029 instead', { by: 'arjun', with: 'meera', question: { kind: 'shared target', ways: [], yesOf: ['arjun', 'meera'] } })]);
  s.commit('arjun', [yes('arjun')]); assert.ok(!agreed(s, s.thing('q'))); s.commit('meera', [yes('meera')]); assert.ok(agreed(s, s.thing('q'))); s.commit('meera', [yes('meera', 'no')]); assert.ok(!agreed(s, s.thing('q')));
});
test('proof, field by field: she says 600 for dinner with Asha, the bank says 612.40', () => {
  const said = H({ day: TODAY }, { id: 'd', state: 'done', text: 'Dinner', effects: pay('account', 'outings', 600, { thing: 'goa', kind: 'serves', n: rs(600), unit: 'INR' }), from: [{ id: 's', as: 'said', n: rs(600) }] }), r = witness(said, { src: { id: 'm', as: 'bank mail', n: 61_240 }, account: 'card', unit: 'INR' });
  assert.ok(r.changed); assert.deepEqual(r.next.effects.map((e) => [e.thing, e.n]), [['card', -61_240], ['outings', 61_240], ['goa', 61_240]]); assert.equal(r.next.text, 'Dinner'); assert.equal(r.next.from!.length, 2);
  assert.equal(witness(r.next, { src: { id: 's2', as: 'said', n: rs(650) }, unit: 'INR' }).next.effects[0].n, -61_240, 'saying it again does not beat the bank');
  const s = meera(), before = (s.commit('meera', [said, H({ day: TODAY }, { id: 'm', state: 'done', text: 'UPI', effects: pay('card', 'shopping', 612), from: [{ id: 'mail', as: 'bank mail', n: rs(612) }] })]), s.face()), c = s.commit('vidura', join(s.get('d') as Happening, s.get('m') as Happening)); assert.equal(s.get('m'), undefined); assert.equal((s.get('d') as Happening).effects[1].thing, 'outings'); s.undo(c.at, 'meera'); assert.equal(s.face(), before);
});
test('proof: a corrected amount always balances, however it was split', async () => {
  await fc.assert(fc.property(fc.array(fc.integer({ min: 1, max: 1e6 }), { minLength: 1, maxLength: 6 }), fc.integer({ min: 100, max: 1e8 }), (shares, total) => { const sum = shares.reduce((a, b) => a + b, 0), e = rescale([{ thing: 'account', kind: 'moves', n: -sum, unit: 'INR' }, ...shares.map((n, i) => ({ thing: 'c' + i, kind: 'moves' as const, n, unit: 'INR' }))], total, 'INR'); assert.equal(e.reduce((a, x) => a + x.n!, 0), 0); assert.equal(-e[0].n!, total); }), { numRuns: 2000 });
});
test('a balance is a reading and its date: a statement ends the argument', () => {
  const s = meera(); s.commit('meera', [H({ day: TODAY, start: `${TODAY}T23:59` }, { state: 'done', via: 'read', text: 'Statement', effects: [{ thing: 'account', kind: 'reads', n: rs(47_950), unit: 'INR' }] }), H(at('2026-12-18', '09:00'), { state: 'done', effects: pay('account', 'food', 50) })]); assert.equal(balance(s, s.get('account') as Thing, TODAY), rs(47_950), 'tomorrow is not counted yet'); assert.equal(balance(s, s.get('account') as Thing, '2026-12-18'), rs(47_900));
});
test('forget leaves nothing behind: not in the record, not in the undo history, not when an old phone comes back', () => {
  const s = meera(), old = new Store('old-phone', () => 5); for (const c of s.log.values()) old.receive(structuredClone(c)); const late = old.commit('meera', [{ ...old.thing('garden'), name: 'She gardens in big pots.' }]);
  s.commit('meera', [{ ...s.thing('garden'), name: 'She gardens in small pots.' }]); const f = s.forget('garden', 'meera'); s.receive(late); assert.equal(s.get('garden'), undefined); assert.ok(!/gardens in/.test(JSON.stringify([...s.log.values()])));
  old.receive(f); assert.ok(!/gardens in/.test(JSON.stringify([...old.log.values(), ...old.recs.values()]))); assert.equal(old.get('garden'), undefined); assert.ok(s.get('balcony'), 'the note it came from stays');
});
test('money: a balance printed on a statement replaces the sum, for a line drawn over time as for a balance now', () => {
  const s = new Store('a', () => 1), read = (day: string, n: number) => H({ day, start: `${day}T23:59` }, { act: 'reading', state: 'done', effects: [{ thing: 'account', kind: 'reads', n: rs(n), unit: 'INR' }] });
  s.commit('m', [T('account', 'line', 'Account', { line: { unit: 'INR', shape: 'level', kind: 'account' } }), T('food', 'line', 'Food', { line: { unit: 'INR', shape: 'sum', kind: 'spend' } }), read('2026-12-01', 1000), H({ day: '2026-12-02' }, { state: 'done', effects: pay('account', 'food', 300) }), read('2026-12-03', 650), H({ day: '2026-12-04' }, { state: 'done', effects: pay('account', 'food', 50) })]);
  assert.equal(balance(s, s.thing('account'), TODAY), rs(600)); assert.deepEqual(history(s, s.thing('account'), 'day', '2026-12-01', '2026-12-04').map((p) => p.v), [1000, 700, 650, 600].map(rs));
});
test('a stamp that is no time does not spoil the clock: what is written after it still wins', () => {
  for (const at of ['~~~~~~~~~~~other1', 'zzzzzzzzzzzother1', '']) { const s = new Store('a', () => 5); s.receive({ at, by: 'm', ops: [{ id: 'x', f: 'name', v: 'odd' }] }); const c = s.commit('m', [T('y', 'note', 'Mine')]); assert.match(c.at, /^[0-9a-z]{11}a$/); assert.ok(s.commit('m', [T('y', 'note', 'Later')]).at > c.at); }
});
test('a kind of witness that a later version added is trusted least, and a statement still corrects it', () => {
  const photo = 'photo' as 'said', at600 = (as: 'said'): Happening => ({ ...H({ day: TODAY }, {}), state: 'done', effects: pay('account', 'food', 600), from: [{ id: 'w', as, n: rs(600), unit: 'INR' }] }), paid = (h: Happening) => h.effects.find((e) => e.thing === 'food')!.n;
  for (const known of ['statement', 'bank mail', 'app', 'shop mail', 'device', 'note', 'said', 'helper'] as const) assert.ok(trust(known) > trust(photo), known);
  assert.equal(paid(witness(at600(photo), { src: { id: 'st', as: 'statement', n: 61_240, unit: 'INR' }, unit: 'INR' }).next), 61_240);
  assert.equal(paid(witness(at600('said'), { src: { id: 'ph', as: photo, n: 1, unit: 'INR' }, unit: 'INR' }).next), rs(600), 'and it corrects nobody');
});
