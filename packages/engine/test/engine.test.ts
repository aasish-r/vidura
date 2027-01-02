import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoEngine } from '../src/demo.ts';
import type { Out } from '../src/api.ts';
import { createFormat } from '../src/format.ts';

const TODAY = '2026-12-17', settled = () => new Promise<void>((r) => setTimeout(r, 0));

test('format: digits, decimals and dates follow the person, and nothing is rounded in silence', () => {
  const india = createFormat('en-IN'), us = createFormat('en-US'), plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');
  assert.equal(india.money(12_000_000, 'INR'), '₹1,20,000'); assert.equal(us.money(12_000_000, 'INR'), '₹120,000'); assert.equal(plain(createFormat('de-DE').money(12_000_000, 'EUR')), '120.000 €');
  assert.equal(india.money(61_240, 'INR'), '₹612.40'); assert.equal(us.money(1840, 'JPY'), '¥1,840'); assert.equal(plain(us.money(1840, 'KWD')), 'KWD 1.840'); assert.equal(plain(us.money(150_000, 'HUF')), 'HUF 1,500'); assert.equal(india.money(12_000_000, 'INR', { short: true }), '₹1.2L');
  // As the country writes it, whatever English the phone speaks.
  for (const [l, c, out, short] of [['en-ID', 'IDR', 'Rp 2.400.000', 'Rp 2,4M'], ['en-BR', 'BRL', 'R$ 2.400.000', 'R$2.4M'], ['en-IT', 'EUR', '2.400.000 €', '€2.4M'], ['en-FR', 'EUR', '2 400 000 €', '€2.4M'], ['en-KE', 'KES', 'Ksh 2,400,000', 'Ksh 2.4M'], ['en-MX', 'MXN', '$2,400,000', 'MX$2.4M'], ['en-IN', 'INR', '₹24,00,000', '₹24L']]) { assert.equal(plain(createFormat(l).money(240_000_000, c)), out); assert.equal(plain(createFormat(l).money(240_000_000, c, { short: true })), short); }
  assert.deepEqual([440, 60, 45, 0].map(india.minutes), ['7h 20m', '1h', '45m', '0m']); assert.equal(india.amount(64_100, 'g'), '64.1 kg'); assert.equal(india.amount(5200, 'm'), '5.2 km');
  assert.equal(india.day(TODAY, { long: true }), 'Thursday 17 December'); assert.equal(us.day(TODAY, { long: true }), 'Thursday, December 17'); assert.equal(india.day('2026-12-21', { from: TODAY }), 'Mon 21'); assert.equal(india.day('2027-01-02', { from: TODAY }), 'Sat 2 Jan'); assert.equal(india.day(TODAY, { from: TODAY }), 'today');
});
test('the day, as drawn, with the lead\'s corrections', async () => {
  const d = await demoEngine().once('day', { day: TODAY });
  assert.equal(d.line, 'One review stands between you and a free evening, madam.'); assert.deepEqual([d.sleptBefore!.text, d.sleptBefore!.up, d.sleptBefore!.known], ['Slept 7h 20m', 'Up 06:30', true]);
  assert.deepEqual(d.above.map((r) => [r.time?.from, r.name, r.right]), [['07:00', 'Run', '5.2 km'], ['09:30', 'Deep work', '2h 50m'], ['14:00', 'Meetings', '2h 30m']]);
  assert.deepEqual(d.today.map((r) => [r.name, r.right, r.tone]), [['Pay the electricity bill', 'last day', 'attention']]);
  assert.deepEqual(d.below.map((r) => [r.time?.from, r.name]), [['18:00', 'Review: Q4 plan'], ['19:30', 'Dinner'], ['21:00', 'Call Amma'], ['22:30', 'Wind down']]);
  assert.deepEqual(d.sleepAfter, { text: 'Lights out 23:15', note: '7h 30m to 06:45' }); assert.equal(d.rest!.next!.text, '2 placed, 7 without a day');
  for (const r of d.rest!.rows) assert.ok(Math.abs(r.strip.parts.reduce((n, p) => n + p.share, 0) - 1) < 1e-9);
});
test('tasks, a task, and the four pages of Track', async () => {
  const e = demoEngine(), p = await e.once('tasks', {}); assert.deepEqual(p.filters.map((f) => [f.key, f.name, f.count]), [['', 'All', 20], ['tag:work', 'Work', 4], ['goa', 'Goa trip', 3], ['q4', 'Q4 plan', 2], ['bday', "Amma's birthday dinner", 1], ['home', 'Home together', 1], ['tag:medicine', 'Medicine', 1]]); assert.equal(p.line, 'Fifteen of your own, madam.'); assert.deepEqual(p.groups.map((g) => g.name), ['Today', 'Later', 'Comes again', 'Done']); assert.deepEqual(p.groups.flatMap((g) => g.rows).filter((r) => r.tags).map((r) => r.tags), [['Q4 plan', 'Work'], ['Work'], ['Home together'], ['Goa trip'], ['Q4 plan', 'Work'], ...Array(2).fill(["Amma's birthday dinner"]), ['Work'], ...Array(2).fill(['Goa trip']), ['Home together'], ["Amma's birthday dinner"], ['Medicine']]);
  assert.equal((await e.once('tasks', { filter: 'tag:work' })).line, 'Four at work, madam.');
  assert.deepEqual((await e.once('task', { id: 'electricity' })).facts.slice(0, 2).map((f) => f.value), ['₹1,840', 'Today, 17 December']);
  const page = async (x: 'goals' | 'money' | 'body' | 'time') => e.once('track', { page: x }), cards = (t: Out<'track'>) => Object.fromEntries(t.groups.flatMap((g) => g.cards.map((c) => [c.name, c.value])));
  assert.equal((await page('goals')).line, 'All three on course, madam. 10K has the least room.'); assert.equal((await page('body')).line, 'Weight is 1.7 kg lower than in October. Sleep is 25 minutes longer.');
  const money = await page('money'); assert.equal(cards(money).Spending, '₹31,600 in Dec'); assert.equal(money.line, 'December is ₹4,000 over the usual by this day, madam. Shopping accounts for it.');
  const { week } = await e.once('timeWeek', {}); assert.deepEqual(week.kinds.map((k) => [k.label, k.text].filter(Boolean).join(' ')), ['Asleep', 'Exercise, seen 4h', 'Apps that take your time, seen 10h', 'Useful apps, seen 6h', 'Told to me, or in your calendar 32h', 'Work, as you usually do 17h', 'Not known 50h']); assert.equal(week.kinds.reduce((n, k) => n + (k.text ? parseInt(k.text) : 0), 0), 168 - 49, 'the nights have their place and no figure (236)');
});
test('watch draws again only when the answer changed, and undo brings the first answer back', async () => {
  const e = demoEngine(), days: Out<'day'>[] = [], pages: Out<'track'>[] = [];
  e.watch('day', { day: TODAY }, (d) => days.push(d)); const stop = e.watch('track', { page: 'body' }, (t) => pages.push(t)); await settled();
  const done = await e.run({ do: 'tick', id: 'review1', done: true }); assert.ok(done.ok);
  assert.equal(days.length, 2); assert.equal(pages.length, 1, 'a finished review changes nothing about the body'); assert.ok(days[1].above.some((r) => r.name === 'Review: Q4 plan'));
  await e.run({ do: 'undo', change: done.change! }); assert.deepEqual(days[2], days[0]); stop(); e.tick(); assert.equal(days.length, 3);
});
test('a line that keeps the best is never drawn falling, and ends at the figure on its card', async () => {
  const goals = await demoEngine().once('track', { page: 'goals' }), run = goals.groups.flatMap((g) => g.cards).find((c) => c.id === '10k')!, ps = run.drawing!.lived.flat();
  assert.ok(ps.every((p, i) => !i || p.y >= ps[i - 1].y)); assert.equal(`${ps.at(-1)!.value} so far`, run.value); assert.equal(run.drawing!.path![0].y, ps.at(-1)!.y);
});
test('money is written as the country they are in writes it, though the phone was sold with another English', async () => {
  const rows = async (zone: string, locale: string) => (await demoEngine({ zone, locale }).once('task', { id: 'electricity' })).facts[0].value;
  assert.equal(await rows('Asia/Kolkata', 'en-US'), '₹1,840'); assert.equal((await rows('Asia/Jakarta', 'en-US')).replace(/\u00a0/g, ' '), 'Rs 1.840');
});
