import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { addDays } from '@vidura/core';
import { dayIn, filled, gap, length, moment, plain, putIn } from '../src/moments.ts';
import type { Looked, Weighed } from '../src/hands.ts';
import { Mask } from '../src/mask.ts';
import { recall, weigh } from '../src/speak.ts';
import { Engine } from './phone.ts';

const today = '2026-12-17';                                          // a Thursday
test('a day is said the way people say it, from where they stand', () => {
  for (const [at, en, hi] of [['2026-12-17T21:30', 'tonight', 'aaj raat'], ['2026-12-18T10:00', 'tomorrow morning', 'kal subah'], ['2026-12-19T10:00', 'Saturday morning', 'Saturday subah'], ['2026-12-23', 'Wednesday', 'Wednesday'], ['2026-12-27T13:00', 'Sunday the 27th', 'Sunday, 27 tareekh'], ['2027-02-05', '5 February', '5 February'],
    ['2026-12-16', 'yesterday', 'kal'], ['2026-12-11', 'last Friday', 'pichhle Friday'], ['2026-12-01', 'the 1st', '1 tareekh'], ['2026-11-18', '18 November', '18 November'], ['2026-10-01', 'the start of October', 'October ki shuruaat'], ['2026-07-04', 'July', 'July'], ['2025-07-04', 'July 2025', 'July 2025']] as const) {
    assert.equal(moment(at, today).text, en, at); assert.equal(moment(at, today, { lang: 'hi' }).text, hi, at);
  }
  assert.equal(moment('2026-07-04', today, { exact: true }).text, '4 July', 'they asked when'); assert.equal(moment('2027-02-05', today, { country: 'US' }).text, 'February 5');
});
test('within a week there is never a number in a day, and a written date comes back as itself', async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 4000 }), fc.integer({ min: -6, max: 6 }), fc.constantFrom('en' as const, 'hi' as const), (from, n, lang) => { const t = addDays('2024-01-01', from); assert.doesNotMatch(moment(addDays(t, n), t, { lang }).text, /\d/); }));
  await fc.assert(fc.property(fc.integer({ min: 0, max: 4000 }), fc.integer({ min: -170, max: 170 }), (from, n) => { const t = addDays('2024-01-01', from), d = addDays(t, n); assert.equal(dayIn(new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)), t), d); }));
  for (const s of ['', 'soon', '30 February', 'may', '7', '6h 20m', 'Client meeting']) assert.equal(dayIn(s, today), undefined, s);
});
test('what code fills in follows the language of the sentence', () => {
  for (const [s, hi] of [['two nights', 'do raaton'], ['nine days in October', 'October ke nau dinon'], ['one day', 'ek din'], ['yesterday', 'kal'], ['11 December', 'pichhle Friday'], ['6h 20m', 'chhe ghante 20 minute'], ['₹700', '₹700'], ['138/88', '138/88']]) assert.equal(filled(s, today, { lang: 'hi' }).text, hi, s);
  assert.equal(filled('two nights', today).text, 'two nights'); assert.equal(gap('most of the week', today, { lang: 'hi' }).text, 'kuch dinon', 'what cannot be said in Hindi is said more loosely, not in English');
  assert.equal(length(90), 'an hour and a half'); assert.equal(length(90, 'hi'), 'dedh ghanta'); assert.equal(length(45), '45 minutes'); assert.equal(length(45, 'hi'), '45 minute');
});
test('the small word beside a day is put right by code', () => {
  const at = (d: string, lang?: 'hi') => ({ F1: moment(d, today, { lang }), F2: plain('₹700') });
  assert.equal(putIn('You said it on {F1}.', at('2026-12-11')), 'You said it last Friday.'); assert.equal(putIn('Six, the last on {F1}.', at('2026-12-11')), 'Six, the last on Friday.'); assert.equal(putIn('It changed on {F1}.', at('2026-07-04')), 'It changed in July.');
  assert.equal(putIn('It moves to {F1}.', at('2026-12-19T10:00')), 'It moves to Saturday morning.'); assert.equal(putIn('{F1} it changed. {F1} again.', at('2026-12-16')), 'Yesterday it changed. Yesterday again.'); assert.equal(putIn('Goa se {F2} par.', at('2026-12-16')), 'Goa se ₹700 par.');
  assert.equal(putIn('Review {F1} ko hoga.', at('2026-12-18T10:00', 'hi')), 'Review kal subah hoga.'); assert.equal(putIn('Review {F1} par hoga.', at('2026-12-19T10:00', 'hi')), 'Review Saturday subah ko hoga.'); assert.equal(putIn('{F1} ko badla.', at('2026-07-04', 'hi')), 'July mein badla.');
});

// ---- Through the two jobs that speak
const speak = (out: unknown) => { const e = new Engine({ weigh: out, recall: out }), h = e.hands(); return { e, h, mask: new Mask(h.me) }; }, en = { address: 'madam', lang: 'en' as const }, hi = { address: 'madam', lang: 'hi' as const };
const w: Weighed = { ways: [], facts: [{ id: 'F1', side: 'yes', kind: 'late', text: 'Passport form would be late' }, { id: 'F2', side: 'no', kind: 'without', text: 'The headache clinic, this month' }] };
test('nothing is said to fit when nothing was found that makes it fit', async () => {
  const go = async (line: string) => { const s = speak({ lead: '', costs_yes: ['F1'], costs_no: ['F2'], quote: '', line }); return weigh('should I go?', w, s.h, s.mask, s.h.send, en); };
  assert.match((await go('The visit fits if the form waits.')).why!, /says it fits/); assert.equal((await go('The visit does not fit before the form.')).why, undefined);
  assert.equal((await go('The visit leaves the form late, {address}.')).line, 'The visit leaves the form late.', 'health carries no address, whatever the model wrote');
});
test('a question about the past: dates short, counts in words, their own words untouched', async () => {
  const l: Looked = { found: [{ id: 'a', at: '2026-11-18', from: 'record', text: 'Electricity bill, open, due 21 December' }, { id: 'b', at: '2026-12-11', from: 'said', text: 'Pay it by 21 December.' }], sums: [{ value: '6', kind: 'a count', covers: 'bills since 1 October' }], missing: ['two nights'] };
  const go = async (line: string, v: typeof en | typeof hi = en) => { const s = speak({ line, show: ['R1'], enough: 'yes' }); return { r: await recall('did I pay the bill', l, s.h, s.mask, s.h.send, v), sent: JSON.stringify(s.e.sent[0].input) }; };
  const a = await go('Not yet. It is due on {R1a}. On {R2} you said "Pay it by {R2a}."'); assert.equal(a.r.line, 'Not yet. It is due on Monday. Last Friday you said "Pay it by 21 December."'); assert.match(a.sent, /\{R1a\} is \\"Monday\\", still ahead/);
  assert.equal((await go('{C1} since {C1a}.')).r.line, 'Six since the start of October.'); assert.equal((await go('{C1} baar. {M1} ka kuch likha nahi hai.', hi)).r.line, 'Chhe baar. Do raaton ka kuch likha nahi hai.');
  for (const [bad, why] of [['It is due on Tuesday.', /a day of its own/], ['You paid it three times.', /a count of its own/]] as const) assert.match((await go(bad)).r.why!, why, bad);
});
