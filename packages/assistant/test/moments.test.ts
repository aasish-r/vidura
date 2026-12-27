import './many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { addDays } from '@vidura/core';
import { dayIn, filled, gap, length, moment, plain, putIn, spanIn } from '../src/moments.ts';
import { voiceFor } from '../src/lines.ts';
import { foreign } from '../src/tongues.ts';
import type { Looked, Weighed } from '../src/hands.ts';
import { Mask } from '../src/mask.ts';
import { recall, weigh } from '../src/speak.ts';
import { Engine } from './phone.ts';
import { setFive } from '../src/abroad.ts';
import { FIVE } from '../src/five.ts';
import { RINGS } from '../src/rings-in-five.ts';

setFive(FIVE, RINGS);   // these tests weigh without a turn, and a turn is what fetches them

const today = '2026-12-17';                                          // a Thursday
test('a day is said the way people say it, from where they stand', () => {
  for (const [at, en, hi] of [['2026-12-17T21:30', 'tonight', 'aaj raat'], ['2026-12-18T10:00', 'tomorrow morning', 'kal subah'], ['2026-12-19T10:00', 'Saturday morning', 'Saturday subah'], ['2026-12-23', 'Wednesday', 'Wednesday'], ['2026-12-27T13:00', 'Sunday the 27th', 'Sunday, 27 tareekh'], ['2027-02-05', '5 February', '5 February'],
    ['2026-12-16', 'yesterday', 'kal'], ['2026-12-11', 'last Friday', 'pichhle Friday'], ['2026-12-01', 'the 1st', '1 tareekh'], ['2026-11-18', '18 November', '18 November'], ['2026-10-01', 'the start of October', 'October ki shuruaat'], ['2026-07-04', 'July', 'July'], ['2025-07-04', 'July 2025', 'July 2025']] as const) {
    assert.equal(moment(at, today).text, en, at); assert.equal(moment(at, today, { lang: 'hi' }).text, hi, at);
  }
  for (const [at, en] of [['2026-12-18T00:30', 'tonight'], ['2026-12-17T00:30', 'last night'], ['2026-12-20T00:30', 'Saturday night'], ['2026-12-18T04:00', 'tomorrow morning']] as const) assert.equal(moment(at, today).text, en, at);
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
test('several days are one value, so their end alone is never swapped', async () => {
  for (const [s, en, hi] of [['1 to 17 December', 'this month so far', 'is mahine ab tak'], ['1 to 17 November', '1 to 17 November', '1 se 17 November tak'], ['1 to 30 November', 'November', 'November'], ['between 3 and 9 November', '3 to 9 November', '3 se 9 November tak'], ['28 November to 3 December', '28 November to 3 December', '28 November se 3 December tak'], ['18 November to today', 'since 18 November', '18 November se ab tak'], ['1–9 November', '1 to 9 November', '1 se 9 November tak'], ['1 to 31 December', 'this month', 'is mahine']] as const) {
    assert.equal(filled(s, today).text, en, s); assert.equal(filled(s, today, { lang: 'hi' }).text, hi, s);
  }
  assert.equal(filled('1 to 17 November', today, { country: 'US' }).text, 'November 1 to 17'); assert.deepEqual(spanIn('28 December to 3 January', '2027-01-05'), { from: '2026-12-28', to: '2027-01-03' });
  for (const s of ['paid 500 to 5 December', '3 to 5 kg', '10:00 to 11:30', '17 December', '']) assert.equal(spanIn(s, today), undefined, s);
  const go = (line: string, s: string) => putIn(line, { C1: filled(s, today) }); assert.equal(go('Four in {C1}.', '1 to 17 November'), 'Four from 1 to 17 November.'); assert.equal(go('Four from {C1}.', '1 to 17 December'), 'Four this month so far.'); assert.equal(go('Four from {C1}.', '1 to 30 November'), 'Four in November.');
  await fc.assert(fc.property(fc.integer({ min: 0, max: 160 }), fc.integer({ min: 1, max: 80 }), (back, days) => { const from = addDays(today, -back), to = addDays(from, days), w = (d: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)); assert.deepEqual(spanIn(`${w(from)} to ${w(to)}`, today), { from, to }); }));
});
test('the part of a day that was asked about stays with the day', () => {
  for (const [s, en] of [['the evening of 16 December', 'yesterday evening'], ['the night of 16 December', 'last night'], ['the morning of 14 December', 'last Monday morning'], ['the evening of 3 November', 'the evening of 3 November'], ['yesterday evening', 'yesterday evening']]) assert.equal(filled(s, today).text, en, s);
  assert.equal(filled('the evening of 16 December', today, { lang: 'hi' }).text, 'kal shaam');
});
test('in any other language code writes the platform\'s own form, or plain digits, and never English', () => {
  const es = { lang: 'es' }, at = (s: string, lang: string) => filled(s, today, { lang }).text;
  assert.equal(moment('2026-12-18T00:30', today, es).text, moment('2026-12-17T22:00', today, es).text, 'half past midnight is of this night');
  assert.equal(moment('2026-12-16', today, es).text, 'ayer'); assert.match(moment('2026-12-19T10:00', today, es).text, /^sábado por la mañana$/); assert.equal(moment('2026-07-04', today, es).text, '4 de julio', 'the day is never dropped'); assert.match(moment('2026-07-04', today, { lang: 'xx' }).text, /^0?4\/0?7$/);
  assert.equal(length(120, 'pt'), '2 horas'); assert.equal(length(90, 'xx'), '1 h 30 min'); assert.equal(at('6h 20m', 'xx'), '6 h 20 min'); assert.match(at('1 to 17 November', 'pt'), /^1\s?–\s?17 de novembro$/);
  assert.deepEqual(filled('two nights', today, es), { text: '2', as: 'plain', of: 'nights' }); assert.deepEqual(filled('most of the week', today, es), { text: '', as: 'plain', of: 'most of the week' });
  for (const lang of ['es', 'pt', 'fr', 'de', 'it', 'sw', 'id', 'xx']) for (const s of ['yesterday', '19 December', '4 July', '1 to 17 December', '6h 20m', 'three days', 'this week', 'the evening of 16 December']) assert.doesNotMatch(at(s, lang), /\b(yesterday|days?|the|to|evening|this|week|July|hours?)\b/, `${lang} ${s}`);
});
test('the language of a sentence', () => {
  for (const [s, code] of [['¿voy al cine mañana?', 'es'], ['quanto paguei de luz em novembro', 'pt'], ['combien de fois ai-je nagé', 'fr'], ['wann war ich beim Zahnarzt', 'de'], ['nililipa lini kodi ya nyumba', 'sw'], ['enna pannanum naalaikku', 'ta'], ['எவ்வளவு செலவு', 'ta'], ['how much did I pay José', undefined], ['dawai le li', undefined], ['kal kitna kharch hua', undefined], ['कल क्या है', undefined], ['Lunch 400', undefined]] as const) assert.equal(foreign(s), code, s);
  assert.deepEqual(voiceFor('madam', 'kal kitna kharch hua'), { address: 'madam', lang: 'hi' }); assert.deepEqual(voiceFor('madam', '¿voy al cine mañana?'), { address: 'madam', lang: 'en', other: 'es' });
});
test('the small word beside a day is put right by code', () => {
  const at = (d: string, lang?: 'hi') => ({ F1: moment(d, today, { lang }), F2: plain('₹700') });
  assert.equal(putIn('You said it on {F1}.', at('2026-12-11')), 'You said it last Friday.'); assert.equal(putIn('Six, the last on {F1}.', at('2026-12-11')), 'Six, the last on Friday.'); assert.equal(putIn('It changed on {F1}.', at('2026-07-04')), 'It changed in July.');
  assert.equal(putIn('It moves to {F1}.', at('2026-12-19T10:00')), 'It moves to Saturday morning.'); assert.equal(putIn('{F1} it changed. {F1} again.', at('2026-12-16')), 'Yesterday it changed. Yesterday again.'); assert.equal(putIn('Goa se {F2} par.', at('2026-12-16')), 'Goa se ₹700 par.');
  assert.equal(putIn('Paid by the {F1} statement.', at('2026-12-01')), 'Paid by the 1st statement.'); assert.equal(putIn('Paid before the {F1} statement.', at('2026-12-11')), "Paid before last Friday's statement."); assert.equal(putIn('Paid by the the {F1}.', at('2026-12-01')), 'Paid by the 1st.'); assert.equal(putIn('Nothing since {F1}.', at('2026-12-11')), 'Nothing since last Friday.');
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
  assert.equal((await go('It cost 900.')).r.line, 'Six. Bills since the start of October. I do not know about two nights.', 'the first figure, when a line is thrown away');
  assert.equal((await go('{C1} since {C1a}.')).r.line, 'Six since the start of October.'); assert.equal((await go('{C1} baar. {M1} ka kuch likha nahi hai.', hi)).r.line, 'Chhe baar. Do raaton ka kuch likha nahi hai.');
  for (const [bad, why] of [['It is due on Tuesday.', /a day of its own/], ['You paid it three times.', /a count of its own/]] as const) assert.match((await go(bad)).r.why!, why, bad);
});
test('a name typed in small letters is the person on record, in both jobs', async () => {
  const s = speak({ line: '{R1}, with P1.', show: ['R1'], enough: 'yes' }), l: Looked = { found: [{ id: 'a', at: '2026-12-11', from: 'record', text: 'Lunch with Asha' }], sums: [], missing: [] };
  const r = await recall('when did i last eat with asha', l, s.h, s.mask, s.h.send, en); assert.equal(s.e.sent[0].input.question, 'when did i last eat with P1'); assert.match(s.e.sent[0].input.found!, /Lunch with P1/); assert.equal(r.line, 'Last Friday, with Asha.');
});
test('a line in Spanish holds nothing in English, and one that fails leaves the figure alone', async () => {
  const v = voiceFor('madam', '¿cuántas veces nadé en noviembre?'), l: Looked = { found: [], sums: [{ value: '4', kind: 'a count', covers: 'swims, 1 to 30 November' }], missing: ['two days'] };
  const go = async (line: string) => { const s = speak({ line, show: [], enough: 'yes' }); return { r: await recall('¿cuántas veces nadé en noviembre?', l, s.h, s.mask, s.h.send, v), sent: s.e.sent[0].input }; };
  const a = await go('{C1} veces en noviembre. Faltan {M1} días.'); assert.equal(a.r.line, '4 veces en noviembre. Faltan 2 días.'); assert.equal(a.sent.lang, 'Spanish (tú)');
  const b = await go('Cinco veces en noviembre.'); assert.match(b.r.why!, /a count of its own/); assert.equal(b.r.line, '4. De 2 días no sé nada.');
});
test('when somebody has died the model is told, by a word or by who the person is', async () => {
  const s0 = speak({}), mood = async (said: string, people = s0.h.me.people) => { const s = speak({ line: 'x', show: [], enough: 'yes' }), h = { ...s.h, me: { ...s.h.me, people } }; await recall(said, { found: [{ id: 'a', at: '2025-02-01', from: 'said', text: 'We walked home.' }], sums: [], missing: [] }, h, new Mask(h.me), h.send, en); return s.e.sent[0].input.mood; };
  assert.equal(await mood('when was the funeral'), 'grief'); assert.equal(await mood('when did we walk with Noor', [{ id: 'n', name: 'Noor', is: 'late sister' }]), 'grief'); assert.equal(await mood('when did we walk with Noor', [{ id: 'n', name: 'Noor', is: 'sister' }]), '');
});
