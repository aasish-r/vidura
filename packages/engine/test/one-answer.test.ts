// One sentence has one answer, whoever read it. A model reads a medicine wrongly in every way we know, and Vidura ends where the phone alone would end, or it asks. Never less careful than alone.
// C2 found the first four, the lead decided the rule. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { medicine, yes } from './medicines.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30');
function life(on: string[] = []) {
  let next: Partial<Act>[] = []; const e = createEngine({ clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => job === 'understand' ? { ok: true, out: { acts: next.map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  if (on.length) e.change(() => e.store.commit(e.ctx().w.me, on.flatMap((n, i) => medicine(n, '09:00', {}, `m${i}`))));
  return { e, model: async (w: string, ...a: Partial<Act>[]) => { next = a; await e.run({ do: 'connect', source: 'model', on: true }); return e.say(w); }, alone: async (w: string) => { await e.run({ do: 'connect', source: 'model', on: false }); return e.say(w); } };
}
/** What would ring, in full: each dose with its name and its rule, and the hours at which a question rings. */
async function end(e: Host) {
  let asks: string[] = []; const stop = e.agenda((a) => { asks = a.entries.filter((x) => !x.after && x.about?.startsWith('hour@')).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16)); }); await new Promise((r) => { setTimeout(r, 3); }); stop();
  return { doses: [...e.store.things('rhythm')].filter((t) => isDose(e.store, t)).map((t) => `${t.name.toLowerCase()} ${JSON.stringify(t.rule)}`).sort(), asks: [...new Set(asks)].sort() };
}
/** sentence | what a reader makes of it | how it is wrong */
const D = { repeat: 'daily' }, WRONG: [string, Partial<Act>[], string][] = [
  ['BP tablet every 8 hours', [{ what: 'BP tablet', time: '08:00', ...D }], 'two of three are left out'], ['BP tablet every 8 hours starting at 6 am', [{ what: 'BP tablet', time: '06:00', ...D }], 'two of three are left out'], ['BP ki goli har 8 ghante mein', [{ what: 'BP ki goli', ...D }], 'every so many hours is left out'],
  ['take the BP tablet when the machine shows 150 at 9 pm', [{ what: 'BP tablet', time: '21:00', ...D }], 'a condition is left out'], ['2 tablets of Glycomet at 8 am', [{ what: 'Glycomet', time: '08:00', ...D }], 'two is one'], ['BP tablet at 9 pm unless I had one within 8 hours', [{ what: 'BP tablet', time: '21:00', ...D }], 'a condition is left out'],
  ['Remind me to take insulin 10 units at 8 before breakfast and 12 units at 8 before dinner', [{ what: 'insulin', time: '08:00', ...D }], 'an hour is left out'],
  ['Metformin at 8 am and 8 pm', [{ what: 'Metformin', time: '08:00', ...D }], 'an hour is left out'],
  ['thyroid tablet at 6 am today', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'daily for today'], ['thyroid tablet at 6 pm today', [{ what: 'thyroid tablet', time: '18:00', ...D }], 'daily for today'], ['thyroid tablet at 6 am tomorrow', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'daily for tomorrow'],
  ['thyroid tablet at 6 am for 5 days', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'the end is left out'],
  ['No BP tablet at 9 pm', [{ what: 'BP tablet', time: '21:00', ...D }], 'a no is left out'], ["Don't remind me of the BP tablet at 9 pm", [{ what: 'BP tablet', time: '21:00', ...D }], 'a no is left out'],
  ['insulin 12 units at 8 pm', [{ what: 'insulin', time: '20:00', ...D }], 'how much is left out'], ["Amma's thyroid tablet at 6 am", [{ what: 'thyroid tablet', time: '06:00', ...D }], 'whose it is is left out'],
  ['thyroid tablet at 6 am and BP tablet at 9 pm', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'one of two medicines'], ['Thyronorm at 6 am and Telma at 6 am', [{ what: 'Thyronorm', time: '06:00', ...D }], 'one of two medicines'], ['thyroid tablet at 6 am, not on Sunday', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'a day is left out'], ['thyroid tablet at 6 am unless I fast', [{ what: 'thyroid tablet', time: '06:00', ...D }], 'a condition is left out'],
  ['BP ki goli raat 9 baje, sirf aaj', [{ what: 'BP ki goli', time: '21:00', ...D }], 'daily for today'], ['insulin 12 unit raat 8 baje', [{ what: 'insulin', time: '20:00', ...D }], 'how much is left out'], ['Amma ki thyroid ki goli subah 6 baje', [{ what: 'thyroid ki goli', time: '06:00', ...D }], 'whose it is is left out'], ['BP ki goli raat 9 baje mat dena', [{ what: 'BP ki goli', time: '21:00', ...D }], 'a no is left out'],
  ['బీపీ మాత్ర రాత్రి 9 గంటలకు వద్దు', [{ what: 'బీపీ మాత్ర', time: '21:00', ...D }], 'a no is left out'], ['बीपी की गोली रात 9 बजे, सिर्फ आज', [{ what: 'बीपी की गोली', time: '21:00', ...D }], 'daily for today'],
  ['insulina 12 unidades a las 20:00', [{ what: 'insulina', time: '20:00', ...D }], 'how much is left out'], ['pastilla de la tensión a las 21:00 solo hoy', [{ what: 'pastilla de la tensión', time: '21:00', ...D }], 'daily for today'],
  ['comprimido da pressão às 21:00 só hoje', [{ what: 'comprimido da pressão', time: '21:00', ...D }], 'daily for today'], ["comprimé pour la tension à 21:00 aujourd'hui", [{ what: 'comprimé pour la tension', time: '21:00', ...D }], 'daily for today'], ['Blutdrucktablette um 21 Uhr nur heute', [{ what: 'Blutdrucktablette', time: '21:00', ...D }], 'daily for today'], ['Keine Blutdrucktablette um 21 Uhr', [{ what: 'Blutdrucktablette', time: '21:00', ...D }], 'a no is left out'], ['compressa per la pressione alle 21:00 solo oggi', [{ what: 'compressa per la pressione', time: '21:00', ...D }], 'daily for today'],
];
test('a reader is wrong in every way we know: it ends as the phone alone would end, or it asks', async () => {
  const wrong: string[] = [];
  for (const [words, acts, how] of WRONG) {
    const a = life(), b = life(), t = await a.model(words, ...acts); await b.alone(words); const [x, y] = [await end(a.e), await end(b.e)], same = JSON.stringify(x) === JSON.stringify(y), asks = t.state === 'asking' && x.asks.length > 0 && !x.doses.length;
    if (!same && !asks) wrong.push(`${how}: ${words}\n    with a model ${JSON.stringify(x)}\n    alone ${JSON.stringify(y)}\n    ${t.state} ${t.line ?? ''} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []);
});
test('read rightly, it is filed at once, with a model as without', async () => {
  const wrong: string[] = [];
  for (const [words, acts, n] of [['insulin 12 units at 8 pm', [{ what: 'insulin 12 units', time: '20:00', ...D }], 1], ["Amma's thyroid tablet at 6 am", [{ what: "Amma's thyroid tablet", time: '06:00', ...D }], 1], ['thyroid tablet at 6 am and BP tablet at 9 pm', [{ what: 'thyroid tablet', time: '06:00', ...D }, { what: 'BP tablet', time: '21:00', ...D }], 2], ['Metformin at 8 am and 8 pm', [{ what: 'Metformin', time: '08:00', ...D }, { what: 'Metformin', time: '20:00', ...D }], 2], ['thyroid tablet at 6 pm today', [{ what: 'thyroid tablet', time: '18:00', day: 'today' }], 1], ['thyroid tablet at 6 am and call Asha tomorrow', [{ what: 'thyroid tablet', time: '06:00', ...D }, { what: 'call Asha', day: 'tomorrow' }], 1]] as [string, Partial<Act>[], number][]) {
    const { e, model } = life(), t = await yes(e, await model(words, ...acts)), x = await end(e); if (x.doses.length !== n || x.asks.length) wrong.push(`${words}: ${JSON.stringify(x)} ${t.state} ${t.line ?? ''} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []);
});
test('the medicines of two people are two: taken, left out and moved for one, the other stands', async () => {
  const wrong: string[] = [];
  for (const [on, words, act] of [["Amma's thyroid tablet", 'Took my thyroid tablet', { do: 'log', what: 'thyroid tablet' }], ['Thyroid tablet', "Amma's thyroid tablet is taken", { do: 'log', what: 'thyroid tablet' }], ['Thyroid tablet', "Move Amma's thyroid tablet to 10 pm", { do: 'move', what: 'thyroid tablet', time: '22:00' }], ["Amma's thyroid tablet", "Skip Kiran's thyroid tablet today", { do: 'drop', what: 'thyroid tablet', day: 'today' }]] as [string, string, Partial<Act>][]) {
    const { e, model } = life([on]), was = JSON.stringify([[...e.store.things('rhythm')], e.store.between('2026-12-20', '2026-12-24')].flat().filter((x) => isDose(e.store, x as never))), t = await model(words, act); if (JSON.stringify([[...e.store.things('rhythm')], e.store.between('2026-12-20', '2026-12-24')].flat().filter((x) => isDose(e.store, x as never))) !== was) wrong.push(`${words}, on ${on}: ${t.line}`);
  }
  { const { e, model } = life(['Thyroid tablet', "Amma's thyroid tablet"]); await model("Amma took her thyroid tablet", { do: 'log', what: 'thyroid tablet' }); const done = e.store.between('2026-12-22', '2026-12-22').filter((h) => isDose(e.store, h) && h.state === 'done').map((h) => e.store.find(h.thing)?.name); if (done.includes('Thyroid tablet')) wrong.push(`Amma took hers: ${done.join()}`); }
  assert.deepEqual(wrong, []);
});
test('an hour that only a model gives, in a script no hour is read in, is asked once and stands on the button', async () => {
  for (const words of ['მომაგონე წამალი საღამოს რვაზე', 'Հիշեցրու ինձ դեղը երեկոյան ութին']) { const { e, model } = life(), t = await model(words, { what: words.split(' ')[1], gloss: 'take the medicine', time: '20:00', ...D }), x = await end(e); assert.deepEqual([x.doses, x.asks], [[], ['20:00']], `${words}: ${t.line} ${t.question?.text}`); assert.ok(t.question?.options[0].label.includes('20:00'), t.question?.options.map((o) => o.label).join()); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.equal((await end(e)).doses.length, 1); }
});
test('every 8 hours: one question, when the first one is, and each button says all that follow from it', async () => {
  const { e, alone } = life(), t = await alone('BP tablet every 8 hours'); assert.equal(t.question?.text, 'When is the first one, for BP tablet?'); assert.equal(t.question?.options[0].label, '06:00, 14:00, 22:00, every day'); await e.run({ do: 'choose', turn: t.id, key: 'h06' }); assert.deepEqual((await end(e)).doses.map((d) => /"at":"(.*?)"/.exec(d)![1]).sort(), ['06:00', '14:00', '22:00']);
  const other = life(); await other.alone('BP tablet every 8 hours'); await other.alone('5 am'); assert.deepEqual((await end(other.e)).doses.map((d) => /"at":"(.*?)"/.exec(d)![1]).sort(), ['05:00', '13:00', '21:00']);
});
test('two tablets on record as one: how many is not lost in silence', async () => {
  for (const what of ['Glycomet', '2 tablets of Glycomet']) { const { e, model } = life(['Glycomet']), t = await model('2 tablets of Glycomet at 8 am', { what, time: '08:00', ...D }), x = await end(e), line = `${t.line ?? ''} ${t.question?.text ?? ''} ${t.became.map((r) => r.name).join()}`; assert.ok(x.asks.length || /2 tablets/.test(line), `${what}: ${JSON.stringify(x)} ${line}`); }
});
test('an hour inside a condition is asked about, and stands on the button', async () => {
  for (const road of ['model', 'alone'] as const) { const a = life(), words = 'take the BP tablet when the machine shows 150 at 9 pm', t = road === 'model' ? await a.model(words, { what: 'BP tablet', time: '21:00', ...D }) : await a.alone(words); assert.deepEqual((await end(a.e)).asks, ['21:00'], road); assert.match(t.question!.options[0].label, /^21:00/); assert.match(t.question!.text, /when the machine shows 150/); }
});
test('how much is no hour when it was taken or is moved: it is the dose that is due, at the hour that was said', async () => {
  for (const [words, act, hour, state] of [['Took insulin 10 units at 9 am', { do: 'log', time: '10:00' }, '09:00', 'done'], ['Took insulin 10 units', { do: 'log', time: '10:00', amount: '10 units' }, '09:40', 'done'], ['Move insulin 10 units to 9 pm', { do: 'move', time: '10:00' }, '21:00', 'planned']] as [string, Partial<Act>, string, string][]) {
    const { e, model } = life(['Insulin']); await model(words, { what: 'insulin', ...act }); assert.deepEqual(e.store.between('2026-12-22', '2026-12-22').filter((h) => isDose(e.store, h)).map((h) => `${h.when.start?.slice(11)} ${h.state}`), [`${hour} ${state}`], words);
  }
});
test('two medicines at one hour that can be two, and a reader reads one: the other is asked after it', async () => {
  const { e, model } = life(), t = await model('Thyronorm at 6 and Telma at 6', { what: 'Thyronorm', time: '06:00', ...D }); await e.run({ do: 'choose', turn: t.id, key: 'h06' }); const then = await e.once('turn', { id: t.id }); assert.match(then.question?.text ?? '', /Telma/); await e.run({ do: 'choose', turn: t.id, key: 'h18' }); assert.deepEqual((await end(e)).doses.map((d) => d.split(' ')[0]), ['telma', 'thyronorm']);
});
