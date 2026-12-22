import assert from 'node:assert/strict';
import test from 'node:test';
import * as core from '@vidura/core';
import * as fc from 'fast-check';
import { dayOfText } from '../src/dates.ts';
import { convert, digitsOf, estimate, isCurrency, parseMinor, split } from '../src/money.ts';
import { DE, IN } from '../src/packs/index.ts';
import { figure, foreignIn } from '../src/table.ts';
import { alike, calm, clean } from '../src/text.ts';
import { tableOf } from '../tools/rates.ts';
import { print } from './make/banks.ts';

const NOISE = new Set(IN.noise), UNITS = ['INR', 'JPY', 'KWD', 'EUR', 'HUF', 'CLF', 'USD'];
test('an amount is read from its digits, or refused', () => {
  for (const [s, u, want] of [['1,20,000', 'INR', 12_000_000], ['0.1', 'INR', 10], ['1500', 'JPY', 1500], ['1.234', 'KWD', 1234], ['1,234.50', 'HUF', 123_450], ['12', 'INR', 1200]] as const) assert.equal(parseMinor(s, u), want, s);
  for (const s of ['1.005', '12.500', '1.234,56', '1.230,00', '1,2', '12,34', ',123', '', '.', '5.', '1 2.3.4', '-5', '1e5', '99999999999999999', '１２']) assert.equal(parseMinor(s, 'INR'), null, s);
  assert.equal(parseMinor('1.234,56', 'EUR', ','), 123_456); assert.equal(parseMinor('1,234.56', 'EUR', ','), null); assert.throws(() => digitsOf('ABC')); assert.ok(isCurrency('IQD') && !isCurrency('XAU'));
});
test('print and read come back the same, in every currency and both ways of grouping', async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 1e12 }), fc.constantFrom(...UNITS), fc.constantFrom('in', 'west'), (n, u, style) => assert.equal(parseMinor(print(n, u, style as 'in'), u), n)));
});
test('a split never loses or makes a paisa, and nobody is more than one from fair', async () => {
  assert.deepEqual(split(10_000, [1, 1, 1]), [3334, 3333, 3333]); assert.throws(() => split(100, [0, 0])); assert.throws(() => split(100, []));
  await fc.assert(fc.property(fc.integer({ min: -1e12, max: 1e12 }), fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 1, maxLength: 9 }).filter((w) => w.some((x) => x > 0)), (n, w) => { const out = split(n, w), W = w.reduce((a, b) => a + b, 0); assert.equal(out.reduce((a, b) => a + b, 0), n); out.forEach((x, i) => { assert.ok(Math.abs(x - (n * w[i]) / W) <= 1); if (!w[i]) assert.equal(x, 0); }); }));
});
test('conversion rounds once, half away from zero, and keeps each currency to its own decimals', () => {
  assert.deepEqual(convert({ n: 2000, unit: 'USD' }, 'INR', '92.12'), { n: 184_240, unit: 'INR' }); assert.equal(convert({ n: -1500, unit: 'JPY' }, 'INR', '0.605').n, -90_750); assert.equal(convert({ n: 1, unit: 'INR' }, 'INR', '0.5').n, 1); assert.equal(convert({ n: -1, unit: 'INR' }, 'INR', '0.5').n, -1); assert.equal(convert({ n: 1, unit: 'INR' }, 'INR', '0.49').n, 0);
  assert.throws(() => convert({ n: 1, unit: 'USD' }, 'INR', '1e3')); assert.throws(() => convert({ n: 9e15, unit: 'USD' }, 'INR', '92'));
  const r = { day: '2026-12-17', base: 'EUR', source: 'test', per: { USD: '1.10', INR: '101.2', KWD: '0.33' } }; assert.deepEqual(estimate({ n: 1100, unit: 'USD' }, 'INR', r), { n: 101_200, unit: 'INR' }); assert.equal(estimate({ n: 1000, unit: 'EUR' }, 'KWD', r)!.n, 3300); assert.equal(estimate({ n: 1, unit: 'GBP' }, 'INR', r), undefined);
});
test('a printed figure says which way, or is not a figure', () => {
  for (const [s, n, way] of [['1,840.00', 184_000], ['1,840.00 Dr', 184_000, 'out'], ['1,840.00CR', 184_000, 'in'], ['(500.00)', 50_000, 'out'], ['-500.00', 50_000, 'out'], ['+99.00', 9_900, 'in'], ['₹ 420.00', 42_000], ['Rs. 420', 42_000], ['INR 5.00', 500]] as const) assert.deepEqual(figure(s, 'INR', IN), { n, ...(way ? { way } : {}) }, s);
  for (const s of ['600000000101', '15', '14/12/26', 'USD 20.00', 'x', '1,840.00 yesterday', '12.30.45']) assert.equal(figure(s, 'INR', IN), null, s);
  assert.deepEqual(figure('1.234,56 S', 'EUR', DE), { n: 123_456, way: 'out' }); assert.deepEqual(foreignIn('SAMPLE USD 20.00 CO', 'INR', IN), { n: 2000, unit: 'USD' }); assert.equal(foreignIn('PAID 500 THE 20.00', 'INR', IN), undefined);
});
test('dates: the pack says which comes first, and a day that is not real is refused', () => {
  const us = { order: 'mdy' as const }; assert.equal(dayOfText('03/04/26', IN.dates), '2026-04-03'); assert.equal(dayOfText('03/04/2026', us), '2026-03-04'); assert.equal(dayOfText('2026-12-17', us), '2026-12-17'); assert.equal(dayOfText('17 दिस 2026', IN.dates), '2026-12-17'); assert.equal(dayOfText('3 मई 2026', IN.dates), '2026-05-03'); assert.equal(dayOfText('3. Okt 2026', DE.dates), '2026-10-03');
  for (const s of ['31/02/26', '00/12/26', '13/13/26', 'tomorrow', '17 Foo 2026', '5']) assert.equal(dayOfText(s, IN.dates), null, s); assert.equal(dayOfText('28 Dec', IN.dates, '2027-01-17'), '2026-12-28', 'no year printed: the last one before the paper'); assert.equal(dayOfText('28 Dec', IN.dates), null);
});
test('a stranger\'s text: nothing hidden, nothing that turns the line round, and Hindi whole', () => {
  assert.equal(clean('  PAY\u0000\u0007 ME\u202e gpj.exe\u200b\ufeff\n\tNOW \u{e0041}'), 'PAY ME gpj.exe NOW'); assert.equal(clean('क्\u200dष a\u200db'), 'क्\u200dष ab'); assert.equal([...clean('😀'.repeat(300), 80)].length, 80); assert.ok(clean('\ud800x') === 'x');
  assert.equal(calm('BLUE TOKAI'), 'Blue Tokai'); assert.equal(calm('iKea'), 'iKea'); assert.ok(alike('BLUETOKAI', 'Blue Tokai Coffee', NOISE)); assert.ok(!alike('SAMPLE PAYMENT LTD', 'OTHER PAYMENT LTD', NOISE)); assert.ok(alike('राम किशन', 'राम किशन स्टोर', NOISE));
});
test('the list of currencies here and the table of decimals in core say the same', () => {
  const codes = Array.from({ length: 26 ** 3 }, (_, i) => String.fromCharCode(65 + Math.floor(i / 676), 65 + (Math.floor(i / 26) % 26), 65 + (i % 26))).filter(isCurrency); assert.equal(codes.length, 165);
  for (const c of codes) assert.equal(digitsOf(c), core.digitsOf(c), c);
});
test('the day\'s rates: only real currencies, only fresh ones, and a bad answer is refused', () => {
  const row = (quote: string, rate: unknown, date = '2026-12-21') => ({ date, base: 'EUR', quote, rate }), base = [row('INR', 98.906), row('USD', 1.0707), row('GBP', 0.83743), row('JPY', 173.05)];
  const t = tableOf([...base, row('ADA', 8.1), row('AED', 3.932), row('ZWG', 1, '2026-11-01'), row('KWD', -1), row('IQD', 'x'), row('OMR', 1e-9), row('CHF', 0.9, '2027-01-01')], '2026-12-22'); assert.deepEqual([t.day, Object.keys(t.per)], ['2026-12-21', ['AED', 'GBP', 'INR', 'JPY', 'USD']]);
  assert.deepEqual(estimate({ n: 2_000, unit: 'USD' }, 'INR', t), { n: 184_750, unit: 'INR' });
  for (const bad of [null, {}, [], base.slice(1), base.map((r) => ({ ...r, date: '2026-12-01' }))]) assert.throws(() => tableOf(bad, '2026-12-22'));
});
