// Your plan before and after a new yes (#143): the twenty cases as they were worked out by hand on the issue, before a line of the reckoning was written.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Ahead, keepAhead, longerDays, lookAhead, type Said, tookBefore, type Wanted } from '../src/look-ahead.ts';
import { LIMIT_IDS } from '../src/limits.ts';
import { IST } from '../src/meera.ts';
import { type Day, type Rec, type Wall } from '../src/schema.ts';
import { Store } from '../src/store.ts';
import { addDays, instant } from '../src/time.ts';

const by = 'me', made = '2027-01-10T09:00' as Wall, D = (n: number): Day => `2027-01-${n}`, NOW = instant('2027-01-11T09:00', IST), base = { by, via: 'said' as const, made };
const task = (id: string, name: string, minutes: number | undefined, more: object = {}): Rec => ({ ...base, id, role: 'task', name, parent: 'work', state: 'open', ...(minutes ? { minutes } : {}), ...more }) as Rec, plan = (id: string, n: number, at: string, minutes: number): Rec => ({ by, via: 'said', id: `plan:${id}`, act: 'do', thing: id, state: 'planned', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }) as Rec, fixed = (id: string, text: string, n: number, at: string, minutes: number): Rec => ({ by, via: 'said', id, act: 'do', text, give: 'fixed', state: 'planned', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }) as Rec;
const hours = (id: string, at: string, minutes: number): Rec => ({ ...base, id, role: 'rhythm', name: 'Work', parent: 'work', give: 'hold', state: 'open', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: D(11), at, minutes } }) as Rec, off = (id: string, n: number, at: string, minutes: number): Rec => ({ by, via: 'said', id: `${id}@${D(n)}`, act: 'do', thing: id, slot: D(n), state: 'skipped', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes } }) as Rec;
/** Monday 11 January 2027, nine o'clock. Work is ten to one and two to six. 37 hours are free until the 20th. */
const BASE: Rec[] = [{ ...base, id: 'work', role: 'side', name: 'Work' } as Rec, { ...base, id: 'personal', role: 'side', name: 'Personal' } as Rec, { ...base, id: 'ravi', role: 'person', name: 'Ravi' } as Rec, hours('am', '10:00', 180), hours('pm', '14:00', 240),
  task('draft', "Ravi's draft", 240, { due: { day: D(14) }, about: 'ravi' }), plan('draft', 11, '14:00', 240), task('pricing', 'Pricing page', 180), plan('pricing', 12, '10:00', 180), task('invoices', 'Invoices for Divya', 120, { due: { day: D(15) } }), plan('invoices', 14, '10:00', 120),
  fixed('call', 'Team call', 11, '10:00', 60), fixed('client', 'Client day', 13, '10:00', 480), fixed('review', 'Review with Arjun', 15, '15:00', 60), fixed('dentist', 'Dentist', 19, '16:00', 60), fixed('dinner', 'Dinner with Amma', 16, '19:00', 120)];
const life = (more: Rec[] = [], without: string[] = []): Store => { const s = new Store('test', () => NOW * 60_000); s.commit(by, [...BASE.filter((r) => !without.includes(r.id) && !more.some((m) => m.id === r.id)), ...more]); return s; };
const look = (s: Store, asks: Wanted[], said?: Said, until: Day = D(20)): Ahead => lookAhead({ s, now: NOW, zone: IST, me: by }, asks, said, until), site = (h: number | undefined, due = 20): Wanted => ({ id: 'site', name: 'Meridian website', ...(h ? { minutes: h * 60 } : {}), due: D(due) }), own = (id: string, name: string, ...at: [number, string, number][]): Wanted => ({ id, name, at: at.map(([n, x, h]) => ({ start: `${D(n)}T${x}` as Wall, minutes: h * 60 })) });
const day = (w?: string) => (w ? `${+w.slice(8, 10)} ${w.slice(11)}` : 'nowhere');
/** How many hours stand on each day, when it is ready and how late: "11 2, 12 4, 14 5, 15 3 | 15 13:00". */
const sums = (a: Ahead, i = 0): string => { const f = a.fresh[i], m = new Map<number, number>(); for (const p of f.pieces) m.set(+p.start.slice(8, 10), (m.get(+p.start.slice(8, 10)) ?? 0) + p.minutes / 60); return `${[...m].map(([d, h]) => `${d} ${h}`).join(', ')} | ${day(f.ready)}${f.late ? ` late ${f.late}` : ''}${f.onLast ? ' last' : ''}`; };
const moves = (a: Ahead): string => a.moved.map((x) => `${x.name} > ${day(x.to?.start)}${x.late ? ` late ${x.late}` : ''}`).join(', '), left = (a: Ahead) => a.free.after / 60;
const is = (a: Ahead, work: string, gone: string, free: number): void => assert.deepEqual([a.fresh.length === 1 && !a.fresh[0].ready ? '' : sums(a), moves(a), left(a)], [work, gone, free]);

test('1. 14 hours, due the 20th: nothing moves', () => { const a = look(life(), [site(14)]); is(a, '11 2, 12 4, 14 5, 15 3 | 15 13:00', '', 23); assert.equal(a.free.before, 37 * 60); });
test('2. 40 hours: only the page that nobody waits for moves', () => is(look(life(), [site(40)]), '11 2, 12 7, 14 5, 15 6, 18 7, 19 6, 20 7 | 20 18:00 last', 'Pricing page > 21 10:00', 0));
test('3. 44 hours: the new thing is late, and Ravi and Divya keep their days', () => is(look(life(), [site(44)]), '11 2, 12 7, 14 5, 15 6, 18 7, 19 6, 20 7, 21 4 | 21 15:00 late 1', 'Pricing page > 21 15:00', 0));
test('4. two promises break, they stand first, and three fixed things are named', () => {
  const a = look(life(), [own('nagpur', 'Nagpur', ...[11, 12, 13, 14, 15].map((n): [number, string, number] => [n, '07:00', 15]))]); is(a, '', "Ravi's draft > 18 14:00 late 4, Invoices for Divya > 18 10:00 late 3, Pricing page > 19 10:00", 11); assert.deepEqual(a.clash.map((x) => x.name), ['Team call', 'Client day', 'Review with Arjun']); assert.equal(a.moved[0].about, 'ravi');
});
test('4b. a promise that breaks stands first, also where one with an earlier day moves and is kept', () => {
  const a = look(life(), [own('nagpur', 'Nagpur', [11, '10:00', 8], [14, '07:00', 15], [15, '07:00', 15])]); assert.equal(moves(a), "Invoices for Divya > 18 10:00 late 3, Ravi's draft > 12 14:00"); assert.ok(a.moved[1].promised! < a.moved[0].promised!);
});
test('5. a promise that is two days late', () => is(look(life([task('draft', "Ravi's draft", 240, { due: { day: D(12) }, about: 'ravi' })]), [own('kiran', 'Help Kiran move', [11, '14:00', 4], [12, '07:00', 15])]), '', "Ravi's draft > 14 14:00 late 2, Pricing page > 15 10:00", 26));
test('6. due this Wednesday, and there is not enough room', () => is(look(life(), [site(14, 13)]), '11 2, 12 7, 14 5 | 14 18:00 late 1', 'Pricing page > 15 10:00', 23));
test('7. a promise moves and is still kept', () => { const a = look(life(), [{ id: 'banner', name: 'Banner for Asha', minutes: 180, due: D(11) }]); is(a, '11 3 | 11 15:00 last', "Ravi's draft > 12 14:00", 34); assert.equal(a.moved[0].promised, D(14)); });
test('8. no room at all: the first day that has some', () => is(look(life([11, 12, 13, 14, 15, 18, 19, 20].map((n) => fixed(`course${n}`, 'Course', n, '10:00', 480)), ['draft', 'plan:draft', 'pricing', 'plan:pricing', 'invoices', 'plan:invoices', 'call', 'client', 'review', 'dentist']), [site(6)]), '21 6 | 21 17:00 late 1', '', 0));
test('9. a day off stays empty', () => is(look(life([off('am', 15, '10:00', 180), off('pm', 15, '14:00', 240)], ['review']), [site(14)]), '11 2, 12 4, 14 5, 18 3 | 18 13:00', '', 17));
test('10. it fits on the last day, and the weekend stays empty', () => is(look(life(), [site(20, 18)]), '11 2, 12 4, 14 5, 15 6, 18 3 | 18 13:00 last', '', 17));
test('11. nobody said how long it takes: nothing is worked out, and what is free is known', () => { const a = look(life(), [site(undefined)]); assert.equal(a.fresh[0].unknown, true); assert.equal(a.recs.length, 0); is(a, '', '', 37); assert.equal(tookBefore(life(), 'Meridian website'), undefined); });
test('12. a guess comes from what they finished, and one tap corrects it', () => {
  const s = life([task('asha', 'Website for Asha', 840, { state: 'done', closed: '2026-11-20T17:00' }), task('old', 'Website, a try', 30, { state: 'done', guessed: ['minutes'], closed: '2026-12-20T17:00' })]), g = tookBefore(s, 'Meridian website')!; assert.deepEqual(g, { minutes: 840, name: 'Website for Asha' });
  is(look(s, [{ ...site(14), guessed: true }]), '11 2, 12 4, 14 5, 15 3 | 15 13:00', '', 23); is(look(s, [site(24)]), '11 2, 12 4, 14 5, 15 6, 18 7 | 18 18:00', '', 13);
});
test('13. "Keep the pricing page on Tuesday"', () => is(look(life(), [site(40)], { keep: ['pricing'] }), '11 2, 12 4, 14 5, 15 6, 18 7, 19 6, 20 7, 21 3 | 21 13:00 late 1', '', 0));
test("14. Rohan's logo, five hours, by Friday", () => is(look(life(), [{ id: 'logo', name: 'Rohan ka logo', minutes: 300, due: D(15) }]), '11 2, 12 3 | 12 17:00', '', 32));
test('15. a call at an hour moves what may move, on the same day, and the hours of work are no clash', () => { const a = look(life(), [own('call2', 'Call with Meridian', [12, '11:00', 1])]); is(a, '', 'Pricing page > 12 14:00', 36); assert.deepEqual(a.clash, []); });
test('16. two fixed things: both named, and nothing is moved', () => { const a = look(life(), [own('talk', 'Talk', [15, '15:00', 1])]); assert.deepEqual(a.clash.map((x) => x.name), ['Review with Arjun']); assert.equal(moves(a), ''); });
test('17. something for home in the hours of work', () => is(look(life(), [{ ...own('doctor', 'Amma to the doctor', [14, '10:00', 3]), home: true }]), '', 'Invoices for Divya > 14 14:00', 34));
test('18. a thing for home touches no hour of work, and is done in one go', () => { const a = look(life(), [{ id: 'balcony', name: 'Paint the balcony', minutes: 360, due: D(17), home: true }]); is(a, '16 6 | 16 15:00', '', 37); });
test('19. two at once: the earlier day goes first', () => { const a = look(life(), [site(14), { id: 'logo', name: "Rohan's logo", minutes: 300, due: D(15) }]); assert.deepEqual([sums(a, 0), sums(a, 1), moves(a), left(a)], ['12 1, 14 5, 15 6, 18 2 | 18 12:00', '11 2, 12 3 | 12 17:00', '', 18]); });
test('20. kept, the plan is the picture, and one Undo takes all of it back', () => {
  const s = life(), a = look(s, [site(40)]), of = () => s.between(D(11), D(29)).filter((h) => h.act === 'do' && h.state === 'planned' && h.thing !== 'am' && h.thing !== 'pm').map((h) => `${h.thing ?? h.text} ${h.when.start} ${h.when.minutes}`).sort(), was = of(), ch = keepAhead(s, by, a);
  const now = of(); for (const p of a.fresh[0].pieces) assert.ok(now.includes(`site ${p.start} ${p.minutes}`), p.start); assert.ok(now.includes(`pricing ${D(21)}T10:00 180`)); assert.ok(!now.some((x) => x.startsWith(`pricing ${D(12)}`))); assert.equal(now.length, was.length + a.fresh[0].pieces.length); assert.equal(s.find('site')!.minutes, 2400);
  s.undo(ch.at, by); assert.deepEqual(of(), was); assert.equal(s.find('site')?.gone ?? true, true);
});

test('an older promise that has no hours yet keeps room, and is late for nobody', () => {
  const s = life([task('deck', 'Deck for Arjun', 600, { due: { day: D(15) } })]), a = look(s, [site(14)]); assert.deepEqual(a.held.map((x) => x.name), ['Deck for Arjun']); is(a, '14 1, 15 6, 18 7 | 18 18:00', '', 13);
});
test('what was said to the picture: the older promise may wait, and Saturday is offered', () => {
  const wait = look(life(), [site(44)], { waits: ['draft'] }); assert.match(sums(wait), /20 7 \| 20 18:00 last$/); assert.match(moves(wait), /^Ravi's draft > 21 10:00|^Ravi's draft > 21 14:00/); assert.ok(wait.moved[0].late! >= 7, 'its new day stands first');
  is(look(life(), [site(20, 18)], { offers: [D(16)] }), '11 2, 12 4, 14 5, 15 6, 16 3 | 16 12:00', '', 27);
});
test('what is in the plan without a length is named and not counted, and a tablet is no part of it', () => { const a = look(life([task('bank', 'Call the bank', undefined, { due: { day: D(14) } }), task('form', 'The form', 30, { due: { day: D(15) }, guessed: ['minutes'] })]), [site(14)]); assert.deepEqual(a.uncounted.sort(), ['Call the bank', 'The form']); is(a, '11 2, 12 4, 14 5, 15 3 | 15 13:00', '', 23); });
/** Every free quarter of an hour of work, counted one by one: slow, and none of it is the reckoning's own. */
const quarters = (s: Store, to: Day, out: Set<string>, extra: { start: string; minutes: number }[] = []): number => {
  const taken = new Set<number>(), work = new Set<number>(), mark = (set: Set<number>, start: string, n: number) => { for (let t = instant(start as Wall, IST); t < instant(start as Wall, IST) + n; t += 15) set.add(t); }; for (const h of s.between(D(11), to)) if (h.act === 'do' && h.state === 'planned' && h.when.start) { if (h.thing === 'am' || h.thing === 'pm') mark(work, h.when.start, h.when.minutes!); else if (!out.has(h.id)) mark(taken, h.when.start, h.when.minutes!); } for (const x of extra) mark(taken, x.start, x.minutes);
  return [...work].filter((t) => t >= NOW && !taken.has(t)).length * 15;
};
const RUNS = +(process.env.RUNS ?? 300);
const some = fc.record({ n: fc.integer({ min: 11, max: 23 }), at: fc.integer({ min: 0, max: 35 }), long: fc.integer({ min: 2, max: 16 }), kind: fc.constantFrom('free', 'free', 'promise', 'promise', 'fixed', 'home'), slack: fc.integer({ min: 0, max: 6 }) });
/** A plan that a person could have: what stands on something else is not put in. */
const planOf = (things: { n: number; at: number; long: number; kind: string; slack: number }[]): Store => {
  const taken: [number, number][] = [], recs = things.flatMap((x, i): Rec[] => { const m = 9 * 60 + x.at * 15, at = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, a = instant(`${D(x.n)}T${at}` as Wall, IST), b = a + x.long * 15; if (a < NOW || taken.some(([c, d]) => c < b && d > a)) return []; taken.push([a, b]); const id = `x${i}`; return x.kind === 'fixed' ? [fixed(id, `Fixed ${i}`, x.n, at, x.long * 15)] : [task(id, `Thing ${i}`, x.long * 15, { ...(x.kind === 'home' ? { parent: 'personal' } : {}), ...(x.kind === 'promise' ? { due: { day: D(Math.min(31, x.n + x.slack)) } } : {}) }), plan(id, x.n, at, x.long * 15)]; });
  const s = new Store('dice', () => NOW * 60_000); s.commit(by, [...BASE.slice(0, 5), ...recs]); return s;
};
/** Found by U2's dice: a promise that goes in two parts beside new work of 28 hours and a half. This test had counted its first part only. */
const TWO_PARTS: [{ n: number; at: number; long: number; kind: 'free' | 'promise' | 'fixed' | 'home'; slack: number }[], number, number, boolean] = [[{n: 13, at: 23, long: 10, kind: 'promise', slack: 2}, {n: 15, at: 22, long: 5, kind: 'home', slack: 0}, {n: 11, at: 0, long: 8, kind: 'promise', slack: 0}, {n: 11, at: 0, long: 2, kind: 'free', slack: 0}, {n: 11, at: 0, long: 2, kind: 'free', slack: 0}, {n: 11, at: 0, long: 2, kind: 'free', slack: 0}, {n: 11, at: 0, long: 2, kind: 'free', slack: 0}], 114, 15, false];
test('by dice: nothing stands on something else, nobody older is late for work without an hour, nothing moves where there is room, and Undo takes all of it back', async () => {
  let late = 0, moved = 0, fits = 0, runs = 0; await fc.assert(fc.property(fc.array(some, { minLength: 6, maxLength: 30 }), fc.integer({ min: 1, max: 240 }), fc.integer({ min: 11, max: 25 }), fc.boolean(), (things, q, due, home) => {
    runs++;
    const s = planOf(things), want: Wanted = { id: 'new', name: 'New', minutes: q * 15, due: D(due), ...(home ? { home: true } : {}) }, a = look(s, [want], undefined, D(due)), f = a.fresh[0], gone = new Set(a.moved.map((x) => x.id)), face = JSON.stringify(s.between(D(11), D(31)));
    assert.equal(f.pieces.reduce((n, p) => n + p.minutes, 0), q * 15, 'all of it is placed'); for (const p of f.pieces.slice(0, -1)) assert.ok(p.minutes >= 60, 'no crumbs'); assert.equal(a.free.before, quarters(s, D(due), new Set()));
    const put = [...f.pieces, ...a.moved.flatMap((x) => [x.to, x.also].flatMap((w) => (w ? [{ start: w.start!, minutes: w.minutes! }] : [])))]; for (const x of a.moved) assert.equal((x.to?.minutes ?? 0) + (x.also?.minutes ?? 0), x.from.minutes, 'all of it moves, in one part or in two'); assert.equal(a.free.after, quarters(s, D(due), gone, put), 'what is left'); for (const x of a.moved) { assert.ok(!x.late, `${x.name} is late`); assert.ok(x.to, x.name); assert.ok(!x.name.startsWith('Fixed')); }
    if (!home && a.free.before >= q * 15 && !a.moved.length) fits++; if (f.late) { late++; } if (a.moved.length) { moved++; for (const x of a.moved) assert.equal(s.find(s.get(x.id) && (s.get(x.id) as { thing?: string }).thing)!.parent === 'personal', home, 'only what is on the same side'); }
    // With everything where it is: was it in time, then nothing has moved. And what moved made it ready earlier.
    const still = look(s, [want], { keep: things.map((_, i) => `x${i}`) }, D(due)).fresh[0]; if (!still.late) assert.equal(a.moved.length, 0, 'moved, and there was room'); else if (a.moved.length) assert.ok(f.ready! < still.ready!, 'moved for nothing');
    const ch = keepAhead(s, by, a), all = s.between(D(11), '2027-03-31').filter((h) => h.act === 'do' && h.state === 'planned' && h.when.start && !['am', 'pm'].includes(h.thing ?? '')).map((h) => [instant(h.when.start!, IST), instant(h.when.start!, IST) + h.when.minutes!, h.thing ?? h.id] as const).sort((x, y) => x[0] - y[0]); for (let i = 1; i < all.length; i++) assert.ok(all[i][0] >= all[i - 1][1], `${all[i][2]} on ${all[i - 1][2]}`);
    for (const p of f.pieces) { const t = p.start.slice(11), e = instant(p.start, IST) + p.minutes, inside = s.between(p.start.slice(0, 10) as Day, p.start.slice(0, 10) as Day).some((h) => ['am', 'pm'].includes(h.thing ?? '') && instant(h.when.start!, IST) <= instant(p.start, IST) && instant(h.when.start!, IST) + h.when.minutes! >= e); assert.equal(inside, !home, `${p.start} ${t}`); }
    s.undo(ch.at, by); assert.equal(JSON.stringify(s.between(D(11), D(31))), face, 'and nothing of it is left');
  }), { numRuns: RUNS, examples: [TWO_PARTS] }); assert.ok([late, moved, fits].every((x) => x * 20 > RUNS), `${late} late, ${moved} moved, ${fits} fitted of ${runs}`);
});

test('by dice: what was promised before has its room on both sides, and what is gone from the free hours is exactly what the new thing takes', async () => {
  // The lead saw it on a picture: 80 hours became 62 for a website of 14, because the four for Ravi were counted as if the website had taken them.
  const held = fc.record({ n: fc.integer({ min: 1, max: 40 }), due: fc.integer({ min: 11, max: 25 }), home: fc.boolean() }), inWork = (a: Ahead, d: Day): number => a.fresh.flatMap((f) => f.pieces).filter((p) => p.start.slice(0, 10) <= d).reduce((n, p) => n + p.minutes, 0), rooms = (a: Ahead, side: 'before' | 'after') => a.days.flatMap((d) => d[side].filter((p) => p.room)).reduce((m, p) => m.set(p.id!, (m.get(p.id!) ?? 0) + p.b - p.a), new Map<string, number>());
  let two = 0, moved = 0; await fc.assert(fc.property(fc.array(some, { maxLength: 12 }), fc.array(held, { minLength: 1, maxLength: 4 }), fc.integer({ min: 1, max: 120 }), fc.integer({ min: 11, max: 25 }), (things, olds, q, due) => {
    const s = planOf(things); s.commit(by, olds.map((x, i) => task(`old${i}`, `Old ${i}`, x.n * 15, { due: { day: D(x.due) }, parent: x.home ? 'personal' : 'work' }))); const last = D(Math.max(due, ...olds.map((x) => x.due))), a = look(s, [{ id: 'new', name: 'New', minutes: q * 15, due: D(due) }], undefined, last);
    if (a.moved.length) { moved++; return; } assert.equal(a.free.before - a.free.after, inWork(a, last), 'exactly what the new thing takes'); if (inWork(a, last) < q * 15) return; const was = rooms(a, 'before'), now = rooms(a, 'after'); assert.deepEqual([...was].sort(), [...now].sort(), 'the same rooms before and after'); if (was.size > 1) two++;
  }), { numRuns: RUNS }); assert.ok(two * 10 > RUNS, `${two} with two older promises of ${RUNS}, ${moved} moved`);
});
test('the room for an older promise is seen before and after, on an empty plan and on a full one', () => {
  for (const [s, from, to] of [[life([task('sketch', 'Sketch', 240, { due: { day: D(15) } })]), 33, 19], [new Store('bare', () => NOW * 60_000), 60, 46]] as const) {
    if (to === 46) s.commit(by, [BASE[0], BASE[1], task('sketch', 'Sketch', 240, { due: { day: D(15) } })]); const a = look(s, [site(14)]); assert.deepEqual([a.free.before / 60, a.free.after / 60], [from, to]); for (const side of ['before', 'after'] as const) assert.equal(a.days.flatMap((d) => d[side]).filter((p) => p.room).reduce((n, p) => n + p.b - p.a, 0), 240, side);
  }
});

test('by dice: with hours of its own, what may move goes to a free place, what is fixed is named and stays, and who is late is said', async () => {
  let late = 0, clash = 0, all = 0, split = 0; await fc.assert(fc.property(fc.array(some, { minLength: 6, maxLength: 30 }), fc.integer({ min: 11, max: 19 }), fc.integer({ min: 1, max: 23 }), fc.integer({ min: 2, max: 20 }), fc.integer({ min: 0, max: 4 }), (things, n, at, long, more) => {
    const s = planOf(things.map((x) => ({ ...x, slack: x.slack % 2 }))), hours: [number, string, number][] = more ? Array.from({ length: more + 1 }, (_, i) => [n + i, '07:00', 15]) : [[n, `${String(at).padStart(2, '0')}:00`, long / 4]], a = look(s, [own('new', 'New', ...hours)]), put = hours.map(([d, x, h]): [number, number] => { const b = instant(`${D(d)}T${x}` as Wall, IST); return [b, b + h * 60]; }); if (put[0][0] < NOW) return; all++;   // one stretch, or some whole days
    const was = s.between(D(11), D(31)).filter((h) => h.act === 'do' && h.when.start && !['am', 'pm'].includes(h.thing ?? '')), spot = (w: { start?: string; minutes?: number }): [number, number] => { const x = instant(w.start as Wall, IST); return [x, x + w.minutes!]; }, over = was.filter((h) => { const [x, y] = spot(h.when); return put.some(([b, e]) => x < e && y > b); });
    assert.deepEqual([...a.clash.map((x) => x.id), ...a.moved.map((x) => x.id)].sort(), over.map((h) => h.id).sort(), 'everything that is in the way, and nothing else'); for (const c of a.clash) assert.ok(/^Fixed/.test(c.name)); if (a.clash.length) clash++;
    for (const m of a.moved) { const h = s.get(m.id) as { thing?: string }, due = s.find(h.thing)!.due?.day, day = (m.also ?? m.to)!.start!.slice(0, 10); assert.equal(m.promised, due); assert.equal(m.late ?? 0, due && day > due ? (Date.parse(day) - Date.parse(due)) / 864e5 : 0, 'counted in days'); if (m.late) late++; assert.equal(m.to!.minutes! + (m.also?.minutes ?? 0), m.from.minutes, 'all of it'); if (m.also) { split++; assert.ok(due && !m.late && m.to!.minutes! >= 60 && m.also.minutes! >= 60, 'in two parts only for a promise, in time, and each an hour or more'); assert.ok(m.to!.start! < m.also.start!); } }
    const order = a.moved.map((m) => !!m.late); assert.deepEqual(order, [...order].sort((x, y) => Number(y) - Number(x)), 'the broken promise stands first');
    const now = [...was.filter((h) => !a.moved.some((m) => m.id === h.id) && !a.clash.some((c) => c.id === h.id)).map((h) => spot(h.when)), ...a.moved.map((m) => spot(m.to!)), ...put].sort((x, y) => x[0] - y[0]); for (let i = 1; i < now.length; i++) assert.ok(now[i][0] >= now[i - 1][1], 'nothing stands on something else');
  }), { numRuns: RUNS }); assert.ok(late + split > 0 && clash > 0, `${late} late, ${split} in two parts, ${clash} clashes of ${all}`);
});

test('a promise is not late only because work moves whole: it goes in two parts of an hour or more, and Undo makes one of them again', () => {
  // The case of the reader who found it: four hours, due Tuesday, planned for Monday afternoon, and a talk in the middle of it.
  const s = life([task('brochure', 'Brochure', 240, { due: { day: D(12) }, about: 'ravi' }), plan('brochure', 11, '14:00', 240), fixed('tue', 'Course', 12, '10:00', 180), fixed('tue2', 'Course', 12, '15:00', 180)], ['draft', 'plan:draft', 'pricing', 'plan:pricing', 'call']), was = s.between(D(11), D(20)).map((h) => JSON.stringify(h)).sort(), a = look(s, [own('talk', 'Talk', [11, '14:00', 1])]);
  const [m] = a.moved; assert.equal(a.moved.length, 1); assert.equal(m.late, undefined); assert.deepEqual([m.to!.start, m.to!.minutes, m.also!.start, m.also!.minutes], [`${D(11)}T15:00`, 180, `${D(12)}T14:00`, 60]);
  const ch = keepAhead(s, by, a), parts = s.between(D(11), D(20)).filter((h) => h.thing === 'brochure' && h.state === 'planned'); assert.deepEqual(parts.map((h) => [h.when.start, h.when.minutes]), [[`${D(11)}T15:00`, 180], [`${D(12)}T14:00`, 60]]);
  // What moved once can move again, and no part writes over another.
  const b = look(s, [own('visit', 'Visit', [11, '16:00', 1])]), ch2 = keepAhead(s, by, b); assert.equal(s.between(D(11), D(20)).filter((h) => h.thing === 'brochure' && h.state === 'planned').reduce((n, h) => n + h.when.minutes!, 0), 240); s.undo(ch2.at, by);
  s.undo(ch.at, by); assert.deepEqual(s.between(D(11), D(20)).map((h) => JSON.stringify(h)).sort(), was);
  // Forty-five minutes are free before the talk. They are no part: an hour is the least, though it would be done a day earlier.
  const tight = life([task('brochure', 'Brochure', 180, { due: { day: D(12) }, about: 'ravi' }), plan('brochure', 11, '14:00', 180), fixed('m', 'Course', 11, '10:00', 180), fixed('tue', 'Course', 12, '10:00', 180), fixed('tue2', 'Course', 12, '15:00', 180)], ['draft', 'plan:draft', 'pricing', 'plan:pricing', 'call']), q = look(tight, [{ id: 'talk', name: 'Talk', at: [{ start: `${D(11)}T14:45` as Wall, minutes: 60 }] }]).moved[0]; assert.deepEqual([q.to!.start, q.to!.minutes, q.also!.start, q.also!.minutes], [`${D(11)}T15:45`, 120, `${D(12)}T14:00`, 60]);
  // Less than two hours, or no such room: it stays in one piece, and is late as before.
  const short = life([task('note', 'Note', 90, { due: { day: D(11) } }), plan('note', 11, '16:00', 90), fixed('x', 'Course', 11, '11:00', 120), fixed('y', 'Course', 11, '14:00', 60)], ['draft', 'plan:draft', 'pricing', 'plan:pricing', 'call']); assert.equal(look(short, [own('t', 'Talk', [11, '16:00', 1])]).moved[0].also, undefined);
});

// Nothing moves if you work so much longer (the owner, 27 December 2026).
const W = (s: Store) => ({ s, now: NOW, zone: IST, me: by }), most = (k: 'day' | 'extra', h: number): Rec => ({ ...base, id: LIMIT_IDS[k], role: 'known', name: k, state: 'open', minutes: h * 60 }) as Rec;
test('longer days: the smallest half hours with which nothing moves, and until when, worked out by hand', () => {
  // 37 hours are free on eight days of work. 40 need 3 more: eight half hours are enough. 60 need 23: three hours on each of eight days. 14 need none.
  for (const [h, minutes, until] of [[40, 30, 20], [44, 60, 19], [50, 120, 19], [60, 180, 20]] as const) assert.deepEqual(longerDays(W(life()), [site(h)], undefined, D(20)), { minutes, until: D(until) }, String(h));
  const taken = look(life(), [site(40)], { more: { minutes: 30, until: D(20), still: true } }); assert.deepEqual([taken.free.before, taken.free.after], [37 * 60, 0], 'an hour after work is no free hour');
  assert.equal(longerDays(W(life()), [site(14)], undefined, D(20)), undefined, 'nothing has to give'); assert.equal(longerDays(W(life()), [site(undefined)], undefined, D(20)), undefined, 'nobody knows how long it takes'); assert.equal(longerDays(W(life()), [own('talk', 'Talk', [11, '10:00', 1])], undefined, D(20)), undefined, 'two things at one hour are no matter of hours');
});
test('longer days: where the limits are too small, how much would be open and how long a day would have to be', () => {
  assert.deepEqual(longerDays(W(life()), [site(70)], undefined, D(20)), { most: 240, open: 60, limits: { day: 720, extra: 240 }, need: { minutes: 270, day: 690 } });
  assert.deepEqual(longerDays(W(life([most('day', 8)])), [site(60)], undefined, D(20)), { most: 60, open: 15 * 60, limits: { day: 480, extra: 240 }, need: { minutes: 180, day: 600 } }); assert.deepEqual(longerDays(W(life([most('extra', 6)])), [site(70)], undefined, D(20)), { minutes: 270, until: D(20) }, 'their own limit counts, and not the one we start with');
  const none = longerDays(W(life([most('extra', 0)])), [site(44)], undefined, D(20)); assert.ok(none && 'most' in none); assert.equal(none.most, 0);
});
test('by dice: with the longer days nothing moves and nothing is late, half an hour less is not enough, no day is longer than their limit, and the usual hours stay', async () => {
  let way = 0, short = 0; await fc.assert(fc.property(fc.array(some, { minLength: 4, maxLength: 24 }), fc.integer({ min: 40, max: 320 }), fc.integer({ min: 13, max: 25 }), fc.integer({ min: 7, max: 16 }), fc.integer({ min: 0, max: 8 }), (things, q, due, day, extra) => {
    const s = planOf(things); s.commit(by, [most('day', day), most('extra', extra)]); const want = [{ id: 'new', name: 'New', minutes: q * 15, due: D(due) }], r = longerDays(W(s), want, undefined, D(due)), usual = look(s, want, undefined, D(due)); if (!r) { assert.ok(!usual.open && !usual.moved.length); return; }
    if ('most' in r) { short++; assert.ok(r.most <= extra * 60 && usual.longest + r.most <= Math.max(day * 60, usual.longest)); return; } way++; assert.ok(r.minutes <= extra * 60 && usual.longest + r.minutes <= day * 60, 'within what they want');
    const a = look(s, want, { more: { ...r, still: true } }, D(due)); assert.equal(a.open, 0); assert.deepEqual(a.moved, []); assert.equal(a.fresh[0].late, undefined); assert.equal(a.free.before, usual.free.before, 'the usual hours are what they were'); const b = r.minutes > 30 ? look(s, want, { more: { minutes: r.minutes - 30, until: D(due), still: true } }, D(due)) : look(s, want, { still: true }, D(due)); assert.ok(b.open > 0, 'half an hour less is not enough'); if (r.until > D(11)) { const c = look(s, want, { more: { minutes: r.minutes, until: addDays(r.until, -1), still: true } }, D(due)); assert.ok(c.open > 0, 'and a day less is not'); }
    for (const d of a.days) { const long = d.after.filter((p) => p.more).reduce((n, p) => n + p.b - p.a, 0); assert.ok(long <= r.minutes, d.day); if (d.day > r.until) assert.equal(long, 0, 'and not a day longer than needed'); }
    const ch = keepAhead(s, by, a), all = s.between(D(11), '2027-03-31').filter((h) => h.act === 'do' && h.state === 'planned' && h.when.start && !['am', 'pm'].includes(h.thing ?? '')).map((h) => [instant(h.when.start!, IST), instant(h.when.start!, IST) + h.when.minutes!] as const).sort((x, y) => x[0] - y[0]); for (let i = 1; i < all.length; i++) assert.ok(all[i][0] >= all[i - 1][1], 'nothing stands on something else'); s.undo(ch.at, by);
  }), { numRuns: RUNS }); assert.ok(way * 12 > RUNS && short * 12 > RUNS, `${way} ways and ${short} too long of ${RUNS}`);
});
