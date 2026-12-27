// A no for another day, "only at night", and a tablet of somebody who was named and not its name (#167, J, K and L). The sentences are the blind reader's of 26 December, word for word; invented people.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { onlyThen } from '../../assistant/src/other-hour.ts';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const at = (day: string, t: string) => Date.parse(`${day}T${t}:00+05:30`), DAY = '2026-12-28', clock = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(0, 16);
const MINE = ['Take Telma every day at 9 am', 'Take Metformin every day at 2 pm and 8 pm'], HERS = ['Give Amma Telma every day at 9 am', 'Give Amma Metformin every day at 8 pm', 'Take Thyronorm every day at 7 am'];
const A = (d: Act['do'], what: string, m: Partial<Act> = {}): Act => ({ do: d, what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
async function life(base: string[], t: string) {
  let now = at('2026-12-27', '12:00'), acts: Act[] | undefined;
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  await e.run({ do: 'ringing', ring: 'yes' }); for (const s of base) { now += 60_000; await e.say(s); await e.idle(); } now = at(DAY, t); e.tick(); await e.idle();
  /** What rings from now until the end of Thursday, without the second ring half an hour later and the reminders of a question. */
  const rings = async (): Promise<string[]> => { const a = await new Promise<{ entries: { at: number; after?: unknown; about?: string }[] }>((y) => { const stop = e.agenda((x) => queueMicrotask(() => { stop(); y(x as never); })); }); return a.entries.filter((x) => !x.after && x.at >= now && x.at < at('2027-01-01', '00:00')).map((x) => clock(x.at)).filter((x) => x.endsWith(':00')).sort(); };
  const say = async (words: string, ...by: Act[]) => { now += 60_000; acts = by.length ? by : undefined; if (by.length) await e.run({ do: 'connect', source: 'model', on: true }); const a = await e.say(words); await e.idle(); acts = undefined; return a; };
  const tap = async (id: string, label: RegExp) => { const v = await e.once('turn', { id }), o = v.question?.options.find((x) => label.test(x.label)); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); await e.idle(); return e.once('turn', { id }); };
  return { say, tap, rings, see: (id: string) => e.once('turn', { id }), stop: () => e.stop() };
}
const labels = (t: { question?: { options: { label: string }[] } }) => t.question?.options.map((o) => o.label) ?? [];

/** Sentence, medicine, what else a reader made of it, the button, the days that are quiet. */
const OTHER_DAY: [string, string, Partial<Act>, Act[], RegExp, string[]][] = [
  ['no metformin tomorrow and wednesday, i have a scan with dye', 'metformin', { until: 'wed' }, [A('event', 'scan with dye', { day: 'wed' })], /Tue 29 Dec to Wed 30 Dec/, ['2026-12-29', '2026-12-30']],
  ['kal telma nahi leni, khali pet test hai', 'telma', {}, [A('event', 'khali pet test', { day: 'tomorrow' })], /Tue 29 Dec/, ['2026-12-29']],
  ['mañana no me toca telma, tengo análisis', 'telma', {}, [A('event', 'análisis', { day: 'tomorrow' })], /29 dic/, ['2026-12-29']],
  ['morgen kein telma, muss nüchtern zur blutabnahme', 'telma', {}, [A('event', 'blutabnahme', { day: 'tomorrow' })], /29\. Dez/, ['2026-12-29']],
  ['morgen kein telma', 'telma', {}, [], /^(?:Ja|Yes)$/, ['2026-12-29']],
  ['mañana sin telma', 'telma', {}, [], /^Sí$/, ['2026-12-29']],
  // What the 06:05 round left open (#167): no comma, two days in other languages, and "kal aur parson".
  ['no metformin tomorrow and wednesday i have a scan', 'metformin', {}, [], /Tue 29 Dec to Wed 30 Dec/, ['2026-12-29', '2026-12-30']],
  ['no metformin tomorrow i have a scan on friday', 'metformin', {}, [], /Tue 29/, ['2026-12-29']],
  ['niente metformin domani e mercoledì, ho un esame', 'metformin', {}, [], /mar 29 dic al mer 30 dic/, ['2026-12-29', '2026-12-30']],
  ['sem metformin amanhã e quarta, tenho um exame', 'metformin', {}, [], /29 de dez\. a qua\., 30/, ['2026-12-29', '2026-12-30']],
  ['kal aur parson metformin nahi leni, test hai', 'metformin', {}, [], /Tue 29 Dec se Wed 30 Dec/, ['2026-12-29', '2026-12-30']],
  ['कल और परसों मेटफॉर्मिन नहीं लेनी', 'metformin', {}, [], /^(?:Haan|Yes)$/, ['2026-12-29', '2026-12-30']],
  ['morgen und mittwoch kein metformin', 'metformin', {}, [], /^(?:Ja|Yes)$/, ['2026-12-29', '2026-12-30']],
  ['mañana y el miércoles sin metformin', 'metformin', {}, [], /^(?:Sí|Yes)$/, ['2026-12-29', '2026-12-30']],
];
test('a tablet that is refused for tomorrow is never offered for today, and one tap makes tomorrow quiet and no other day', async () => {
  for (const [words, what, m, more, button, quiet] of OTHER_DAY) {
    const l = await life(MINE, '18:00'), before = await l.rings(), t = await l.say(words, A('drop', what, { day: 'tomorrow', ...m }), ...more), hour = what === 'telma' ? ['09:00'] : ['14:00', '20:00'];
    assert.deepEqual(await l.rings(), before, `${words}: nothing goes before the tap`); assert.ok(!labels(t).some((x) => /today|aaj|hoy|heute/i.test(x)), `${words}: ${labels(t)}`);
    await l.tap(t.id, button); const gone = quiet.flatMap((d) => hour.map((x) => `${d}T${x}`)); assert.deepEqual(await l.rings(), before.filter((x) => !gone.includes(x)), words); l.stop();
  }
});
test('a day that is only the reason for it does not become the day that is left out', async () => {
  const l = await life(MINE, '08:00'), t = await l.say('skip telma, i have a scan on friday', A('drop', 'telma', { day: 'today' }), A('event', 'scan', { day: 'fri' })); assert.match(labels(t)[0], /today, 09:00/i); assert.ok(!labels(t).some((x) => /Fri/.test(x))); l.stop();
  const m = await life(MINE, '08:00'), u = await m.say('heute morgen kein telma, bin nüchtern', A('drop', 'telma', { day: 'today' })); assert.match(labels(u)[0], /09:00/); m.stop();
});
test('the day of the scan stays out of it, on whichever day it is', async () => { // the day that is only the reason for it, as an independent reader said it
  for (const [words, until, days] of [['no metformin tomorrow and wednesday, tooth extraction on thursday', 'wed', ['2026-12-29', '2026-12-30']], ['no metformin tomorrow, scan on friday', '', ['2026-12-29']]] as [string, string, string[]][]) {
    const l = await life(MINE, '18:00'), before = await l.rings(), t = await l.say(words, A('drop', 'metformin', { day: 'tomorrow', until }), A('event', 'scan', { day: 'fri' })); assert.equal(labels(t).length, 3, `${words}: ${labels(t)}`);
    await l.tap(t.id, /29 Dec/); assert.deepEqual(await l.rings(), before.filter((x) => !days.some((d) => x === `${d}T14:00` || x === `${d}T20:00`)), words); l.stop();
  }
});
test('one tablet is asked about once, however many acts a reader made of its days, and a day that stands on no button is not lost in silence', async () => {
  const two = (a: string, b: string) => [A('drop', 'metformin', { day: a }), A('drop', 'metformin', { day: b })];
  { const l = await life(MINE, '10:00'), t = await l.say('no metformin tomorrow and wednesday, i have a scan', ...two('tomorrow', 'wed')), u = await l.tap(t.id, /for good/); assert.equal(u.question, undefined); assert.ok((await l.rings()).every((x) => x.endsWith('09:00'))); l.stop(); }
  // This afternoon's was not refused, and Thursday stands in another part than Wednesday: what is asked is what was asked before.
  for (const by of [two('today', 'tomorrow'), two('tomorrow', 'today'), two('tomorrow', 'wed').slice(0, 1)]) { const l = await life(MINE, '10:00'), t = await l.say('no metformin tonight and tomorrow, i have a scan', ...by); const v = await l.see(t.id); assert.ok(!labels(v).some((x) => /from Mon 28/.test(x)), String(labels(v))); const w = await l.tap(t.id, /today, 20:00/); assert.ok(!labels(w).some((x) => /from Mon 28/.test(x)), String(labels(w))); assert.ok((await l.rings()).includes('2026-12-28T14:00')); l.stop(); }
  { const l = await life(MINE, '10:00'), t = await l.say('no metformin wednesday, thursday and friday. scan on thursday', ...two('wed', 'thu')), v = await l.see(t.id); assert.ok(!labels(v).some((x) => /off on Wed 30/.test(x)), String(labels(v))); l.stop(); }
});
test('the day of another medicine is never given to this one', async () => {
  for (const words of ['no telma today and no metformin tomorrow, i have a test', 'no metformin tomorrow and no telma today, i have a test', 'no telma today, no metformin tomorrow, i have a test']) {
    const l = await life(MINE, '08:20'), t = await l.say(words, A('drop', 'telma', { day: 'today' }), A('drop', 'metformin', { day: 'tomorrow' })), v = await l.see(t.id); assert.ok(!labels(v).some((x) => /from Mon 28|to Tue 29/.test(x)), `${words}: ${labels(v)}`); l.stop();
  }
});
test('two tablets refused for two days to come: the day of the one is on no button of the other', async () => { // the day of another medicine, where today is not among them
  const l = await life(MINE, '08:20'), t = await l.say('no telma tomorrow and no metformin on thursday, i have a scan', A('drop', 'telma', { day: 'tomorrow' }), A('drop', 'metformin', { day: 'thu' })); let v = await l.see(t.id);
  for (let i = 0; i < 2 && v.question; i++) { const wrong = v.question.text.startsWith('Telma') ? /Thu 31 Dec\. It rings/ : /off on Tue 29/; assert.ok(!labels(v).some((x) => wrong.test(x)), String(labels(v))); v = await l.tap(t.id, /Leave it/); } l.stop();
});
test('what may ring today is asked about first, and the other day after it', async () => {
  const l = await life(MINE, '08:20'), t = await l.say('no telma today, no metformin on wednesday, i have a scan', A('drop', 'telma', { day: 'today' }), A('drop', 'metformin', { day: 'wed' })), v = await l.see(t.id); assert.match(v.question?.text ?? '', /^Telma/);
  const w = await l.tap(t.id, /Leave out today/); assert.match(w.question?.text ?? '', /^Metformin/); assert.match(labels(w)[0], /Wed 30 Dec/); assert.ok(!(await l.rings()).includes('2026-12-28T09:00')); assert.ok((await l.rings()).includes('2026-12-28T14:00')); l.stop();
});
test('"only at night" asks about every other hour of it, whoever read the sentence', async () => {
  const night = A('move', 'metformin', { time: 'night', repeat: 'daily' }), eve = A('move', 'metformin', { time: 'evening', repeat: 'daily' });
  for (const [words, by, taps] of [['metformin sirf raat ko leni hai ab', [night], [/^20:00$/]], ['metformin sirf raat ko leni hai ab', [], [/20:00/]], ['metformin only at night', [night], [/^20:00$/]], ['metformin only at night', [], [/^20:00$/, /^Metformin$/]], ['metformin nur noch abends', [eve], [/^20:00$/]]] as [string, Act[], RegExp[]][]) {
    const l = await life(MINE, '18:00'), before = await l.rings(); let t: { id: string; question?: { text: string; options: { label: string }[] } } = await l.say(words, ...by); for (const x of taps) t = { ...await l.tap(t.id, x), id: t.id } as typeof t;
    assert.match(t.question?.text ?? '', /14:00/, `${words}, ${by.length ? 'read' : 'alone'}`); assert.deepEqual(await l.rings(), before, words);
    await l.tap(t.id, /End it|Band karein|Beenden/i); assert.deepEqual(await l.rings(), before.filter((x) => !x.endsWith('14:00')), words); l.stop();
  }
});
test('"only at 8 pm" with three hours on record: each of the others is asked about', async () => {
  const l = await life(['Take Metformin every day at 7 am and 2 pm and 8 pm'], '18:00'), t = await l.say('metformin only at 8 pm now', A('move', 'metformin', { time: '20:00', repeat: 'daily' })), hours = async () => [...new Set((await l.rings()).map((x) => x.slice(11)))].sort();
  assert.deepEqual(await hours(), ['07:00', '14:00', '20:00']); await l.tap(t.id, /End it/); await l.tap(t.id, /End it/); assert.deepEqual(await hours(), ['20:00']); l.stop();
});
test('"only" is about the hour where it stands beside it, and else about nothing', () => {
  for (const s of ['metformin only at night', 'metformin at 8 pm only', 'sirf raat ko', 'nur noch abends', 'solo por la noche', 'only every evening']) assert.equal(onlyThen(s), true, s);
  for (const s of ['metformin at 8 pm only after food', 'only one metformin at night', 'only 2 tablets at night', 'only with dinner', 'metformin every day at 8 pm', 'I only have metformin at home', 'not only at night, metformin in the afternoon too', 'why does metformin ring only at 8 pm', 'nicht nur abends', 'metformin only at 8 am and 8 pm', 'metformin only morning and night']) assert.equal(onlyThen(s), false, s);
});
test('"skip her night tablet": what rings for her is said, and never that nothing rings', async () => {
  for (const [words, not] of [['amma threw up skip her night tablet', /Thyronorm/], ['skip her tablet tonight', /Thyronorm/], ['skip her night tablet', /Thyronorm/]] as const) { const l = await life(HERS, '09:20'), before = await l.rings(), t = await l.say(words); assert.match(t.line ?? '', /Amma's Metformin rings at 20:00/, words); assert.doesNotMatch(t.line ?? '', not); assert.deepEqual(await l.rings(), before); l.stop(); }
  const l = await life([...HERS, 'Give Kiran Crocin every day at 6 pm'], '09:20'), t = await l.say('skip kirans tablet tonight'); assert.match(t.line ?? '', /Crocin rings at 18:00/); assert.doesNotMatch(t.line ?? '', /Amma/); l.stop();
});

test('two days that nothing joins stay apart, and a morning is no tomorrow', async () => {
  // One of them may be the day of the scan, so both are never offered as one span.
  const l = await life(MINE, '18:00'), t = await l.say('no metformin tomorrow wednesday i have a scan', A('drop', 'metformin', { day: 'tomorrow' })); assert.ok(!labels(t).some((x) => /Tue 29 Dec to Wed 30/.test(x)), `${labels(t)}`); l.stop();
  const g = await life(MINE, '18:00'), q = await g.say('mittwoch morgen und donnerstag kein metformin', A('drop', 'metformin', { day: 'wed' })); assert.ok(!labels(q).concat(q.question?.text ?? '').some((x) => /29/.test(x)), `${labels(q)}`); g.stop();
});
test('a tablet that begins and has its last day is asked with that day, and "stop" takes nothing away', async () => {
  for (const [words, day] of [['start prednisolone 8 am, stop on saturday', 'Sat 2 Jan'], ['take prednisolone at 8 am, stop on 5 january', 'Tue 5 Jan'], ['start prednisolone at 8 am and stop on saturday', 'Sat 2 Jan']] as const) {
    const l = await life(MINE, '18:00'), before = await l.rings(), t = await l.say(words); assert.match(t.question?.text ?? '', new RegExp(`Prednisolone, every day, until ${day}, at 08:00`), words); const open = await l.rings(); assert.deepEqual(before.filter((x) => !open.includes(x)), [], `${words}: nothing that rang goes`);
    await l.tap(t.id, /^Yes$/); assert.deepEqual((await l.rings()).filter((x) => x.endsWith('08:00')), ['2026-12-29T08:00', '2026-12-30T08:00', '2026-12-31T08:00'], words); l.stop();
  }
  // Of another one, or not a stop at all: it is no last day.
  for (const words of ['start prednisolone at 8 am, stop metformin on saturday', 'start prednisolone at 8 am, dont stop on saturday']) { const l = await life(MINE, '18:00'), t = await l.say(words); assert.ok(!/until/.test(t.question?.text ?? ''), `${words}: ${t.question?.text}`); l.stop(); }
});
test('an end that is a number of days is the last day, and one that nobody can place is named and never dropped, nor taken for a refusal', async () => {
  // "Stop after 5 days" ended in "Nothing rings for this" (#167).
  const l = await life(MINE, '18:00'), t = await l.say('take prednisolone at 8 am, stop after 5 days'); assert.match(t.question?.text ?? '', /Prednisolone, every day, until Sat 2 Jan, at 08:00/); l.stop();
  for (const [words, end] of [['start prednisolone at 8 am, stop after 5 tablets', 'stop after 5 tablets'], ['take prednisolone at 8 am, stop when the strip is over', 'stop when the strip is over'], ['take prednisolone at 8 am, stop if my stomach hurts', 'stop if my stomach hurts']] as const) {
    const x = await life(MINE, '18:00'), q = await x.say(words); assert.equal(q.state, 'asking', words); assert.ok(q.question?.text.includes(`I did not understand “${end}”`), `${words}: ${q.question?.text}`); assert.ok(q.question?.text.includes('This does not ring yet'), words); x.stop();
  }
  // Another medicine in that part: it is a stop of that one, and what rings already goes on until somebody says so.
  const o = await life(MINE, '18:00'), before = await o.rings(); const z = await o.say('take prednisolone at 8 am, stop metformin when the strip is over'); assert.ok(!/until/.test(z.question?.text ?? '')); const after = await o.rings(); assert.deepEqual(before.filter((x) => !after.includes(x)), []); o.stop();
});
