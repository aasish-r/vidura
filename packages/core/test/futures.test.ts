import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, H, IST, meera, NOW, pay, rs, T, TODAY, world } from '../src/meera.ts';
import { choose, stay, ways, weigh, type Cost, type Future } from '../src/futures.ts';
import { balance } from '../src/lines.ts';
import { instant, span, wall } from '../src/time.ts';
import { isThing, wrong, type Happening, type Proposal, type Rec, type Thing } from '../src/schema.ts';
import { Store } from '../src/store.ts';

const film = (travel = 30): Proposal => ({ label: 'Go', add: [{ name: 'Film with Asha', when: at(TODAY, '19:30', 170), travel, spend: rs(600), into: 'outings' }] });
/** Costs as short lines, so a failing test reads like the screen. */
const say = (f: Future) => f.costs.map((c: Cost) => c.k === 'moved' ? `${c.name} > ${c.to.start}` : c.k === 'fund' ? `${c.name} -${c.n / 100}` : c.k === 'sleep' ? `sleep -${c.minutes}` : c.k === 'shorter' ? `${c.name} ${c.from}>${c.to}` : c.k === 'below' ? `${c.account} short ${c.n / 100} on ${c.day}` : c.k === 'late' ? `${c.name} late for ${c.due}` : `${c.k} ${c.name}`);
/** True of every future, whatever was asked. */
function sound(s: Store, f: Future, now = NOW, zone = IST) {
  for (const h of f.does) assert.deepEqual(wrong(h, s.get), [], h.id);
  const moved = f.costs.filter((c) => c.k === 'moved'), blocks = f.does.filter((h) => h.when.start && h.state === 'planned').map((h) => ({ id: h.id, x: span(h.when, zone)! }));
  for (const c of moved) assert.equal(c.from.minutes, c.to.minutes, `${c.name} kept its length`);
  for (const [i, a] of blocks.entries()) for (const b of blocks.slice(i + 1)) assert.ok(a.x[1] <= b.x[0] || b.x[1] <= a.x[0], `${a.id} over ${b.id}`);
  for (const c of moved) assert.ok(instant(c.to.start!, c.to.zone ?? zone) > now, 'nothing is moved into the past');
}

test('the Goa film, exactly as drawn (Ask, Fit)', () => {
  const s = meera(), w = world(s), go = weigh(w, film()); sound(s, go);
  assert.deepEqual(say(go), ['Wind down 45>25', 'Review: Q4 plan > 2026-12-19T09:00', 'Dinner > 2026-12-17T18:00', 'Call Amma > 2026-12-18T21:00', 'Goa fund -600']);
  assert.ok(go.fits && go.proven);
  assert.equal(go.lines.length, 1); assert.equal(go.lines[0].before.ends, rs(120_000)); assert.equal(go.lines[0].after.short, rs(600));   // the line bends by ₹600
  assert.ok(!go.costs.some((c) => c.k === 'sleep'), 'lights out stays 23:15');
  assert.deepEqual(stay(film()).costs, [{ k: 'without', name: 'Film with Asha' }]);
  // Choosing is one change; undo is exact.
  const before = s.face(), c = choose(s, 'meera', go); assert.notEqual(s.face(), before);
  assert.deepEqual(s.undo(c.at, 'meera').kept, []); assert.equal(s.face(), before);
});
test('a better evening than the drawn one exists when the cinema is near: start the review now', () => {
  assert.deepEqual(say(weigh(world(), film(10))), ['Review: Q4 plan > 2026-12-17T16:45', 'Dinner > 2026-12-17T18:20', 'Call Amma > 2026-12-18T21:00', 'Goa fund -600']);
});
test('the drawn 10:00 on Saturday cannot be right: the flats are at 11:00', () => {
  const f = weigh(world(), { label: 'as drawn', move: [{ id: 'review1', to: at('2026-12-19', '10:00', 90) }] });
  assert.ok(say(f).some((x) => x.startsWith('Shortlist three flats >')));
});

test('1 · ill until Sunday: what can move moves, what others hold is named', () => {
  const s = meera(), f = weigh(world(s), { label: 'Rest', add: [{ name: 'Rest', when: { day: '2026-12-18' }, allDay: true }, { name: 'Rest ', when: { day: '2026-12-19' }, allDay: true }] }); sound(s, f);
  const c = say(f); for (const x of ['clash Work', 'clash Meetings', 'clash Asha']) assert.ok(c.includes(x), x);
  assert.ok(c.some((x) => x.startsWith('Shortlist three flats > 2026-12-2')));
  assert.ok(f.costs.every((x) => x.k !== 'late')); assert.equal(f.lines.length, 0, 'an ill day bends no line: no data is not a failure');
});
test('2 · a week in Singapore: the call home follows her mother\'s evening, not the new clock', () => {
  const s = meera(); const call = s.get('call1') as Happening, t = s.thing('call');
  s.commit('meera', [{ ...t, needs: { windows: [{ from: '19:00', to: '22:00', zone: IST }] } }, { ...call, when: { ...at('2026-12-20', '21:00', 25), zone: IST } }]);
  const f = weigh(world(s), { label: 'Go', trip: { zone: 'Asia/Singapore', from: '2026-12-19', to: '2026-12-24' } });
  const m = f.costs.find((c) => c.k === 'moved' && c.name === 'Call Amma'); assert.ok(m && m.k === 'moved');
  const t0 = instant(m.to.start!, 'Asia/Singapore'), ist = (t0 + 330) % 1440, sg = (t0 + 480) % 1440;
  assert.ok(ist >= 19 * 60 && ist <= 22 * 60 - 25, 'in Amma\'s evening'); assert.ok(sg <= 23 * 60 + 15 - 25, 'before lights out there');
});
test('3 · the night the clocks go forward: a late concert in London costs the sleep it really costs', () => {
  const s = new Store('x', () => 1); s.commit('a', [T('nights', 'rhythm', 'Sleep', { serves: 'sleep', give: 'fixed', rule: { freq: 'day', from: '2027-01-01', at: '23:15', minutes: 450 } })]);
  const w = { s, now: instant('2027-03-27T12:00', 'Europe/London'), zone: 'Europe/London', me: 'a' };
  const f = weigh(w, { label: 'Go', add: [{ name: 'Concert', when: { day: '2027-03-27', start: '2027-03-27T21:00', minutes: 240 } }] });      // ends 02:00 by the new clock, 105 minutes past lights out
  assert.deepEqual(say(f), ['sleep -105']); assert.equal(f.fits, false);
});
test('4 · two fixed things at one hour: neither is moved for her, and another hour is offered', () => {
  const s = meera(); s.commit('meera', [H(at('2026-12-19', '17:00', 60), { id: 'viewing', text: 'See the flat', give: 'fixed', with: 'arjun' })]);
  const o = ways(world(s), { label: 'Take it', add: [{ name: 'Dentist', when: at('2026-12-19', '17:00', 30) }] }, { flexible: true });
  assert.deepEqual(say(o[0]), ['clash See the flat']); assert.ok(!o[0].fits);
  assert.ok(o[1].fits && o[1].label === 'Another time'); assert.equal(o[1].costs.length, 0); assert.equal(o.at(-1)!.label, 'Stay in');
});
test('5 · a fare that ends today: it empties one deposit and dents the next, and the line says by how much', () => {
  const f = weigh(world(), { label: 'Book now', add: [{ name: 'Flights', when: { day: TODAY }, spend: rs(24_000), into: 'travel' }] });
  assert.deepEqual(say(f), ['Goa fund -15000', 'Goa fund -9000']); assert.equal(f.lines[0].after.short, rs(24_000)); assert.ok(f.fits);
});
test('5b · more than the account can carry before salary: when, not no', () => {
  const o = ways(world(), { label: 'Buy now', add: [{ name: 'Laptop', when: { day: TODAY }, spend: rs(47_500), into: 'shopping' }] });
  assert.ok(say(o[0]).some((x) => x.startsWith('account short 799 on 2026-12-18')), say(o[0]).join('; ')); assert.equal(o[1].label, 'When the money is there'); assert.equal(o[1].does[0].when.day, '2026-12-31'); assert.ok(!o[1].costs.some((c) => c.k === 'below'));
});
test('6 · Arjun\'s phone and the home they share (SharedAsk): half the decision is Meera\'s, and March needs no one', () => {
  const s = new Store('arjun-phone', () => 1); s.commit('arjun', [T('meera', 'person', 'Meera'), T('arjun', 'person', 'Arjun'), T('account', 'line', 'Account', { line: { unit: 'INR', shape: 'level', kind: 'account', start: rs(60_000) } }), T('shopping', 'line', 'Shopping', { line: { unit: 'INR', shape: 'sum', kind: 'spend' } }), T('salary', 'line', 'Pay', { line: { unit: 'INR', shape: 'sum', kind: 'income' } }),
    T('home', 'line', 'Home together', { with: 'meera', takesSpare: true, line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(1_345_000) }, target: { value: rs(2_500_000), by: '2028-06-30', since: '2026-01-01', start: rs(800_000) } }),
    H({ day: '2026-12-22' }, { act: 'reading', state: 'done', text: 'Account', effects: [{ thing: 'account', kind: 'reads', n: rs(60_000), unit: 'INR' }] }), H({ day: '2027-01-01' }, { id: 'jan', text: 'Deposit', with: 'meera', effects: pay('arjun', 'home', 40_000) }), H({ day: '2027-01-01' }, { id: 'jan-mine', text: 'Home deposit', copyOf: 'jan', effects: pay('account', 'arjun', 40_000) }), H({ day: '2027-03-31' }, { text: 'Bonus', effects: pay('salary', 'account', 90_000) })]);
  const w = { s, now: instant('2026-12-22T13:20', IST), zone: IST, me: 'arjun' }, o = ways(w, { label: 'Buy it now', add: [{ name: 'The new phone', when: { day: '2026-12-22' }, spend: rs(18_000), into: 'shopping' }] });
  assert.deepEqual(say(o[0]), ['Home together -18000']); assert.deepEqual(o[0].ask, ['meera']); assert.equal(o[0].does.find((h) => h.id === 'jan')!.effects[1].n, rs(22_000));
  assert.equal(o[0].does.find((h) => h.id === 'jan-mine')!.effects[0].n, -rs(22_000), 'what leaves my account shrinks with it'); for (const h of o[0].does) assert.deepEqual(wrong(h, s.get), []);
  assert.equal(o[1].does[0].when.day, '2027-03-31'); assert.deepEqual(o[1].ask, []); assert.deepEqual(o[1].costs, []);
});
test('7 · a film that ends at 01:40: the sleep is named, never taken quietly', () => {
  const s = meera(), o = ways(world(s), { label: 'Go', add: [{ name: 'Late film', when: at(TODAY, '23:00', 160) }] }, { flexible: true }); sound(s, o[0]);
  assert.ok(say(o[0]).includes('sleep -145')); assert.ok(!o[0].fits); assert.ok(o[1].fits, 'and an hour that does fit is offered');
});
test('8 · a wedding all Saturday', () => {
  const s = meera(), f = weigh(world(s), { label: 'Go', add: [{ name: 'Wedding', when: { day: '2026-12-19' }, allDay: true }] }); sound(s, f);
  assert.ok(say(f).includes('clash Asha')); assert.ok(say(f).some((x) => x.startsWith('Shortlist three flats >'))); assert.ok(f.proven); assert.ok(!say(f).some((x) => /Dinner > 2026-12-18/.test(x)), 'Saturday\'s dinner is not eaten on Friday');
});
test('9 · a fit that needs two moves is found: A goes where B was, B goes on', () => {
  const s = new Store('x', () => 1); const day = '2026-12-19', one = (x: string, y: string) => ({ windows: [{ on: [6], from: x, to: y }] });
  s.commit('a', [T('A', 'task', 'A', { minutes: 60, due: { day }, needs: one('10:00', '12:00') }), T('B', 'task', 'B', { minutes: 60, due: { day }, needs: one('11:00', '13:00') }), T('C', 'task', 'C', { minutes: 60, due: { day }, needs: one('12:00', '14:00') }),
    H(at(day, '10:00', 60), { id: 'a', thing: 'A' }), H(at(day, '11:00', 60), { id: 'b', thing: 'B' }), H(at(day, '12:00', 60), { id: 'c', thing: 'C' })]);
  const f = weigh({ s, now: NOW, zone: IST, me: 'a' }, { label: 'Go', add: [{ name: 'New', when: at(day, '10:00', 60) }] }); sound(s, f);
  assert.deepEqual(say(f).sort(), [`A > ${wall(day, '11:00')}`, `B > ${wall(day, '12:00')}`, `C > ${wall(day, '13:00')}`]); assert.ok(f.fits && f.proven);
});
test('10 · no room at all: it says so, says it is sure, and names the one thing that gives', () => {
  const s = meera(), r = s.thing('review'); s.commit('meera', [{ ...r, minutes: 150, due: { day: TODAY, at: '23:00' } }, { ...(s.get('review1') as Happening), when: at(TODAY, '18:00', 150) }]);
  const o = ways(world(s), film(), { flexible: true }); assert.ok(o[0].proven && !o[0].fits); assert.ok(say(o[0]).includes(`Review: Q4 plan late for ${TODAY}`)); assert.ok(o[1].fits);
});
test('11 · Friday off: the hours go, and only what they held is looked at', () => {
  const s = meera(), f = weigh(world(s), { label: 'Take it off', drop: ['hours@2026-12-18'] }); assert.deepEqual(say(f), []); assert.equal(f.does[0].state, 'skipped');
  const g = weigh(world(s), { label: 'Day trip', drop: ['hours@2026-12-18'], add: [{ name: 'Day trip', when: { day: '2026-12-18' }, allDay: true }] });
  assert.ok(say(g).includes('clash Meetings') && say(g).some((x) => x.startsWith('Guitar > ')));
});
test('AskAgain: ₹1,200 from January\'s deposit as drawn; guitar goes to Saturday 18:30, where the screen draws Sunday 11:00', () => {
  const s = meera(); s.commit('meera', [{ id: 'dep1', gone: true }]); const now = instant('2027-01-08T17:10', IST);
  const f = weigh({ s, now, zone: IST, me: 'meera' }, { label: 'Go', add: [{ name: 'Drinks', when: at('2027-01-08', '19:00', 210), spend: rs(1200), into: 'outings' }] }); sound(s, f, now);
  const g = f.costs.find((c) => c.k === 'moved' && c.name === 'Guitar'); assert.ok(g && g.k === 'moved'); assert.equal(g.to.start, '2027-01-09T18:30');
  assert.ok(f.costs.some((c) => c.k === 'fund' && c.n === rs(1200) && c.due === '2027-01-31'));
});
test('the fixture is itself sound', () => {
  const s = meera(); for (const r of s.recs.values()) assert.deepEqual(wrong(r as Rec, s.get), [], r.id);
  assert.equal(balance(s, s.get('account') as Thing, '2026-12-17'), rs(48_200)); assert.equal(balance(s, s.get('fund') as Thing, '2026-12-17'), rs(74_000)); assert.ok([...s.things()].every(isThing));
});
