import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import * as fc from 'fast-check';
import type { Looked, Weighed } from '../src/hands.ts';
import { Mask } from '../src/mask.ts';
import { dayIn, filled, length, moment, plain, putIn, spanIn } from '../src/moments.ts';
import { recall, weigh } from '../src/speak.ts';
import { Engine } from './phone.ts';


const today = '2026-12-17';                                          // a Thursday
test('a day is said the way people say it, from where they stand', () => {
  for (const [at, en] of [['2026-12-17T21:30', 'tonight'], ['2026-12-18T10:00', 'tomorrow morning'], ['2026-12-19T10:00', 'Saturday morning'], ['2026-12-23', 'Wednesday'], ['2026-12-27T13:00', 'Sunday the 27th'], ['2027-02-05', '5 February'],
    ['2026-12-16', 'yesterday'], ['2026-12-11', 'last Friday'], ['2026-12-01', 'the 1st'], ['2026-11-18', '18 November'], ['2026-10-01', 'the start of October'], ['2026-07-04', 'July'], ['2025-07-04', 'July 2025']] as const) assert.equal(moment(at, today).text, en, at);
  for (const [at, en] of [['2026-12-18T00:30', 'tonight'], ['2026-12-17T00:30', 'last night'], ['2026-12-20T00:30', 'Saturday night'], ['2026-12-18T04:00', 'tomorrow morning']] as const) assert.equal(moment(at, today).text, en, at);
  assert.equal(moment('2026-07-04', today, { exact: true }).text, '4 July', 'they asked when'); assert.equal(moment('2027-02-05', today, { country: 'US' }).text, 'February 5');
});
test('within a week there is never a number in a day, and a written date comes back as itself', async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 4000 }), fc.integer({ min: -6, max: 6 }), (from, n) => { const t = addDays('2024-01-01', from); assert.doesNotMatch(moment(addDays(t, n), t).text, /\d/); }));
  await fc.assert(fc.property(fc.integer({ min: 0, max: 4000 }), fc.integer({ min: -170, max: 170 }), (from, n) => { const t = addDays('2024-01-01', from), d = addDays(t, n); assert.equal(dayIn(new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)), t), d); }));
  for (const s of ['', 'soon', '30 February', 'may', '7', '6h 20m', 'Client meeting']) assert.equal(dayIn(s, today), undefined, s);
});
test('what code fills in is said the way people say it', () => {
  assert.equal(filled('two nights', today).text, 'two nights'); assert.equal(length(90), 'an hour and a half'); assert.equal(length(45), '45 minutes');
});
test('several days are one value, so their end alone is never swapped', async () => {
  for (const [s, en] of [['1 to 17 December', 'this month so far'], ['1 to 17 November', '1 to 17 November'], ['1 to 30 November', 'November'], ['between 3 and 9 November', '3 to 9 November'], ['28 November to 3 December', '28 November to 3 December'], ['18 November to today', 'since 18 November'], ['1–9 November', '1 to 9 November'], ['1 to 31 December', 'this month']] as const) assert.equal(filled(s, today).text, en, s);
  assert.equal(filled('1 to 17 November', today, { country: 'US' }).text, 'November 1 to 17'); assert.deepEqual(spanIn('28 December to 3 January', '2027-01-05'), { from: '2026-12-28', to: '2027-01-03' });
  for (const s of ['paid 500 to 5 December', '3 to 5 kg', '10:00 to 11:30', '17 December', '']) assert.equal(spanIn(s, today), undefined, s);
  const go = (line: string, s: string) => putIn(line, { C1: filled(s, today) }); assert.equal(go('Four in {C1}.', '1 to 17 November'), 'Four from 1 to 17 November.'); assert.equal(go('Four from {C1}.', '1 to 17 December'), 'Four this month so far.'); assert.equal(go('Four from {C1}.', '1 to 30 November'), 'Four in November.');
  await fc.assert(fc.property(fc.integer({ min: 0, max: 160 }), fc.integer({ min: 1, max: 80 }), (back, days) => { const from = addDays(today, -back), to = addDays(from, days), w = (d: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)); assert.deepEqual(spanIn(`${w(from)} to ${w(to)}`, today), { from, to }); }));
});
test('the part of a day that was asked about stays with the day', () => {
  for (const [s, en] of [['the evening of 16 December', 'yesterday evening'], ['the night of 16 December', 'last night'], ['the morning of 14 December', 'last Monday morning'], ['the evening of 3 November', 'the evening of 3 November'], ['yesterday evening', 'yesterday evening']]) assert.equal(filled(s, today).text, en, s);
});
test('the small word beside a day is put right by code', () => {
  const at = (d: string) => ({ F1: moment(d, today), F2: plain('₹700') });
  assert.equal(putIn('You said it on {F1}.', at('2026-12-11')), 'You said it last Friday.'); assert.equal(putIn('Six, the last on {F1}.', at('2026-12-11')), 'Six, the last on Friday.'); assert.equal(putIn('It changed on {F1}.', at('2026-07-04')), 'It changed in July.');
  assert.equal(putIn('It moves to {F1}.', at('2026-12-19T10:00')), 'It moves to Saturday morning.'); assert.equal(putIn('{F1} it changed. {F1} again.', at('2026-12-16')), 'Yesterday it changed. Yesterday again.'); assert.equal(putIn('Goa se {F2} par.', at('2026-12-16')), 'Goa se ₹700 par.');
  assert.equal(putIn('Paid by the {F1} statement.', at('2026-12-01')), 'Paid by the 1st statement.'); assert.equal(putIn('Paid before the {F1} statement.', at('2026-12-11')), "Paid before last Friday's statement."); assert.equal(putIn('Paid by the the {F1}.', at('2026-12-01')), 'Paid by the 1st.'); assert.equal(putIn('Nothing since {F1}.', at('2026-12-11')), 'Nothing since last Friday.');
});

// ---- Through the two jobs that speak
const speak = (out: unknown) => { const e = new Engine({ weigh: out, recall: out }), h = e.hands(); return { e, h, mask: new Mask(h.me) }; }, en = { address: 'madam' };
const w: Weighed = { ways: [], facts: [{ id: 'F1', side: 'yes', kind: 'late', text: 'Passport form would be late' }, { id: 'F2', side: 'no', kind: 'without', text: 'The headache clinic, this month' }] };
test('nothing is said to fit when nothing was found that makes it fit', async () => {
  const go = async (line: string) => { const s = speak({ lead: '', costs_yes: ['F1'], costs_no: ['F2'], quote: '', line }); return weigh('should I go?', w, s.h, s.mask, s.h.send, en); };
  assert.match((await go('The visit fits if the form waits.')).why!, /says it fits/); assert.equal((await go('The visit does not fit before the form.')).why, undefined);
  assert.equal((await go('The visit leaves the form late, {address}.')).line, 'The visit leaves the form late.', 'health carries no address, whatever the model wrote');
});
test('a question about the past: dates short, counts in words, their own words untouched', async () => {
  const l: Looked = { found: [{ id: 'a', at: '2026-11-18', from: 'record', text: 'Electricity bill, open, due 21 December' }, { id: 'b', at: '2026-12-11', from: 'said', text: 'Pay it by 21 December.' }], sums: [{ value: '6', kind: 'a count', covers: 'bills since 1 October' }], missing: ['two nights'] };
  const go = async (line: string) => { const s = speak({ line, show: ['R1'], enough: 'yes' }); return { r: await recall('did I pay the bill', l, s.h, s.mask, s.h.send, en), sent: JSON.stringify(s.e.sent[0].input) }; };
  const a = await go('Not yet. It is due on {R1a}. On {R2} you said "Pay it by {R2a}."'); assert.equal(a.r.line, 'Not yet. It is due on Monday. Last Friday you said "Pay it by 21 December."'); assert.match(a.sent, /\{R1a\} is \\"Monday\\", still ahead/);
  assert.equal((await go('It cost 900.')).r.line, 'Six. Bills since the start of October. I do not know about two nights.', 'the first figure, when a line is thrown away');
  assert.equal((await go('{C1} since {C1a}.')).r.line, 'Six since the start of October.');
  for (const [bad, why] of [['It is due on Tuesday.', /a day of its own/], ['You paid it three times.', /a count of its own/]] as const) assert.match((await go(bad)).r.why!, why, bad);
});
test('a name typed in small letters is the person on record, in both jobs', async () => {
  const s = speak({ line: '{R1}, with P1.', show: ['R1'], enough: 'yes' }), l: Looked = { found: [{ id: 'a', at: '2026-12-11', from: 'record', text: 'Lunch with Asha' }], sums: [], missing: [] };
  const r = await recall('when did i last eat with asha', l, s.h, s.mask, s.h.send, en); assert.equal(s.e.sent[0].input.question, 'when did i last eat with P1'); assert.match(s.e.sent[0].input.found!, /Lunch with P1/); assert.equal(r.line, 'Last Friday, with Asha.');
});
test('when somebody has died the model is told, by a word or by who the person is', async () => {
  const s0 = speak({}), mood = async (said: string, people = s0.h.me.people) => { const s = speak({ line: 'x', show: [], enough: 'yes' }), h = { ...s.h, me: { ...s.h.me, people } }; await recall(said, { found: [{ id: 'a', at: '2025-02-01', from: 'said', text: 'We walked home.' }], sums: [], missing: [] }, h, new Mask(h.me), h.send, en); return s.e.sent[0].input.mood; };
  assert.equal(await mood('when was the funeral'), 'grief'); assert.equal(await mood('when did we walk with Noor', [{ id: 'n', name: 'Noor', is: 'late sister' }]), 'grief'); assert.equal(await mood('when did we walk with Noor', [{ id: 'n', name: 'Noor', is: 'sister' }]), '');
});
