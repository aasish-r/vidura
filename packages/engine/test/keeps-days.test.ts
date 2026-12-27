// A medicine that rings on some days only, or until a day, and a new hour for it (#95, proposal 044). Where nobody said how often, an hour changes the hour and nothing else: a weekly medicine that rings every day can kill.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose } from '@vidura/core';
import { everyDaySaid } from '../../assistant/src/keeps-days.ts';
import { createEngine } from '../src/host.ts';
import { rings, yes } from './medicines.ts';

// 22 December 2026 is a Tuesday.
const NOW = '2026-12-22T10:00', ms = (at: string) => Date.parse(`${at}:00+05:30`), A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life() {
  let acts: Act[] | undefined; const t = { now: ms(NOW) }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; await e.run({ do: 'connect', source: 'model', on: !!by.length }); const r = await e.say(words); return e.once('turn', { id: r.id }); };
  const tap = async (id: string, label: string | RegExp) => { const v = await e.once('turn', { id }), o = v.question?.options.find((x) => (typeof label === 'string' ? x.label === label : label.test(x.label))); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}: ${v.line}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  /** The rules of its medicines, without their first day, and the days on which it rings. */
  const rules = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && isDose(e.store, x)).map((x) => { const { from: _, minutes: __, ...r } = x.rule!; return r; }).sort((a, b) => (a.at! < b.at! ? -1 : 1));
  return { e, say, tap, rules, set: async (words: string) => { const x = await say(words); await yes(e, x); assert.equal(rules().length, 1, words); return rules()[0]; }, to: (x: string) => { t.now = ms(x); }, days: async () => [...new Set((await rings(e)).map((x) => new Date(x.at + 19_800_000).toISOString().slice(0, 16)))].sort() };
}
const SOME = ['Take Methotrexate every Sunday at 8 pm', 'Take Methotrexate once a week at 8 pm', 'Take Methotrexate every Monday and Thursday at 8 pm', 'Take Methotrexate every 2 weeks at 8 pm', 'Take Methotrexate every month at 8 pm', 'Take Methotrexate every other day at 8 pm', 'Take Methotrexate at 8 pm for 5 days'];
const T = (time: string, repeat: Act['repeat'] = 'daily') => A('task', { what: 'Methotrexate', time, repeat });
/** What is said, and the hour it names. */
const SAID: [string, string, ...Act[]][] = [
  ['Take Methotrexate at 9 pm', '21:00'], ['Methotrexate at 9 pm', '21:00'], ['Remind me to take Methotrexate at 9 pm', '21:00'], ['Take Methotrexate at 7 am', '07:00'], ['Take my Methotrexate at 9 pm please', '21:00'],
  ['Take Methotrexate at 9 pm', '21:00', T('21:00')], ['Take Methotrexate at 9 pm', '21:00', T('21:00', '')], ['Take Methotrexate at 8 pm', '20:00'], ['Take Methotrexate at 8 pm', '20:00', T('20:00')],
];
test('a new hour never makes a medicine every day\'s: seven ways of being not simply every day, nine ways of saying it, every button', async () => {
  const wrong: string[] = [], bad = (...x: unknown[]) => { wrong.push(x.map((y) => (typeof y === 'string' ? y : JSON.stringify(y))).join(' | ')); }; let moved = 0;
  for (const first of SOME) for (const [words, at, ...by] of SAID) {
    const l = life(), was = await l.set(first), t = await l.say(words, ...by), what = `${first} / ${words} / ${by.length}`;
    if (at === '20:00') { if (t.question || !/^Methotrexate rings already: every .*20:00\./.test(t.line ?? '')) bad('the same hour', what, t.line, t.question); if (JSON.stringify(l.rules()) !== JSON.stringify([was])) bad('changed', what, l.rules()); continue; }
    const labels = t.question?.options.map((o) => o.label); if (JSON.stringify(labels) !== '["Instead of 20:00","Leave it"]' || !/^Methotrexate rings already: every .*20:00\. Shall it ring at /.test(t.question!.text)) { bad('asked', what, t.line, t.question?.text, labels); continue; }
    if (JSON.stringify(l.rules()) !== JSON.stringify([was])) bad('before the answer', what, l.rules());
    const done = await l.tap(t.id, 'Instead of 20:00'); if (JSON.stringify(l.rules()) !== JSON.stringify([{ ...was, at }])) bad('after', what, l.rules(), was); else moved++;
    if (!was.until && !/It rings every /.test(done.line ?? '')) bad('the days go unsaid', what, done.line); if (was.until && !/The last one is on/.test(done.line ?? '')) bad('the end goes unsaid', what, done.line);
  }
  assert.deepEqual(wrong, []); assert.equal(moved, SOME.length * 7);
});
const SUNDAY = { freq: 'week', on: [0], at: '20:00' }, EVERY = (at: string) => ({ freq: 'day', at });
test('"every day" that was said, or that stood on the button, is done, and the question names what it replaces', async () => {
  for (const [words, ...by] of [['Take Methotrexate every day at 9 pm'], ['Take Methotrexate daily at 9 pm'], ['Take Methotrexate every day at 9 pm', T('21:00')], ['Take Methotrexate every night at 9 pm', T('21:00')]] as [string, ...Act[]][]) {
    const l = life(); await l.set(SOME[0]); const t = await l.say(words, ...by); assert.equal(t.question?.text, 'Methotrexate rings already: every Sunday, 20:00. Shall it ring every day, 21:00 instead, or as well?', `${words}: ${t.line}`); assert.deepEqual(l.rules(), [SUNDAY]);
    await l.tap(t.id, 'Instead of 20:00'); assert.deepEqual(l.rules(), [EVERY('21:00')], words);
  }
  // In the languages that are read, with a reader's daily. A word that is not known leaves the days, and never the other way round.
  for (const words of ['Methotrexate har roz raat 9 baje', 'हर रोज़ रात 9 बजे Methotrexate', 'ప్రతి రోజు రాత్రి 9 గంటలకు Methotrexate', 'Methotrexate todos los días a las 9 de la noche', 'Methotrexate todos os dias às 9 da noite', 'Methotrexate tous les jours à 21 heures', 'Methotrexate jeden Tag um 21 Uhr', 'Methotrexate ogni giorno alle 21']) { const l = life(); await l.set(SOME[0]); const t = await l.say(words, T('21:00')); assert.equal(t.question?.options.length, 3, `${words}: ${t.line} ${t.question?.text}`); }
  const button = life(); await button.set(SOME[0]); const t = await button.say('Methotrexate at 9 pm zweimal pro Woche', T('21:00')), then = await button.tap(t.id, /every day/); assert.match(then.question?.text ?? then.line!, /every Sunday, 20:00\. Shall it ring every day, 21:00 instead/); await button.tap(t.id, 'Instead of 20:00'); assert.deepEqual(button.rules(), [EVERY('21:00')]);
  for (const x of ['at 9 pm, not every day', 'no longer daily, at 9 pm', 'nicht jeden Tag, um 21 Uhr', 'pas tous les jours', 'every Sunday', 'every 2 weeks', 'every other day', 'today at 9']) assert.equal(everyDaySaid(x), false, x);
  const not = life(); await not.set(SOME[0]); const n = await not.say('Take Methotrexate at 9 pm, not every day', T('21:00')); if (n.question) for (const o of n.question.options) assert.doesNotMatch(o.label, /^As well$/); assert.deepEqual(not.rules(), [SUNDAY]);
});
test('"also at 9 am", and two hours in one sentence, keep the days as well', async () => {
  const also = life(); await also.set(SOME[2]); const t = await also.say('Take Methotrexate also at 9 am'); assert.equal(t.question?.text, 'Methotrexate rings already: every Monday and Thursday, 20:00. Shall it ring at 09:00 as well, on the same days?', t.line); await also.tap(t.id, 'As well'); assert.deepEqual(also.rules(), [{ freq: 'week', on: [1, 4], at: '09:00' }, { freq: 'week', on: [1, 4], at: '20:00' }]);
  // Every two weeks is counted from its own next day, a week from now here: a week beside it would be a second rhythm.
  const weeks = life(); await weeks.set(SOME[3]); weeks.to('2026-12-29T10:00'); const q = await weeks.say('Take Methotrexate also at 10 pm'); await weeks.tap(q.id, 'As well'); assert.equal(weeks.rules().length, 2); const by = Map.groupBy(weeks.e.store.between('2026-12-29', '2027-03-31').filter((h) => isDose(weeks.e.store, h)), (h) => h.when.day); assert.equal([...by.keys()][0], '2027-01-05'); assert.ok(by.size > 3); for (const [d, hs] of by) assert.equal(hs.length, 2, d);
  for (const by of [[], [T('09:00'), T('21:00')]]) { const two = life(); await two.set(SOME[0]); const x = await two.say('Take Methotrexate at 9 am and 9 pm', ...by); assert.match(x.question!.text, /every Sunday, 20:00\. Shall it ring at 09:00, 21:00 instead\?$/); await two.tap(x.id, 'Instead of 20:00'); assert.deepEqual(two.rules(), [{ ...SUNDAY, at: '09:00' }, { ...SUNDAY, at: '21:00' }]); }
  for (const by of [[], [T('08:00'), T('20:00')]]) { const one = life(); await one.set(SOME[0]); const x = await one.say('Take Methotrexate at 8 am and 8 pm', ...by); assert.match(x.question!.text, /Shall it ring at 08:00 as well, on the same days\?$/); await one.tap(x.id, 'As well'); assert.deepEqual(one.rules(), [{ ...SUNDAY, at: '08:00' }, SUNDAY]); }
});
test('the hour it has: nothing is written, nothing that was left out comes back, and the next day is said', async () => {
  const l = life(); await l.set(SOME[0]); const t = await l.say('Take Methotrexate at 8 pm'); assert.equal(t.line, 'Methotrexate rings already: every Sunday, 20:00. It rings again on Sun 27 Dec.'); assert.equal(t.question, undefined); assert.equal(t.change ?? '', '');
  const more = life(); await more.set(SOME[0]); const m = await more.say('Take Methotrexate at 8 pm and buy milk', T('20:00'), A('task', { what: 'buy milk' })); assert.match(m.line!, /Methotrexate rings already: every Sunday, 20:00\./); assert.ok(more.e.store.things('task').some((x) => /milk/i.test(x.name))); assert.deepEqual(more.rules(), [SUNDAY]);
  // Every day's is as it was: nothing asked, nothing new.
  const daily = life(); await daily.say('Take Metformin every day at 8 pm'); await daily.say('Take Metformin at 8 pm'); assert.deepEqual(daily.rules(), [EVERY('20:00')]);
  // The last one of a course was today's, and it is over: what is said now begins anew.
  const over = life(); await over.set('Take Crocin at 8 pm for 3 days'); over.to('2026-12-24T20:30'); await over.say('took my Crocin'); const x = await over.say('Take Crocin at 9 pm'); assert.match(x.question!.text, /Shall it ring every day, 21:00 instead, or as well\?$/);
});
test('today\'s dose stays where the new hour is over, a move says the days that stay, and an Undo gives the hour back', async () => {
  const l = life(); await l.set('Take Methotrexate every Tuesday at 8 pm'); const t = await l.say('Take Methotrexate at 9 am'), done = await l.tap(t.id, 'Instead of 20:00'); assert.equal(done.line, 'Methotrexate is 09:00 from tomorrow. Today it stays at 20:00. It rings every Tuesday.'); assert.deepEqual([...new Set((await l.days()).map((x) => x.slice(0, 13)))].slice(0, 2), ['2026-12-22T20', '2026-12-29T09']);
  await l.e.run({ do: 'undo', change: done.change! }); assert.deepEqual(l.rules(), [{ freq: 'week', on: [2], at: '20:00' }]);
  for (const words of ['Move Methotrexate to 9 pm', 'Move Methotrexate to 9 pm every day']) { const m = life(); await m.set(SOME[2]); const x = await m.say(words, A('move', { what: 'Methotrexate', time: '21:00' })); assert.match(x.line!, /21:00.*It rings every Monday and Thursday\.$/, words); assert.deepEqual(m.rules(), [{ freq: 'week', on: [1, 4], at: '21:00' }]); }
  const daily = life(); await daily.say('Take Metformin every day at 8 pm'); assert.doesNotMatch((await daily.say('Move Metformin to 9 pm')).line!, /every/);
});
test('the question names the days, in whatever language it was asked', async () => {
  for (const [words, text] of [['Methotrexate raat 9 baje', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/], ['recuérdame tomar Methotrexate a las 9 de la noche', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/], ['me lembra de tomar Methotrexate às 9 da noite', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/], ['rappelle-moi de prendre Methotrexate à 21 heures', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/], ['Erinnere mich an Methotrexate um 21 Uhr', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/], ['ricordami di prendere Methotrexate alle 21', /^Methotrexate rings already: every Sunday, 20:00\. Shall it ring at 21:00 instead\?$/]] as const) {
    const l = life(); await l.set(SOME[0]); const t = await l.say(words, T('21:00')); assert.match(t.question?.text ?? '', text, `${words}: ${t.line}`); await l.tap(t.id, /20:00/); assert.deepEqual(l.rules(), [{ ...SUNDAY, at: '21:00' }], words);
  }
});
// What an independent reader found in the first version.
test('beside another medicine in one sentence it keeps its days too, and the other one is seen to', async () => {
  const M = (what: string, time: string) => A('task', { what, time, repeat: 'daily' }), of = (l: ReturnType<typeof life>, name: RegExp) => l.e.store.things('rhythm').filter((x) => x.state !== 'dropped' && name.test(x.name)).map((x) => `${x.rule!.freq} ${x.rule!.at}`);
  for (const by of [[], [M('Methotrexate', '20:00'), M('Crocin', '21:00')]]) { const l = life(); await l.set(SOME[0]); const t = await l.say('Take Methotrexate at 8 pm and Crocin at 9 pm', ...by); assert.match(t.line!, /Methotrexate rings already: every Sunday, 20:00\./); assert.deepEqual([of(l, /Metho/), of(l, /Crocin/)], [['week 20:00'], ['day 21:00']]); }
  for (const by of [[], [M('Methotrexate', '21:00'), M('Metformin', '09:00')]]) {
    const l = life(); await l.set(SOME[0]); await l.say('Take Metformin every day at 8 am'); const t = await l.say('Take Methotrexate at 9 pm and Metformin at 9 am', ...by); assert.match(t.question!.text, /^Methotrexate rings already: every Sunday/); await l.tap(t.id, 'Instead of 20:00'); assert.deepEqual([of(l, /Metho/), of(l, /Metf/)], [['week 21:00'], ['day 08:00']]);
    const then = await l.e.once('turn', { id: t.id }); assert.match(then.question!.text, /^Metformin rings at 08:00 already/, 'the other one is asked next'); await l.tap(t.id, 'Instead of 08:00'); assert.deepEqual([of(l, /Metho/), of(l, /Metf/)], [['week 21:00'], ['day 09:00']]);
  }
});
test('"every day" at the hour it has is asked, whoever or whatever it was said of', async () => {
  for (const [words, ...by] of [['Take Methotrexate every day at 8 pm'], ['Take Methotrexate every day at 8 pm', T('20:00')], ['I take my vitamins daily; Methotrexate at 8 pm', T('20:00')]] as [string, ...Act[]][]) {
    const l = life(); await l.set(SOME[0]); const t = await l.say(words, ...by); assert.equal(t.question?.text, 'Methotrexate rings already: every Sunday, 20:00. Shall it ring every day, 20:00 instead?', words); assert.deepEqual(l.rules(), [SUNDAY]); await l.tap(t.id, 'Yes'); assert.deepEqual(l.rules(), [EVERY('20:00')], words);
  }
  const both = life(); await both.set(SOME[0]); assert.match((await both.say('Take Methotrexate every day at 9 am and 8 pm')).question!.text, /Shall it ring every day, 09:00; every day, 20:00 instead, or as well\?$/);
  const also = life(); await also.set(SOME[0]); const t = await also.say('I take vitamins daily; Methotrexate also at 9 am', T('09:00')); assert.equal(t.state, 'asking'); assert.deepEqual(also.rules(), [SUNDAY]);
  const no = life(); await no.set(SOME[0]); const q = await no.say('Take Methotrexate at 9 pm', T('21:00')); await no.tap(q.id, 'Instead of 20:00'); await no.say('No, 10 pm', A('correct', { what: 'Methotrexate', time: '22:00', repeat: 'daily' })); assert.deepEqual(no.rules(), [{ ...SUNDAY, at: '22:00' }]);
});
test('one at night takes nobody a weekly dose, and nothing is moved to where it never rings', async () => {
  const at = async (l: ReturnType<typeof life>) => [...new Set(l.e.store.between('2026-12-22', '2027-02-28').filter((h) => isDose(l.e.store, h) && h.state === 'planned' && h.when.start! > '2026-12-22T10:00').map((h) => h.when.start!))].slice(0, 2);
  for (const words of ['Take Methotrexate at 1 am', 'Move Methotrexate to 1 am']) { const l = life(); await l.set('Take Methotrexate every Tuesday at 8 pm'); const t = await l.say(words, ...(words.startsWith('Move') ? [A('move', { what: 'Methotrexate', time: '01:00' })] : [])), done = t.question ? await l.tap(t.id, 'Instead of 20:00') : t; assert.match(done.line!, /Today it stays at 20:00\./, words); assert.deepEqual(await at(l), ['2026-12-22T20:00', '2026-12-29T01:00'], words); }
  // It rang at eight and is not taken: tonight's goes to one o'clock, and is not lost either.
  for (const [first, day, now] of [['Take Methotrexate every Tuesday at 8 pm', '2026-12-23', '2026-12-22T22:00'], ['Take Methotrexate every Tuesday at 8 pm', '2026-12-23', '2026-12-23T00:30'], ['Take Methotrexate at 8 pm for 3 days', '2026-12-25', '2026-12-24T20:30']]) { const l = life(); await l.set(first); l.to(now); await l.say('Move Methotrexate to 1 am', A('move', { what: 'Methotrexate', time: '01:00' })); assert.ok((await l.days()).some((x) => x.startsWith(`${day}T01:0`)), `${first}, ${now}: ${await l.days()}`); }
  const none = life(); await none.set('Take Methotrexate every Tuesday at 8 pm for 2 weeks'); none.to('2026-12-30T10:00'); const had = none.rules(), m = await none.say('Move Methotrexate to 9 pm', A('move', { what: 'Methotrexate', time: '21:00' })); assert.match(m.line!, /^I changed nothing/); assert.deepEqual(none.rules(), had);
  // One that rings tomorrow as well has its night there: two would be one too many.
  const daily = life(); await daily.say('Take Metformin every day at 8 pm'); await daily.say('Move Metformin to 1 am'); assert.deepEqual(await at(daily), ['2026-12-23T01:00', '2026-12-24T01:00']);
  // The last day stands, and none of its days is left before it: a Tuesday, until a Monday.
  for (const [words, label] of [['Take Methotrexate at 9 pm', 'Instead of 20:00'], ['Take Methotrexate at 8 pm', 'Yes']] as const) { const l = life(); await l.set('Take Methotrexate every Tuesday at 8 pm for 2 weeks'); l.to('2026-12-30T10:00'); const was = l.rules(), t = await l.say(words); assert.match(t.question!.text, /every Tuesday, until .*20:00\. Shall it ring every day, /, words); assert.deepEqual(l.rules(), was); await l.tap(t.id, label); assert.equal((await at(l)).filter((x) => x > '2026-12-30').length > 0, true, words); }
  const last = life(); await last.set('Take Crocin at 8 pm for 3 days'); last.to('2026-12-24T10:00'); const t = await last.say('Take Crocin also at 9 am'); assert.equal(t.question, undefined); assert.match(t.line!, /^Crocin rings already: every day, until today, 20:00\./); assert.equal(last.rules().length, 1);
});
test('"Methotrexate 10 mg", and Methotrexate is on record: one medicine, so no second one rings every day beside the weekly one (#95, a)', async () => {
  for (const by of [[], [A('task', { what: 'Take Methotrexate 10 mg', time: '21:00' })], [A('task', { what: 'Take Methotrexate 10 mg', time: '21:00', repeat: 'daily' })]]) for (const words of ['Take Methotrexate 10 mg at 9 pm', 'Take Methotrexate 10mg at 9 pm']) {
    const l = life(), was = await l.set('Take Methotrexate every Sunday at 8 pm'); let t = await l.say(words, ...by); if (t.question?.options.some((o) => o.label === '21:00, every day')) t = await l.tap(t.id, '21:00, every day');
    assert.match(t.question?.text ?? '', /^Methotrexate rings already: every Sunday, 20:00\./, `${words}, ${by.length}: ${t.line}`); assert.deepEqual(l.rules(), [was]); const done = await l.tap(t.id, 'Instead of 20:00'); assert.deepEqual(l.rules(), [{ ...was, at: '21:00' }], done.line);
  }
});
test('"Take Metformin at 8 pm and pay the rent every month": the month may be the rent\'s alone, so "every day" is a button, and nothing rings before the tap (#120, 5)', async () => {
  const M = (more: Partial<Act> = {}) => A('task', { what: 'Metformin', time: '20:00', ...more }), rent = A('task', { what: 'Pay the rent', repeat: 'monthly' });
  for (const [words, ...by] of [['Take Metformin at 8 pm and pay the rent every month', M({ repeat: 'monthly' }), rent], ['Take Metformin at 8 pm and pay the rent every month', M(), rent], ['Pay the rent every month and take Metformin at 8 pm', rent, M()], ['Take Metformin at 8 pm and call Asha every Sunday', M(), A('task', { what: 'Call Asha', repeat: 'weekly', day: 'sunday' })]] as [string, ...Act[]][]) {
    const l = life(), t = await l.say(words, ...by); assert.deepEqual(l.rules(), [], words); assert.deepEqual(t.question?.options.slice(0, 2).map((o) => o.label), ['Yes', '20:00, every day'], `${words}: ${t.line}`); await l.tap(t.id, '20:00, every day'); assert.deepEqual(l.rules().map((x) => [x.freq, x.at]), [['day', '20:00']], words);
  }
  // Its own words say the month: then there is nothing beside it.
  const own = life(), t = await own.say('Take Metformin every month at 8 pm and pay the rent every month', M({ repeat: 'monthly' }), rent); assert.ok(!t.question?.options.some((o) => /every day/.test(o.label)), JSON.stringify(t.question?.options.map((o) => o.label)));
});
