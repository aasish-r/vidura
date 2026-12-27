// After any row of stops, pauses, moves and beginnings: the hour that the last line names is the hour that rings next, and no medicine has two rings at one hour (the LEAD's test by dice of 23 December, on V1's four rows).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Day, isDose } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-23' as Day, ms = (at: string, day: string = DAY) => Date.parse(`${day}T${at}:00+05:30`), act = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: 'Metformin', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(at: string) {
  let acts: Act[] = []; const t = { now: ms('05:00', '2026-12-22') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, medicine('Metformin', '20:00'))); t.now = ms(at); e.tick(); await e.run({ do: 'connect', source: 'model', on: true });
  const rings = () => e.store.between(DAY, addDays(DAY, 40)).filter((h) => h.act === 'do' && h.state === 'planned' && isDose(e.store, h)).map((h) => h.when.start!).sort(), ahead = () => rings().filter((x) => ms(x.slice(11), x.slice(0, 10)) > t.now);
  /** The sentence, and "Yes" to whatever it asks, twice at most. */
  const say = async (words: string, yes: boolean, ...by: Act[]) => { acts = by; const { id } = await e.say(words); await e.idle(); let v = await e.once('turn', { id }); for (let i = 0; yes && i < 2 && v.question; i++) { const o = v.question.options.find((x) => /^Yes|^Leave out today|^Stop it for good/.test(x.label)); if (!o) break; await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); v = await e.once('turn', { id }); } return v; };
  return { e, t, rings, ahead, say };
}
const STEPS: [string, Act][] = [
  ['Stop Metformin for five days', act('drop')], ['Stop Metformin for two days', act('drop')], ['Skip Metformin tonight', act('drop', { day: 'today' })], ['Skip Metformin tomorrow', act('drop', { day: 'tomorrow' })], ['Do not stop Metformin', act('drop')],
  ["Move tonight's Metformin to 9 pm", act('move', { day: 'today', time: '21:00' })], ['Move Metformin to 9 pm every day', act('move', { time: '21:00' })], ['Move Metformin to 8 pm every day', act('move', { time: '20:00' })],
  ['Metformin every day at 8 pm for 10 days', act('task', { repeat: 'daily', time: '20:00', until: '2027-01-01' })], ['Metformin every day at 8 pm', act('task', { repeat: 'daily', time: '20:00' })], ['Start Metformin again', act('task', { repeat: 'daily' })], ['Took Metformin', act('log')],
];
const short = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)).replace(',', '');
function holds(l: Awaited<ReturnType<typeof life>>, line: string, row: string): void {
  const all = l.rings(), from = /: off (?:on|from) \w+ (\d+) (Dec|Jan)/.exec(line), gap = from && `${from[2] === 'Dec' ? '2026-12' : '2027-01'}-${from[1].padStart(2, '0')}`, next = l.ahead().find((x) => !gap || x.slice(0, 10) >= gap); assert.equal(new Set(all).size, all.length, `${row}: two rings at one hour, ${all.slice(0, 4)}`);
  const on = /It rings again on (\w+ \d+ \w+)/.exec(line)?.[1]; if (on) { assert.equal(next && short(next.slice(0, 10)), on, `${row}: ${line}`); return; }
  // Tonight's was moved by itself, and then every day's hour: tonight's stays where the person put it, and the line says that beside the hour of every day.
  const tonight = /Today it rings at (\d\d:\d\d)/.exec(line)?.[1]; if (tonight) { assert.equal(next, `${DAY}T${tonight}`, `${row}: ${line}`); return; }
  if (/now today at/.test(line)) assert.equal(next?.slice(0, 10), DAY, `${row}: ${line}`);
  // Without another day in it, a line that names an hour is about the next time that hour comes.
  const clock = /(?:rings at|every day at|is now(?: today at)?) (\d\d:\d\d)|, at (\d\d:\d\d)\./.exec(line), hour = clock?.[1] ?? clock?.[2]; if (!hour || /off/.test(line)) return;
  // Known and left, for the LEAD and V1: today's is marked already, and the medicine is set once more. Whether it then rings today as well is not decided, so both days fit.
  const today = ms(hour) > l.t.now, had = l.e.store.between(DAY, DAY).some((h) => h.state === 'done' && isDose(l.e.store, h)), fits = [...(today ? [DAY] : []), ...(!today || had ? [addDays(DAY, 1)] : [])].map((d) => `${d}T${hour}`); assert.ok(next && fits.includes(next), `${row}: ${line} Next is ${next}, and not ${fits}`);
}
test('the four rows: what is said to ring rings, and one medicine at one hour is one record', async () => {
  const off = async (at = '10:00') => { const l = await life(at); await l.say(...['Stop Metformin for five days', true] as const, act('drop')); assert.equal(l.ahead()[0], '2026-12-28T20:00'); return l; };
  const a = await off(), q = await a.say('Do not stop Metformin', false, act('drop')); assert.equal(q.question?.text, 'Metformin is off now. It rings again on Mon 28 Dec. Shall it start again?'); assert.equal(a.ahead()[0], '2026-12-28T20:00'); a.e.stop();
  const yes = await off(); await yes.say('Do not stop Metformin', true, act('drop')); assert.equal(yes.ahead()[0], `${DAY}T20:00`); yes.e.stop();
  const b = await off(), m = await b.say("Move tonight's Metformin to 9 pm", false, act('move', { day: 'today', time: '21:00' })); assert.match(m.question?.text ?? '', /^Metformin is off now\./); b.e.stop();
  const both = await off(); await both.say("Move tonight's Metformin to 9 pm", true, act('move', { day: 'today', time: '21:00' })); assert.deepEqual(both.ahead().slice(0, 2), [`${DAY}T21:00`, '2026-12-24T20:00'], 'the yes begins it and moves tonight\'s'); both.e.stop();
  const ten = await life('10:00'); await ten.say('Metformin every day at 8 pm for 10 days', true, act('task', { repeat: 'daily', time: '20:00', until: '2027-01-01' })); assert.deepEqual([ten.rings().length, ten.rings().at(-1)], [10, '2027-01-01T20:00']); ten.t.now = ms('20:10'); ten.e.tick(); await ten.say('Took Metformin', true, act('log')); assert.ok(!ten.rings().some((x) => x.startsWith(DAY)), 'one mark closes tonight'); ten.e.stop();
  const set = await off(), s = await set.say('Metformin every day at 8 pm for 10 days', true, act('task', { repeat: 'daily', time: '20:00', until: '2027-01-01' })); assert.doesNotMatch(s.line ?? '', /rings again/); assert.equal(set.ahead()[0], `${DAY}T20:00`); set.e.stop();
  // A course at another hour than the one it rings at: instead, or as well? It was filed as a second one, and nobody was told.
  const nine = await life('10:00'), was = nine.rings(), w = await nine.say('Metformin every day at 9 pm for 10 days', true, act('task', { repeat: 'daily', time: '21:00', until: '2027-01-01' })); assert.deepEqual([w.question?.options.map((o) => o.label), nine.rings()], [['Instead of 20:00', 'As well', 'Leave it'], was]); nine.e.stop();
});
test('one for tonight alone, taken, and said once more: it is the same one, and no second rings', async () => {
  const l = await life('10:00'), by = act('task', { what: 'Crocin tablet', day: 'today', time: '21:00' }), of = () => l.e.store.between(DAY, DAY).filter((h) => isDose(l.e.store, h) && l.e.store.find(h.thing)?.name.startsWith('Crocin')).map((h) => h.state); await l.say('Take a Crocin tablet tonight at 9 pm', true, by); assert.deepEqual(of(), ['planned']);
  l.t.now = ms('20:55'); l.e.tick(); await l.say('Took the Crocin tablet', true, act('log', { what: 'Crocin tablet' })); assert.deepEqual(of(), ['done']); await l.say('Take a Crocin tablet tonight at 9 pm', true, by); assert.deepEqual(of(), ['done']); l.e.stop();
});
test('tonight at nine, at ten, and nine again: it rings at nine, once, as the line says', async () => {
  const l = await life('10:00'), of = () => l.e.store.between(DAY, DAY).filter((h) => l.e.store.find(h.thing)?.name.startsWith('Crocin')).map((h) => `${h.when.start?.slice(11)} ${h.state}`), at = (time: string) => act('task', { what: 'Crocin tablet', day: 'today', time });
  for (const [words, time] of [['Take a Crocin tablet tonight at 9 pm', '21:00'], ['Take a Crocin tablet tonight at 10 pm', '22:00'], ['Take a Crocin tablet tonight at 9 pm', '21:00']]) { const t = await l.say(words, true, at(time)); assert.match(t.line ?? '', new RegExp(time), words); assert.deepEqual(of(), [`${time} planned`], words); } l.e.stop();
});
test('tonight\'s left out, and said again: it rings', async () => {
  const l = await life('10:00'), by = act('task', { what: 'Crocin tablet', day: 'today', time: '21:00' }), of = () => l.e.store.between(DAY, DAY).filter((h) => l.e.store.find(h.thing)?.name.startsWith('Crocin')).map((h) => `${h.when.start?.slice(11)} ${h.state}`);
  await l.say('Take a Crocin tablet tonight at 9 pm', true, by); await l.say('Skip the Crocin tablet tonight', true, act('drop', { what: 'Crocin tablet', day: 'today' })); assert.deepEqual(of(), ['21:00 skipped']); await l.say('Take a Crocin tablet tonight at 9 pm', true, by); assert.deepEqual(of(), ['21:00 planned']); l.e.stop();
});
test('a course said twice is one course, and it rings once', async () => {
  const l = await life('10:00'), by = act('task', { what: 'Crocin tablet', repeat: 'daily', time: '21:00', until: '2026-12-27' }), of = () => l.e.store.between(DAY, '2027-01-05').filter((h) => h.act === 'do' && l.e.store.find(h.thing)?.name.startsWith('Crocin')).map((h) => h.when.start);
  await l.say('Crocin tablet every day at 9 pm until 27 December', true, by); const was = of(); assert.equal(was.length, 5); await l.say('Crocin tablet every day at 9 pm until 27 December', true, by); assert.deepEqual(of(), was); l.e.stop();
});
test('found by dice (seed -210226685): every day goes to eight, tonight stays at nine, and the line says both', async () => {
  const l = await life('10:00'); let line = ''; for (const [words, by] of [['Move Metformin to 9 pm every day', act('move', { time: '21:00' })], ['Stop Metformin for five days', act('drop')], ["Move tonight's Metformin to 9 pm", act('move', { day: 'today', time: '21:00' })], ['Move Metformin to 8 pm every day', act('move', { time: '20:00' })]] as [string, Act][]) line = (await l.say(words, true, by)).line ?? '';
  assert.equal(line, 'Metformin is now 20:00. Today it rings at 21:00.'); assert.deepEqual(l.ahead().slice(0, 2), [`${DAY}T21:00`, '2026-12-24T20:00']); l.e.stop();
});
test('by dice: the hour that the last line names is the one that rings next, and nothing rings twice at one hour', async () => {
  await fc.assert(fc.asyncProperty(fc.constantFrom('10:00', '20:10'), fc.array(fc.tuple(fc.nat(STEPS.length - 1), fc.boolean()), { minLength: 1, maxLength: 5 }), async (at, steps) => {
    const l = await life(at), row: string[] = [at]; try { for (const [i, yes] of steps) { const [words, by] = STEPS[i], v = await l.say(words, yes, by); row.push(`${words}${yes ? ' (yes)' : ''}`); holds(l, v.question ? '' : v.line ?? '', row.join(' > ')); } } finally { l.e.stop(); }
  }), { numRuns: Number(process.env.RUNS ?? 60) });
});
