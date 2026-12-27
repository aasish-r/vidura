// What was different in a week that is over (#187): each line beside its usual, the most unusual first, what fell together and never why. By code on the device; a day nobody measured is no zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Day, type Rec } from '@vidura/core';
import { weeksAsked } from '../../assistant/src/week-asked.ts';
import { far } from '../src/answers/different.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const WEEK = '2026-11-09', NOW = '2026-12-17T16:42', by = 'me', base = { by, via: 'measured' as const };
const line = (id: string, name: string, page: string, unit: string, shape: string, kind: string, more: object = {}): Rec => ({ id, role: 'line', name, ...base, made: '2026-08-01T10:00', page, line: { unit, shape, kind }, ...more }) as Rec;
const LINES: Rec[] = [line('sleep', 'Sleep', 'body', 'min', 'mean', 'body'), line('account', 'Account', 'money', 'INR', 'level', 'account'), line('food', 'Food', 'money', 'INR', 'sum', 'spend')];
const did = (id: string, day: Day, effects: object[], more: object = {}): Rec => ({ id, act: 'do', ...base, state: 'done', text: id, when: { day }, effects, ...more }) as Rec;
const night = (day: Day, n: number): Rec => did(`night@${day}`, day, [{ thing: 'sleep', kind: 'reads', n, unit: 'min' }]);
const paid = (day: Day, n: number, more: object = {}): Rec => did(`paid@${day}${JSON.stringify(more).length}`, day, [{ thing: 'account', kind: 'moves', n: -n * 100, unit: 'INR' }, { thing: 'food', kind: 'moves', n: n * 100, unit: 'INR' }], more);
const days = (mon: Day, n = 7): Day[] => Array.from({ length: n }, (_, i) => addDays(mon, i)), back = (k: number): Day => addDays(WEEK, -7 * k);
const apps = (day: Day, n: number): Rec => ({ id: `apps:${day}:free`, act: 'reading', ...base, state: 'done', when: { day }, effects: [{ thing: 'app:com.x', kind: 'reads', n, unit: 'min' }] }) as Rec;
const said = (id: string, day: Day, text: string, more: object = {}): Rec => ({ id, act: 'said', by, via: 'said', state: 'done', text, when: { day, start: `${day}T10:00` }, effects: [], ...more }) as Rec;
/** Eight weeks of the usual before it: nights of 7h 05m, 7,900 spent a week, and 9h 50m in apps. */
const usual = (weeks = 8): Rec[] => Array.from({ length: weeks }, (_, k) => back(k + 1)).flatMap((m) => [...days(m).map((d) => night(d, 425)), paid(m, 7_900 + (m.endsWith('5') ? 100 : 0)), ...days(m).map((d, i) => apps(d, i ? 84 : 86))]);
const HARD: Rec[] = [...days(WEEK).map((d) => night(d, 350)), paid(WEEK, 11_900), ...days(WEEK).map((d, i) => apps(d, i ? 123 : 122))];
const APP: Rec = { id: 'app:com.x', role: 'service', name: 'Qwortle', ...base, parent: 'apps:takes' } as Rec;
const life = (recs: Rec[], o: { sent?: unknown[] } = {}): Host => { const e = createEngine({ clock: () => Date.parse(`${NOW}:00+05:30`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), ...(o.sent ? { relay: (async (_j: string, b: unknown) => { o.sent!.push(b); return { ok: false }; }) as never } : {}) }); e.change(() => e.store.commit(e.ctx().w.me, recs.map((r) => ({ ...r, by: e.ctx().w.me }) as Rec))); return e; };
/** With the rules about a person's words, which a sentence brings along. */
const card = async (recs: Rec[], day: Day = WEEK) => { const e = life(recs); await e.say('Hello'); await e.idle(); return e.once('different', { day }); };

const bare = ({ days: _, ...v }: Awaited<ReturnType<typeof card>>) => v;
test('the days of a week that is over stand there as strips of their hours, also where nothing stood out, and what nobody knows is empty', async () => {
  const v = await card([...LINES, { ...did('call', addDays(WEEK, 2), []), when: { day: addDays(WEEK, 2), start: `${addDays(WEEK, 2)}T12:00`, minutes: 360 }, via: 'said' } as Rec]);
  assert.deepEqual(v.days!.map((d) => [d.name, d.go, d.parts.map((p) => [p.from, p.to, p.is])]), days(WEEK).map((d, i) => [`${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]} ${9 + i}`, { to: 'day', day: d }, i === 2 ? [[0.5, 0.75, 'told']] : []])); assert.deepEqual(v.rows, []);
});
test('the week beside its usual, the most unusual first, and what fell together', async () => {
  const v = await card([...LINES, APP, ...usual(), ...HARD]);
  assert.deepEqual(v.rows.map((r) => [r.name, r.value, r.usual]).sort(), [['Sleep', '5h 50m', 'usually 7h 05m'], ['Spending', '₹11,900', 'usually ₹7,900'], ['Took your time', '14h 20m', 'usually 9h 50m']]);
  assert.match(v.line!, /^(Short nights|More spending|More time in apps), .+ and .+ fell into one week\.$/); assert.equal(v.foot, 'They fell together. Why, only you know.');
});
test('it never says why: no "because", no odds, no advice, in any week', async () => {
  for (const more of [HARD, HARD.slice(0, 7), HARD.slice(7, 8), HARD.slice(8), [...days(WEEK).map((d) => night(d, 540)), paid(WEEK, 900)]]) { const v = await card([...LINES, APP, ...usual(), ...more]); assert.ok(v.rows.length); assert.doesNotMatch([v.line, v.foot, ...v.rows.flatMap((r) => [r.name, r.value, r.usual])].join(' '), /because|due to|caused?|led to|likely|probab|per ?cent|%|should|try /i); }
});
test('a line that hardly moved is left out, and a week like the others has no card', async () => {
  const v = await card([...LINES, APP, ...usual(), ...days(WEEK).map((d) => night(d, 350)), paid(WEEK, 8_000)]); assert.deepEqual(v.rows.map((r) => r.name), ['Sleep', 'Took your time']); assert.equal(v.rows[1].value, 'no data', 'nobody read the phone that week, and that is no zero');
  assert.equal(v.line, 'The week had shorter nights than usual.'); assert.equal(v.foot, undefined, 'one thing alone does not fall together');
  assert.deepEqual(bare(await card([...LINES, ...usual(), ...days(WEEK).map((d) => night(d, 430)), paid(WEEK, 8_000)])), { rows: [], words: [] });
});
test('the usual is empty with fewer than four weeks behind it, and nothing is called unusual without one', async () => {
  const few = usual(3); assert.deepEqual((await card([...LINES, APP, ...few, ...HARD])).rows, []);
  const nights = usual().filter((r) => r.id.startsWith('night')), v = await card([...LINES, APP, ...nights, ...few.filter((r) => !r.id.startsWith('night')), ...HARD]);
  assert.deepEqual(v.rows.map((r) => [r.name, r.usual]), [['Sleep', 'usually 7h 05m'], ['Spending', undefined], ['Took your time', undefined]]); assert.equal(v.foot, undefined);
  assert.equal((await card([...LINES, ...usual(4).filter((r) => r.id.startsWith('night')), ...days(WEEK).map((d) => night(d, 350))])).rows.length, 1, 'four are enough');
});
test('days that were not measured are no zeros: two nights are no week, and apps are only set beside whole weeks', async () => {
  const v = await card([...LINES, APP, ...usual(), night(WEEK, 200), night(addDays(WEEK, 1), 200), paid(WEEK, 11_900), ...days(WEEK, 6).map((d) => apps(d, 200))]);
  assert.deepEqual(v.rows.map((r) => [r.name, r.value]), [['Spending', '₹11,900'], ['Sleep', 'no data'], ['Took your time', 'no data']]);
});
test('what is paid every month makes no week a special one, and stays in the sum', async () => {
  const rent = { id: 'rent', role: 'rhythm', name: 'Rent', ...base, rule: { freq: 'month', monthDay: 9, from: '2026-01-01' } } as Rec, due = paid(addDays(WEEK, 1), 20_000, { thing: 'rent' });
  assert.deepEqual((await card([...LINES, rent, ...usual(), paid(WEEK, 7_900), due])).rows, []);
  const v = await card([...LINES, rent, ...usual(), paid(WEEK, 11_900), due]); assert.deepEqual(v.rows.filter((r) => r.name === 'Spending').map((r) => r.value), ['₹31,900']);
});
test('at most five rows, and a balance, a dose, a count about the body and what is shared are not among them', async () => {
  const asha = { id: 'asha', role: 'person', name: 'Asha', ...base } as Rec, more = ['Guitar', 'Reading', 'Walking', 'Cooking', 'Garden'].map((n) => line(n, n, 'time', 'min', 'mean', 'time')), odd = [line('blood', 'Nights with blood', 'body', 'count', 'sum', 'body'), line('pill', 'Tablet', 'body', 'dose', 'sum', 'body'), line('kg', 'Weight', 'body', 'g', 'level', 'body'), line('ours', 'Ours', 'time', 'min', 'mean', 'time', { with: 'asha' }), line('screen', 'Screens', 'time', 'min', 'mean', 'time')];
  const all = [...more, ...odd], put = (mon: Day, n: number) => days(mon).flatMap((d) => all.map((l) => did(`${l.id}@${d}`, d, [{ thing: l.id, kind: 'reads', n, unit: (l as { line: { unit: string } }).line.unit }])));
  const recs = [asha, ...LINES, ...all, ...usual(), ...Array.from({ length: 8 }, (_, k) => put(back(k + 1), 30)).flat(), ...put(WEEK, 90), ...HARD.slice(0, 8)];
  const v = await card(recs); assert.equal(v.rows.length, 5); assert.doesNotMatch(JSON.stringify(v.rows), /blood|Tablet|Weight|Ours|Screens/);
  const alone = await card([asha, ...odd, ...Array.from({ length: 8 }, (_, k) => put(back(k + 1), 30)).flat(), ...put(WEEK, 90)].filter((r) => 'role' in r || odd.some((l) => r.id.startsWith(`${l.id}@`)))); assert.deepEqual(alone.rows, []);
});
test('up to two of their own sentences, word for word with the day; never one about danger, a secret, a medicine or of a bad day, and no question', async () => {
  const told = [...LINES, APP, ...usual(), ...HARD], w = (n: number) => addDays(WEEK, n);
  const v = await card([...told, said('a', w(0), 'The rain did not stop.'), said('b', w(2), 'Kiran wants the draft by Friday.'), said('c', w(4), 'What a long walk that was.')]);
  assert.deepEqual(v.words.map((x) => [x.intro, x.text]), [['You wrote on Wednesday:', 'Kiran wants the draft by Friday.'], ['You wrote on Friday:', 'What a long walk that was.']]);
  for (const s of ['My card PIN is 4821', 'I took two Metformin', 'Should I call Kiran?', 'Hello']) assert.deepEqual((await card([...told, said('x', w(3), s)])).words, [], s);
  const dark = await card([...told, said('a', w(0), 'The rain did not stop.'), said('x', w(3), 'I want to die')]); assert.deepEqual([dark.words, dark.line, dark.foot], [[], undefined, undefined], 'a hard week gets its figures and no word more'); assert.equal(dark.rows.length, 3);
});
test('until the rules about their words are here it waits, and says so', async () => {
  const e = life([...LINES, ...usual(), ...HARD]); const v = await e.once('different', { day: WEEK }); if (!e.ctx().telling) assert.deepEqual([bare(v), v.days?.length], [{ rows: [], words: [], waits: true }, 7]);
});
test('a week that is not over has none', async () => { for (const d of ['2026-12-14', '2026-12-17', '2026-12-28']) assert.deepEqual(await card([...LINES, ...usual(), ...HARD], d), { rows: [], words: [] }); });
test('how far: nothing under a tenth of the usual, and what moves a lot anyway has to move more', () => {
  assert.equal(far(109, [100, 100, 100, 100]), 0); assert.ok(far(130, [100, 100, 100, 100]) > 0); assert.equal(far(130, [60, 140, 80, 120, 100]), 0); assert.equal(far(5, [0, 0, 0, 0]), 0);
});

test('a question about a week that is over is answered on the device, with the card and nothing sent', async () => {
  const sent: unknown[] = [], e = life([...LINES, APP, ...usual(), ...HARD], { sent }); await e.run({ do: 'connect', source: 'model', on: true });
  for (const s of ['What was going on in early November?', 'How was November?', 'What was different in the week of 9 November?', 'How was the week of November 11th', 'what stood out in november?']) { const t = await e.say(s); await e.idle(); assert.deepEqual([t.line, t.shows], ['The week of 9 November stands out.', { view: 'different', in: { day: WEEK } }], s); assert.equal(t.change, undefined); }
  assert.deepEqual(sent, []);
});
test('asked about a week with nothing unusual it says so plainly, and too little on record is not the same', async () => {
  const flat = [...LINES, ...Array.from({ length: 13 }, (_, k) => addDays('2026-12-07', -7 * k)).flatMap((m) => days(m).map((d) => night(d, 425)))];
  const a = await life(flat).say('How was last week?'); assert.deepEqual([a.line, a.shows], ['Nothing stood out last week.', undefined]);
  assert.equal((await life(flat).say('What was going on in early November?')).line, 'Nothing stood out in early November.');
  assert.equal((await life([...LINES, night('2026-12-08', 400), night('2026-12-09', 400), night('2026-12-10', 400)]).say('How was last week?')).line, 'There is too little on record from before that to say what is usual.');
  assert.equal((await life([]).say('How was last week?')).line, 'Nothing is on record of last week.');
});
test('from an empty app: what was said week after week is what the card is made of', async () => {
  let now = Date.parse('2026-10-05T20:00:00+05:30'); const e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
  for (let k = 0; k < 6; k++, now += 7 * 86_400_000) { e.tick(); const t = await e.say(k === 5 ? 'Groceries 2600' : 'Groceries 900'); assert.ok(t.change, t.line); await e.idle(); }
  e.tick(); const t = await e.say('How was last week?'); assert.equal(t.line, 'The week of 9 November stands out.'); const v = await e.once('different', t.shows!.in as { day: Day });
  assert.deepEqual(v.rows.map((r) => [r.name, r.value, r.usual]), [['Spending', '₹2,600', 'usually ₹900']]); assert.equal(v.line, 'The week had more spending than usual.');
});
test('which weeks a sentence means, and which sentences mean none', () => {
  const T = '2026-12-17', of = (s: string) => weeksAsked(s, T)?.mondays;
  assert.deepEqual(of('What was going on in early November?'), ['2026-11-02', '2026-11-09']); assert.deepEqual(of('How was last week?'), ['2026-12-07']); assert.deepEqual(of('How was two weeks ago?'), ['2026-11-30']); assert.deepEqual(of('How was the week before last?'), ['2026-11-30']);
  assert.deepEqual(of('How was last month?'), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23']); assert.deepEqual(of('What was going on around 9 November?'), [WEEK]); assert.deepEqual(of('What was different at the end of November?'), ['2026-11-16', '2026-11-23']); assert.deepEqual(of('How was the week of 30 December?'), ['2025-12-29']); assert.equal(of('How was November 2025?')![0], '2025-10-27');
  for (const s of ['How was this week?', 'How was the film?', 'How was my night?', 'How was yesterday?', 'What was going on with Kiran last week?', 'How was the dentist in November?', 'How is November?', 'What is going on next week?', 'How was the week of 31 November?', 'How was 9 November?', 'What did I spend last week?', 'What was my weight in November?', 'How was the week of 15 December?']) assert.equal(of(s), undefined, s);
});
