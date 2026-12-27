// The whole table of hours (evals/hours/table.mjs): each hour of the day in the ways it is written and said, in forty languages. What is read is the hour that was meant, or both that it can be, and never another one.
// Here every fifth way is tried, so that it stays quick; the evaluation sets try all of them (issue 72). No native speaker has read the table.
import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error: a plain script, shared with the evaluation
import { all, written } from '../../../evals/hours/table.mjs';
import { clocked } from '../src/clock.ts';
import { dayOf, daySaid, oneDay, rhythmIn } from '../src/days-said.ts';
import { DIGITS } from '../src/digits.ts';
import { hoursSaid } from '../src/dose-alone.ts';
import { hoursIn } from '../src/which.ts';

const READ = 'en hi es pt fr de it te ta kn ml mr bn gu pa or ur nl sv da fi pl cs hu ro ru uk el tr ar fa he id vi fil sw'.split(' ');
type Way = { lang: string; said: string; at: string };
test('each hour of the day, in every way it is said: the hour that was meant or a question, and never another hour', () => {
  const ways = all() as Way[], wrong: string[] = []; let right = 0, tried = 0; assert.ok(ways.length > 23_000);
  for (const [i, x] of ways.entries()) { if (i % 5) continue; tried++; const got = hoursSaid(`${i % 2 ? 'BP tablet ' : ''}${x.lang === 'en' ? 'at ' : ''}${x.said}${i % 2 ? '' : ' BP tablet'}`); if (got.length > 1 || (got.length && !got[0].includes(x.at))) wrong.push(`${x.lang} ${x.said}: ${x.at} was meant, ${JSON.stringify(got)}`); else if (got[0]?.length === 1) right++; }
  assert.deepEqual(wrong, []); assert.ok(right > tried * 0.7, `${right} of ${tried}`);
});
test('letters that come in pieces are read like whole ones: accents, 오전, and ज़ ड़ ढ़ ड় य় ਸ਼ in one sign or in two', () => {
  const ONE = Object.entries({ 'ड\u093c': '\u095c', 'ढ\u093c': '\u095d', 'क\u093c': '\u0958', 'ख\u093c': '\u0959', 'ग\u093c': '\u095a', 'ज\u093c': '\u095b', 'फ\u093c': '\u095e', 'ড\u09bc': '\u09dc', 'ঢ\u09bc': '\u09dd', 'য\u09bc': '\u09df', 'ਸ\u0a3c': '\u0a36', 'ਖ\u0a3c': '\u0a59', 'ਗ\u0a3c': '\u0a5a', 'ਜ\u0a3c': '\u0a5b', 'ਫ\u0a3c': '\u0a5e', 'ਲ\u0a3c': '\u0a33' }), one = (s: string) => ONE.reduce((t, [two, sign]) => t.replaceAll(two, sign), s.normalize('NFC')); let tried = 0;
  for (const [i, x] of (all() as Way[]).entries()) { const was = x.said.normalize('NFC'), forms = [x.said.normalize('NFD'), one(x.said)].filter((s) => s !== was); if (i % 4 || !forms.length) continue; tried++; for (const s of forms) assert.deepEqual(hoursSaid(`BP tablet ${s}`), hoursSaid(`BP tablet ${was}`), x.said); } assert.ok(tried > 500, String(tried));
  // The evening in Punjabi sounds like three in Thai, once both are in Latin letters.
  for (const s of ['ਸ਼ਾਮ 6 ਵਜੇ', 'ਸ਼ਾਮ ਪੌਣੇ ਪੰਜ ਵਜੇ']) for (const form of [s.normalize('NFC'), one(s)]) assert.equal(hoursIn(`Asha, call, ${form}`)[0].length, 1, form);
});
test('am and pm are the last word: no meal, no part of the day, no habit and no neighbour changes them', () => {
  for (const x of (written() as Way[]).filter((x) => x.lang === 'en' && /[ap]\.? ?m\.?$/i.test(x.said))) assert.deepEqual(hoursIn(x.said), [[x.at]], x.said);
  for (let h = 1; h <= 12; h++) for (const [s, add] of [['am', 0], ['pm', 12]] as const) for (const near of ['before breakfast', 'after lunch', 'after dinner', 'at night', 'in the morning', 'in the evening', 'subah', 'raat ko', 'every night', 'nashte ke baad']) for (const part of ['', 'morning', 'afternoon', 'evening', 'night']) {
    const at = `${String(h % 12 + add).padStart(2, '0')}:00`; for (const said of [`${h} ${s} ${near}`, `${near} ${h} ${s}`]) assert.deepEqual(hoursIn(said, part), [[at]], `${said}, with ${part}`);
  }
});
test('half past, a quarter and minutes are never made rounder: what nobody can reckon is no hour at all', () => {
  for (const [said, at] of [['dopahar dhai baje', '14:30'], ['raat sadhe nau baje', '21:30'], ['subah paune das baje', '09:45'], ['um halb drei nachmittags', '14:30'], ["om half drie 's middags", '14:30'], ['a las dos y media de la tarde', '14:30'], ['quarter to twelve at night', '23:45'], ['సాయంత్రం ఆరున్నర గంటలకు', '18:30'], ['0 Uhr 30', '00:30']] as const) assert.deepEqual(hoursIn(said), [[at]], said);
  for (const said of ['alle otto e venti di sera', 'a las ocho y veinte de la noche', 'σήμερα στις 8 και τέταρτο το βράδυ', 'saa nane usiku', 'ከምሽቱ 2 ሰዓት']) assert.deepEqual(hoursIn(said), [], said);
});
test('one part of the day is for all the hours only where it can be, and what is written twice stays the same', () => {
  assert.deepEqual(hoursIn('alle otto e dieci di sera'), [], 'ten past eight, or eight and ten'); assert.deepEqual(hoursSaid('at 6 and 7 in the morning'), [['06:00'], ['07:00']]); assert.deepEqual(hoursIn('6 in the evening and at 7'), [['18:00'], ['07:00', '19:00']]); assert.deepEqual(hoursIn('8 and 2 pm'), [['08:00', '20:00'], ['14:00']]); assert.deepEqual(hoursIn('dopahar 2 baje'), [['14:00']]); assert.deepEqual(hoursIn('12 noon and 12 midnight'), [['12:00'], ['00:00']]);
  for (const x of written() as Way[]) assert.equal(clocked(clocked(x.said)), clocked(x.said), x.said);
});
test('no word for a number is a day of the week, in no language that we read: "सात" is seven and no Saturday', () => {
  const wrong: string[] = []; for (const [code, all] of Object.entries(DIGITS)) { if (!READ.includes(code)) continue; for (const w of all.split(/[|\s]+/)) if (w && dayOf(w)) wrong.push(`${code} ${w}: ${dayOf(w)!.i}`); }
  for (const [code, all] of Object.entries(DIGITS)) for (const w of all.split(/[|\s]+/)) if (w && /[^\p{Script=Latin}\p{M}\p{P}]/u.test(w) && daySaid(`the blue sofa ${w}`)) wrong.push(`${code} ${w} says a day`);
  for (const s of ['gym on sat', 'Sat at 7', 'dinner fri', 'শনিবার জিম', 'सोमवार को जिम']) assert.ok(daySaid(s), s);
  assert.deepEqual(wrong, []); for (const s of ['जिम सात बजे', 'gym sat baje', 'BP की गोली सुबह सात बजे']) { assert.equal(oneDay(s, '2026-12-17'), undefined, s); assert.equal(rhythmIn(s, '2026-12-17'), undefined, s); }
});
