// "Every 2 weeks" is how often, and "for 2 weeks" is how long. A weekly medicine that rings every day can kill (issue 73, number 1), so two rules hold whoever read the sentence:
// what is not simply every day is said back in full and asked before it rings, and every day is filed only when nothing in the sentence speaks against it. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, dayNo } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { rings, yes } from './medicines.ts';

const NOW = Date.parse('2026-12-23T10:40:00+05:30'), D: Partial<Act> = { do: 'task', repeat: 'daily', time: '09:00' };
function life(acts?: Partial<Act>[], now = NOW) {
  const e = createEngine({ rules: true, clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => acts && job === 'understand' ? { ok: true, out: { acts: acts.map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  return { e, say: async (words: string) => { await e.run({ do: 'connect', source: 'model', on: !!acts }); const t = await e.say(words); return e.once('turn', { id: t.id }); } };
}
/** sentence | its medicine | how many days from one to the next, or `month` and how many of those */
const SAID: [string, string, number | 'month', number?][] = [
  ['Methotrexate tablet every 2 weeks at 9 am', 'Methotrexate tablet', 14], ['Injection every 14 days at 9 am', 'Injection', 14], ['Methotrexate tablet once a week at 9 am', 'Methotrexate tablet', 7], ['BP tablet every week at 9 am', 'BP tablet', 7], ['BP tablet fortnightly at 9 am', 'BP tablet', 14], ['BP tablet every other week at 9 am', 'BP tablet', 14], ['BP tablet once every two weeks at 9 am', 'BP tablet', 14],
  ['BP tablet every other Friday at 9 am', 'BP tablet', 14], ['BP tablet every 10 days at 9 am', 'BP tablet', 10], ['BP tablet every month at 9 am', 'BP tablet', 'month'], ['BP tablet every 3 months at 9 am', 'BP tablet', 'month', 3], ['BP tablet every month on the 5th at 9 am', 'BP tablet', 'month'],
  ['BP ki goli hafte mein ek baar subah 9 baje', 'BP ki goli', 7], ['BP ki goli har do hafte subah 9 baje', 'BP ki goli', 14], ['हर हफ्ते सुबह 9 बजे बीपी की गोली', 'बीपी की गोली', 7], ['ప్రతి వారం ఉదయం 9 గంటలకు బీపీ మాత్ర', 'బీపీ మాత్ర', 7],
  ['pastilla de la tensión cada dos semanas a las 9 de la mañana', 'pastilla de la tensión', 14], ['remédio da pressão toda semana às 9 da manhã', 'remédio da pressão', 7], ['comprimé pour la tension une fois par semaine à 9 heures du matin', 'comprimé pour la tension', 7], ['Blutdrucktablette alle 14 Tage um 9 Uhr morgens', 'Blutdrucktablette', 14], ['pastiglia per la pressione ogni due settimane alle 9 di mattina', 'pastiglia per la pressione', 14],
];
test('every so many weeks, days or months: said back in full with its first two days, nothing filed before the yes, and then on those days, with a model and without', async () => {
  const wrong: string[] = [];
  // A reader has no field for "every 2 weeks". The best it can write is every day, every week or every month.
  for (const [words, what, gap, n] of SAID) for (const acts of [undefined, [{ ...D, what }], [{ ...D, what, repeat: 'weekly' }], [{ ...D, what, repeat: 'monthly' }], [{ ...D, what, repeat: '' }]]) {
    const { e, say } = life(acts), t = await say(words), bad = (why: string) => { wrong.push(`${why}: ${words}, read as ${acts?.[0].repeat ?? 'nothing'} | ${t.line ?? ''} ${t.question?.text ?? ''}`); };
    if (!t.question?.options.some((o) => o.key === 'right')) { bad('not asked'); continue; } if (e.store.things('rhythm').length || (await rings(e)).length) bad('filed before the yes');
    await yes(e, t); const [r] = e.store.things('rhythm'), on = r ? e.store.between('2026-12-23', '2027-12-31').filter((h) => h.thing === r.id).map((h) => h.when.start!) : []; if (e.store.things('rhythm').length !== 1 || on.length < 2) { bad('not filed'); continue; }
    if (!on.every((x) => x.endsWith('T09:00'))) bad('at another hour'); const [a, b] = on.map((x) => x.slice(0, 10)), day = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDate();
    if (gap === 'month' ? day(a) !== day(b) || (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7) !== (n ?? 1) : dayNo(b) - dayNo(a) !== gap) bad(`${a}, then ${b}`);
    for (const d of [a, b]) if (!t.question.text.includes(`${day(d)} `)) bad(`${d} is not said`);
  }
  assert.deepEqual(wrong, []);
});
const OFTEN = ['twice a week', 'three times a week', '5 days', 'on the first Monday of every month', 'twice in the month', 'every second', 'zweimal pro Woche', 'dos veces por semana', 'два раза в неделю', 'dwa razy w tygodniu', 'haftada iki kez', '每周两次', '週2回', '주 2회', 'สัปดาห์ละ 2 ครั้ง', 'வாரத்திற்கு இரண்டு முறை', 'সপ্তাহে দুবার', 'أسبوعيا مرتين', 'kaksi kertaa viikossa', 'två gånger i veckan', 'კვირაში ორჯერ', 'շաբաթը երկու անգամ'];
test('when something speaks against every day and nobody understood it, how often is asked, in any language and whoever read it', async () => {
  const wrong: string[] = [];
  for (const left of OFTEN) for (const acts of [undefined, [{ ...D, what: 'BP tablet' }], [{ ...D, what: 'BP tablet', repeat: 'weekly' }]]) {
    const words = `BP tablet at 9 am ${left}`, { e, say } = life(acts), t = await say(words), labels = t.question?.options.map((o) => o.label) ?? []; if (e.store.things('rhythm').length || (await rings(e)).length) wrong.push(`filed: ${words}: ${t.line}`);
    if (!acts && t.state === 'kept') continue;   // not read at all, and that is said
    if (t.state !== 'asking' || (labels.some((x) => /every day/.test(x)) && !/every Thursday/.test(labels[0]))) wrong.push(`every day is the only answer: ${words}: ${t.question?.text ?? t.line} | ${labels.join(' / ')}`);
  }
  assert.deepEqual(wrong, []);
});
test('for so many days is how long, in so many days is when, and simply every day asks nothing', async () => {
  const run = async (words: string) => { const { e, say } = life(), t = await say(words), asked = !!t.question?.options.some((o) => o.key === 'right'); await yes(e, t); const r = e.store.things('rhythm')[0]?.rule; return [asked, r?.freq, r?.every ?? 1, r?.from, r?.until]; }, from = '2026-12-24';
  assert.deepEqual(await run('BP tablet at 9 am for 2 weeks'), [true, 'day', 1, from, addDays(from, 13)]); assert.deepEqual(await run('BP tablet in 3 days at 9 am'), [false, 'day', 1, '2026-12-26', '2026-12-26']); assert.deepEqual(await run('BP tablet every 2 days at 9 am'), [true, 'day', 2, from, undefined]);
  for (const words of ['BP tablet at 9 am', 'BP tablet every day at 9 am', 'BP tablet once a day at 9 am', 'BP ki goli roz subah 9 baje']) assert.deepEqual(await run(words), [false, 'day', 1, from, undefined], words);
});
test('one dose on one day, all of it said, is filed at once, rings once, and the answer says that it is this once', async () => {
  for (const [words, when, act] of [['Take my BP tablet at 9 pm tonight', '2026-12-23T21:00', { what: 'my BP tablet', day: 'today', time: '21:00' }], ['BP tablet tomorrow at 9 am', '2026-12-24T09:00', { what: 'BP tablet', day: 'tomorrow', time: '09:00' }], ['BP tablet on Friday at 2 pm', '2026-12-25T14:00', { what: 'BP tablet', day: 'fri', time: '14:00' }], ['BP tablet in 3 days at 9 am', '2026-12-26T09:00', { what: 'BP tablet', day: '+3d', time: '09:00' }]] as const) for (const acts of [undefined, [act]]) {
    const { e, say } = life(acts), t = await say(words); assert.ok(t.state === 'done' && /this once/.test(t.line ?? ''), `${words}: ${t.line} ${t.question?.text ?? ''}`); assert.deepEqual([...new Set((await rings(e)).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 10)))], [when.slice(0, 10)], words); assert.equal(e.store.things('rhythm').length, 1);
    await e.say('Paid 600 for dinner'); const again = await say(words.replace('BP', 'sugar')); if (!acts) assert.match(again.line!, /this once\.$/, 'and in the usual answer too');
  }
  for (const words of ['BP tablet today at 9 pm unless I had one', 'BP tablet tomorrow at 6']) { const { e, say } = life(), t = await say(words); assert.equal(t.state, 'asking', words); assert.equal(e.store.things('rhythm').length, 0, words); }
});
test('two doses on one day wait for their yes, and the question itself comes at their hours and names no medicine', async () => {
  const { e, say } = life(), t = await say('BP tablet today at 2 pm and 9 pm'); assert.match(t.question!.text, /BP tablet, today, at 14:00, 21:00\. Is that right\?/); assert.deepEqual(await rings(e), []);
  let at: { at: number; locked: string; buttons: unknown[] }[] = []; const stop = e.agenda((a) => { at = a.entries.filter((x) => !x.after && x.about?.startsWith('hour@')) as never; }); await new Promise((r) => { setTimeout(r, 3); }); stop();
  assert.deepEqual(at.map((x) => [new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 16), x.buttons.length]), [['2026-12-23T14:00', 0], ['2026-12-23T21:00', 0]]); assert.doesNotMatch(at[0].locked, /BP|tablet/i); assert.match(at[0].locked, /I have a question about it/); await yes(e, t); assert.equal((await rings(e)).length > 0, true);
});
test('until a day that was said, for so many nights, and once a week on a day: the end is kept, no number of nights is an hour (issue 75, 1 and 3)', async () => {
  const last: [string, string, string[]][] = [['Eye drops at 9 pm till the 24th', '2026-12-24', ['21:00']], ['Eye drops at 9 pm till today', '2026-12-23', ['21:00']], ['Eye drops at 9 pm until 31 March', '2027-03-31', ['21:00']], ['BP tablet at 8 am and 8 pm till the 30th', '2026-12-30', ['08:00', '20:00']], ['Take Dolo at 9 pm for 10 nights', '2027-01-01', ['21:00']], ['BP ki goli raat 9 baje 31 March tak', '2027-03-31', ['21:00']], ['pastilla de la tensión a las 21:00 hasta el 5 de enero', '2027-01-05', ['21:00']], ['Blutdrucktablette um 21 Uhr bis zum 5. Januar', '2027-01-05', ['21:00']], ['Methotrexate every Monday at 9 am till 31 March', '2027-03-31', ['09:00']]];
  for (const [words, until, at] of last) for (const acts of [undefined, [{ ...D, what: words.replace(/ (?:at|raat|a las|um|every) .*/, '').replace(/^Take /, ''), time: at[0] }]]) { const { e, say } = life(acts), t = await say(words); assert.equal(e.store.things('rhythm').length, 0, words); await yes(e, t); assert.deepEqual(e.store.things('rhythm').map((r) => [r.rule!.at, r.rule!.until]).sort(), at.map((x) => [x, until]), `${words}, ${acts ? 'with a model' : 'alone'}: ${t.question?.text ?? t.line}`); }
  const { e, say } = life(), t = await say('Eye drops at 9 pm until Easter'); assert.match(t.question!.text, /“until Easter”/); assert.deepEqual(t.question!.options.map((o) => o.label), ['21:00, every day, with no last day', 'No reminder']); assert.equal(e.store.things('rhythm').length, 0);
  const vit = life(), v = await vit.say('Vitamin D 60000 once a week on Sunday'); assert.ok(v.question!.options.slice(0, 3).every((o) => /every Sunday$/.test(o.label)), v.question!.options.map((o) => o.label).join()); await vit.e.run({ do: 'choose', turn: v.id, key: v.question!.options[0].key }); await yes(vit.e, await vit.e.once('turn', { id: v.id })); assert.deepEqual([vit.e.store.things('rhythm')[0].rule!.freq, vit.e.store.things('rhythm')[0].rule!.on], ['week', [0]]);
});
test('a medicine by its name alone, or a word nobody can place, that comes again at an hour: it rings, or it is asked whether it is one (issue 75, 4)', async () => {
  for (const name of ['Methotrexate', 'Folitrax', 'Alendronate', 'Ozempic']) { const { e, say } = life(), t = await say(`${name} every Monday at 9 pm`); assert.match(t.question!.text, new RegExp(`^${name}, every Monday, at 21:00\\. First Monday 28 December, then Monday 4 January`)); await yes(e, t); assert.ok((await rings(e)).length > 0, name); }
  const { e, say } = life(), t = await say('Korvanil every Monday at 9 pm'); assert.equal(t.question?.text, 'Is Korvanil a medicine?'); assert.equal(e.store.things('rhythm').length, 0);
  await e.run({ do: 'choose', turn: t.id, key: 'yes' }); const next = await e.once('turn', { id: t.id }); assert.match(next.question!.text, /Korvanil, every Monday, at 21:00/); await yes(e, next); assert.ok((await rings(e)).length > 0);
  const no = life(), n = await no.say('Korvanil every Monday at 9 pm'); await no.e.run({ do: 'choose', turn: n.id, key: 'no' }); assert.equal((await rings(no.e)).length, 0); assert.equal(no.e.store.things('rhythm').length, 1);
});
test('"tonight at nine", said at ten past midnight, is the evening to come, and it rings (issue 75, 2)', async () => {
  const at = Date.parse('2026-12-24T00:10:00+05:30');
  for (const [words, when, act] of [['Take my tablet at 9 pm tonight', '2026-12-24T21:00', { what: 'my tablet', time: '21:00' }], ['BP tablet at 1 am tonight', '2026-12-24T01:00', { what: 'BP tablet', time: '01:00' }], ['BP tablet today at 9 am', '2026-12-24T09:00', { what: 'BP tablet', time: '09:00' }], ['BP ki goli aaj raat 9 baje', '2026-12-24T21:00', { what: 'BP ki goli', time: '21:00' }]] as const) for (const acts of [undefined, [{ ...act, day: 'today' }]]) {
    const { e, say } = life(acts, at), t = await say(words); await yes(e, t); assert.deepEqual([...new Set((await rings(e)).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 16)))].slice(0, 1), [when], `${words}: ${t.question?.text ?? t.line}`);
  }
});
