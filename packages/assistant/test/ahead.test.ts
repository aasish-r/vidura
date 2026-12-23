// "Remind me an hour before": a length is taken only when every word of it was understood, and nothing takes it back. A wrong one is heard by nobody.
// The words in lengths.json were written by somebody who saw neither the rules nor this file. No native speaker has read them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { aheadIn } from '../src/ahead.ts';
import { fillIndia } from '../src/numbers.ts';

interface Tongue { n: Record<string, string[]>; minute: string[]; minutes: string[]; hour: string[]; hours: string[]; day: string[]; days: string[]; and: string[]; special: [string, number][]; ask: string[]; no: string[]; hazy: string[] }
type Unit = 'minute' | 'minutes' | 'hour' | 'hours' | 'day' | 'days';
const ALL = JSON.parse(readFileSync(new URL('./lengths.json', import.meta.url), 'utf8')) as Record<string, Tongue>;
before(fillIndia);
/** Every length from one minute to two days: in minutes, in hours and minutes, in figures and in words, in every way of asking. */
function* lengths(x: Tongue, code: string): Generator<[string, number]> {
  const pick = (a: string[], i: number) => a[i % a.length], gender = ['es', 'pt', 'it'].includes(code), word = (n: number, i: number, of: 'm' | 'h') => { const w = x.n[n]; return gender ? of === 'h' ? w.at(-1)! : w[0] : pick(w, i); };
  for (let m = 1; m <= 2880; m++) {
    const h = Math.floor(m / 60), r = m % 60, unit = (n: number, a: 'minute' | 'hour' | 'day') => pick(x[(n === 1 ? a : `${a}s`) as Unit], m), and = pick(x.and, m), forms = [`${m} ${unit(m, 'minute')}`];
    if (h) forms.push([`${h} ${unit(h, 'hour')}`, ...(r ? [`${r} ${unit(r, 'minute')}`] : [])].join(and ? ` ${and} ` : ' '), [`${word(h, m, 'h')} ${unit(h, 'hour')}`, ...(r ? [`${word(r, m, 'm')} ${unit(r, 'minute')}`] : [])].join(` ${x.and.find(Boolean)} `)); else forms.push(`${word(m, m, 'm')} ${unit(m, 'minute')}`);
    if (m % 1440 === 0) forms.push(`${m / 1440} ${unit(m / 1440, 'day')}`);
    for (const [i, f] of forms.entries()) yield [pick(x.ask, m + i).replace('{len}', f), m];
  }
  for (const [f, m] of x.special) for (const a of x.ask) yield [a.replace('{len}', f), m];
}
// What our table of Hindi numbers does not know in that spelling is asked about. Never less than this may be read.
const READ: Record<string, number> = { hi: 0.85, hi_deva: 0.9 };
for (const [code, x] of Object.entries(ALL)) test(`the dice, ${code}: every length from a minute to two days is read as what it is, or not at all`, () => {
  let read = 0, all = 0; const wrong: string[] = []; for (const [said, m] of lengths(x, code)) { all++; const got = aheadIn(said)?.minutes; if (got === m) read++; else if (got !== undefined) wrong.push(`${said}: ${got}, not ${m}`); }
  assert.deepEqual(wrong, []); assert.ok(all > 8000 && read / all >= (READ[code] ?? 0.995), `${read} of ${all}`);
});
test('a "not" and a vague or double length are never taken for one, and are named, in every language', () => {
  for (const [code, x] of Object.entries(ALL)) for (const said of [...x.no, ...x.hazy]) { const a = aheadIn(said); assert.ok(a, `${code}: ${said}`); assert.equal(a.minutes, undefined, `${code}: ${said}`); assert.ok(a.words.length > 5 && a.rest.length > 10 && !(a.rest + a.words).includes(String.fromCharCode(1)), `${a.words} | ${a.rest}`); }
});
test('the finds of the reader, and what stands beside a length', () => {
  const D = 'Dentist on Friday at 5 pm, '; for (const [len, m] of [['an hour and 30 minutes', 90], ['1 hour 30 minutes', 90], ['one and a half hours', 90], ['an hour and a half', 90], ['twenty five minutes', 25], ['quarter of an hour', 15], ['1 1/2 hours', 90], ['1h30', 90], ['90m', 90], ['two hours and three quarters', 165], ['one hr. and thirty minutes', 90]] as const) assert.equal(aheadIn(`${D}remind me ${len} before`)?.minutes, m, len);
  for (const len of ['0 minutes', '-5 minutes', 'an hour and an hour', 'thirty minutes and an hour', 'ten to fifteen minutes', '10, 15 minutes', '1-2 hours', 'an hour, maybe two', 'an hour, thirty minutes', 'maybe, an hour', 'half', 'minutes', 'two', '90 days', 'eleventy minutes']) assert.equal(aheadIn(`${D}remind me ${len} before`)?.minutes, undefined, len);
  for (const len of ['10, 15 minutes', 'an hour, thirty minutes']) assert.equal(aheadIn(`${D}${len} before remind me`)?.minutes, undefined, len);
  for (const [said, rest] of [[`${D}remind me an hour before`, 'Dentist on Friday at 5 pm'], ['Remind me an hour before the dentist on Friday at 5 pm', 'dentist on Friday at 5 pm'], ['Can you remind me an hour before my dentist appointment on Friday at 5 pm?', 'dentist appointment on Friday at 5 pm'], ['Dentista na sexta às 17h30, me lembre uma hora antes', 'Dentista na sexta às 17h30'], ['Move the dentist to Saturday at 11 and remind me an hour before', 'Move the dentist to Saturday at 11'], ['remind me an hour before', '']] as const) assert.deepEqual([aheadIn(said)?.rest, aheadIn(said)?.minutes], [rest, 60], said);
});
test('with a medicine or a meal nothing is read, and what only says when is left alone', () => {
  const mine = [{ id: 'r', name: 'Zyloric' }]; for (const said of ['Metformin every day at 8 am, remind me an hour before', 'Remind me 30 minutes before breakfast to take Metformin', 'My tablet at 8 am, remind me an hour before', 'BP tablet kal 9 baje, ek ghanta pehle yaad dilana', 'Zyloric at 8 am, remind me an hour before', 'Take the syrup at 9, remind me 10 minutes before', 'Remind me to push the code fix before standup tomorrow', 'Remind me to finish the Python assignment before the lab on Tuesday', 'Remind me to pay the 2 bills before Friday', 'I got there an hour before', 'Dentist on Friday at 5 pm']) assert.equal(aheadIn(said, mine), undefined, said);
  assert.equal(aheadIn('Remind me to call Asha an hour before the dentist on Friday at 5 pm')?.own, true, 'something to do by itself');
});
