// "On the last day of every month", and two days in one sentence, each with its hour (#149). Said on Thursday 17 December 2026 at 14:00, without a model, and with one that reads rightly, leaves the day out, or takes only half.
// The tablet of these sentences is dangerous on a wrong day. So the last day is the last one, also in February, and a day that nobody can place is asked for and never offered. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { yes } from './medicines.ts';

const START = Date.parse('2026-12-17T14:00:00+05:30');
function life(acts?: Partial<Act>[], start = START) {
  let now = start; const e = createEngine({ rules: true, clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => acts && job === 'understand' ? { ok: true, out: { acts: acts.map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  const all = (to: string) => e.store.between('2026-12-17', to as never).filter((h) => h.when.start && h.state === 'planned').map((h) => h.when.start!).sort();
  return { e, all, to: (iso: string) => { now = Date.parse(`${iso}:00+05:30`); }, say: async (words: string) => { await e.run({ do: 'connect', source: 'model', on: !!acts }); const t = await e.say(words); await e.idle(); return e.once('turn', { id: t.id }); } };
}
type View = Awaited<ReturnType<ReturnType<typeof life>['say']>>;
const labels = (t: View): string[] => (t.question?.options ?? []).map((o) => o.label), told = (t: View): string => `${t.line ?? ''} ${t.question?.text ?? ''} | ${labels(t).join(' · ')}`;
const ENDS = ['2026-12-31T09:00', '2027-01-31T09:00', '2027-02-28T09:00', '2027-03-31T09:00', '2027-04-30T09:00'], M: Partial<Act> = { what: 'Methotrexate', time: '09:00', repeat: 'monthly' };

const LAST = ['Take Methotrexate on the last day of every month at 9 am', 'Take Methotrexate every month on the last day at 9 am', 'Take Methotrexate at 9 am at the end of every month', 'Methotrexate har mahine ki aakhri tareekh ko subah 9 baje', 'Methotrexate har mahine ke aakhri din subah 9 baje', 'हर महीने के आखिरी दिन सुबह 9 बजे Methotrexate लेनी है', 'हर महीने की आखिरी तारीख को सुबह 9 बजे Methotrexate', 'ప్రతి నెల చివరి రోజు ఉదయం 9 గంటలకు Methotrexate వేసుకోవాలి', 'prati nela chivari roju udayam 9 gantalaku Methotrexate',
  'Methotrexate el último día de cada mes a las 9 de la mañana', 'Methotrexate no último dia de cada mês às 9 da manhã', 'Methotrexate le dernier jour de chaque mois à 9 heures du matin', 'Methotrexate am letzten Tag jedes Monats um 9 Uhr morgens', "Methotrexate l'ultimo giorno di ogni mese alle 9 di mattina"];
test('a tablet on the last day of every month: said back with its first two days, nothing before the yes, and then on the 31st, the 28th and the 30th', async () => {
  for (const words of LAST) for (const acts of [undefined, [M], [{ ...M, day: '2026-12-31' }], [{ ...M, day: '2026-12-17' }], [{ ...M, repeat: 'daily' as const }], [{ ...M, repeat: '' as const, day: '2026-12-31' }]]) {
    const l = life(acts), t = await l.say(words), as = `${words} (${JSON.stringify(acts?.[0] ?? 'no model')}): ${told(t)}`; assert.ok(t.question?.options.some((o) => o.key === 'right'), as); assert.deepEqual(l.all('2027-05-01'), [], as);
    assert.match(t.question!.text, /31/, as); await yes(l.e, t); assert.deepEqual(l.all('2027-05-01'), ENDS, as);
  }
  const t = await life().say(LAST[0]); assert.equal(t.question!.text, 'Methotrexate, every month on the last day, at 09:00. First Thursday 31 December, then Sunday 31 January. Is that right?');
});
test('said in February, the last day is the 28th, also where a reader wrote that date', async () => { for (const acts of [undefined, [{ ...M, day: '2027-02-28' }]]) { const l = life(acts, Date.parse('2027-02-10T14:00:00+05:30')), t = await l.say(LAST[0]); assert.ok(t.question?.options.some((o) => o.key === 'right'), told(t)); await yes(l.e, t); assert.deepEqual(l.all('2027-05-01'), ENDS.slice(2), told(t));
  const r = life(acts?.map((a) => ({ ...a, what: 'pay rent' })), Date.parse('2027-02-10T14:00:00+05:30')), q = await r.say('Remind me on the last day of every month at 9 am to pay rent'); assert.equal(q.state, 'done', told(q)); assert.deepEqual(r.all('2027-05-01'), ENDS.slice(2), told(q)); } });
test('a leap year has its 29 February', async () => { const l = life(), t = await l.say(LAST[0]); await yes(l.e, t); assert.ok(l.all('2028-03-01').includes('2028-02-29T09:00')); });
test('what is no medicine comes on the last day as well, and on the first', async () => {
  for (const [words, days] of [['Remind me on the last day of every month at 9 am to pay rent', ENDS], ['Remind me at 9 am on the first of every month to pay rent', ['2027-01-01T09:00', '2027-02-01T09:00', '2027-03-01T09:00', '2027-04-01T09:00', '2027-05-01T09:00']]] as const)
    for (const acts of [undefined, [{ ...M, what: 'pay rent' }], [{ ...M, what: 'pay rent', day: days[0].slice(0, 10) }]]) { const l = life(acts), t = await l.say(words); assert.equal(t.state, 'done', told(t)); assert.doesNotMatch(told(t), /not understand|last day of in|day 18/, told(t)); assert.deepEqual(l.all('2027-05-01'), days, told(t)); assert.equal(l.e.store.things('rhythm')[0].name, 'Pay rent'); }
});
test('a day of the month that nobody can place is asked for: no day, no week and no "every day" is offered, and the answer is taken', async () => {
  for (const words of ['Take Methotrexate on the last Friday of every month at 9 am', 'Take Methotrexate on the second last day of every month at 9 am', 'Take Methotrexate on the last working day of every month at 9 am', 'Take Methotrexate in the middle of every month at 9 am']) for (const acts of [undefined, [M]]) {
    const l = life(acts), t = await l.say(words); assert.equal(t.state, 'asking', `${words}: ${told(t)}`); assert.deepEqual(labels(t), ['No reminder'], `${words}: ${told(t)}`); assert.match(t.question!.text, /[Ww]hich day of the month/, words); assert.deepEqual(l.all('2027-05-01'), [], words);
    for (const [answer, first] of [['the last day', '2026-12-31'], ['the 25th', '2026-12-25'], ['5', '2027-01-05']]) { const m = life(), q = await m.say(words); assert.equal(q.state, 'asking'); const a = await m.say(answer); assert.ok(a.question?.options.some((o) => o.key === 'right'), `${words} / ${answer}: ${told(a)}`); await yes(m.e, a); assert.equal(m.all('2027-05-01')[0], `${first}T09:00`, `${words} / ${answer}`); }
  }
});

const BOTH = ['2026-12-17T17:00', '2026-12-18T09:00'], C: Partial<Act>[] = [{ what: 'Crocin', time: '17:00', day: 'today' }, { what: 'Crocin', time: '09:00', day: 'tomorrow' }];
const TWICE = ['Take Crocin today at 5 pm and tomorrow at 9 am', 'Take Crocin at 5 pm today and 9 am tomorrow', 'Today at 5 pm and tomorrow at 9 am take Crocin', 'Remind me to take Crocin today at 5 pm and tomorrow at 9 am', 'Crocin aaj shaam 5 baje aur kal subah 9 baje', 'आज शाम 5 बजे और कल सुबह 9 बजे Crocin लेनी है', 'ఈరోజు సాయంత్రం 5 గంటలకు, రేపు ఉదయం 9 గంటలకు Crocin వేసుకోవాలి', 'Crocin eeroju sayantram 5 gantalaku, repu udayam 9 gantalaku'];
test('a tablet today at one hour and tomorrow at another: both ring, once each, and the answer says both', async () => {
  for (const words of TWICE) for (const acts of [undefined, C, [C[0]], [C[1]], [{ ...C[0], repeat: 'daily' as const }, { ...C[1], repeat: 'daily' as const }]]) {
    const l = life(acts), t = await l.say(words), as = `${words} (${acts?.length ?? 'no model'}): ${told(t)}`; assert.equal(t.state, 'done', as); assert.deepEqual(l.all('2027-01-05'), BOTH, as); assert.match(t.line!, /17:00/, as); assert.match(t.line!, /09:00/, as);
  }
});
test('three days, a weekday and two medicines: each has its own ring', async () => {
  for (const [words, want] of [['Take Crocin today at 5 pm, tomorrow at 9 am and Saturday at 10 am', [...BOTH, '2026-12-19T10:00']], ['Take Crocin tomorrow at 9 am and on Monday at 8 pm', ['2026-12-18T09:00', '2026-12-21T20:00']], ['Take Crocin today at 5 pm and Dolo tomorrow at 9 am', BOTH]] as const) { const l = life(), t = await l.say(words); assert.equal(t.state, 'done', `${words}: ${told(t)}`); assert.deepEqual(l.all('2027-01-05'), want, words); }
});
test('an hour of today that is over is said to be over and is not offered; the other one is', async () => {
  const l = life(), t = await l.say('Take Crocin today at 9 am and tomorrow at 9 am'); assert.equal(t.state, 'asking'); assert.match(t.question!.text, /09:00/); assert.deepEqual(labels(t).filter((x) => /today/i.test(x)), []); assert.ok(labels(t).some((x) => /Fri 18 at 09:00/i.test(x)), told(t)); assert.deepEqual(l.all('2027-01-05'), []);
});
test('where an hour may be of the morning or of the evening, each button says all that it sets, and none is over', async () => {
  const l = life(), t = await l.say('Take Crocin today at 5 and tomorrow at 9'); assert.equal(t.state, 'asking', told(t)); const own = labels(t).filter((x) => /\d/.test(x)); assert.deepEqual(own, ['Today at 17:00, Fri 18 at 09:00', 'Today at 17:00, Fri 18 at 21:00'], told(t));
  await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); await l.e.idle(); assert.deepEqual(l.all('2027-01-05'), BOTH);
});
test('something nobody understood beside two days: no button for a wrong day, and no two that say the same', async () => {
  for (const words of ['Take Crocin today at 5 pm and tomorrow at 9 am after the blood test', 'Take Crocin today at 9 am and 5 pm and tomorrow if it hurts', 'Take Crocin tomorrow at 9 am and Saturday at 5 pm after the blood test']) { const l = life(), t = await l.say(words); assert.equal(t.state, 'asking', told(t)); assert.equal(new Set(labels(t)).size, labels(t).length, told(t)); assert.deepEqual(labels(t), ['No reminder'], told(t)); assert.deepEqual(l.all('2027-01-05'), [], words); }
});
test('a call today and again tomorrow rings twice as well, also without a model', async () => {
  for (const words of ['Remind me today at 5 pm and tomorrow at 9 am to call Asha', 'Remind me to call Asha today at 5 pm and tomorrow at 9 am', 'Call Asha today at 5 pm and tomorrow at 9 am']) for (const acts of [undefined, C.map((x) => ({ ...x, what: 'call Asha' }))]) { const l = life(acts), t = await l.say(words); assert.equal(t.state, 'done', `${words}: ${told(t)}`); assert.deepEqual(l.all('2027-01-05'), BOTH, `${words}: ${told(t)}`); }
});
test('today at one hour and every day at another: nothing is filed for only one of them, and a week with no day of its own offers none', async () => {
  for (const words of ['Take Metformin today at 8 pm and every day at 9 am', 'Take Methotrexate on the last day of every week at 9 am']) { const l = life(), t = await l.say(words); assert.equal(t.state, 'asking', `${words}: ${told(t)}`); assert.deepEqual(labels(t), ['No reminder'], told(t)); assert.deepEqual(l.all('2027-01-05'), [], words); }
  const l = life(), t = await l.say('Take Crocin today at 9 am and 5 pm'); assert.match(t.question!.text, /09:00 has passed/); assert.deepEqual(labels(t).slice(0, 1), ['Today at 17:00']);
});
// What an independent reader said, 25 December: forty sentences of their own, and what grew out of them.
test('words of the calendar that nobody understood never lead to a button with a day, for no tablet', async () => {
  for (const words of ['Take Methotrexate at month end 9 am', 'Take Methotrexate at 9 am every month end', 'Take Methotrexate last day of the year at 9 am', 'Take Methotrexate two days before the last day of every month at 9 am', 'Take Methotrexate on the last day of every month at 9 am except February', 'Take vitamin D on the first and last day of every month at 8 am', 'Take Ecosprin on the 15th and 30th of every month at 9 pm', 'Take B12 every 2 months on the 1st at 9 am', 'Take Crocin today at 5 pm and from tomorrow at 9 am every day', 'Take Crocin tonight and tomorrow morning']) {
    const l = life(), t = await l.say(words); assert.equal(t.state, 'asking', `${words}: ${told(t)}`); assert.deepEqual(labels(t), ['No reminder'], `${words}: ${told(t)}`); assert.deepEqual(l.all('2027-05-01'), [], words);
  }
});
test('the last day of one month is that date, once, and "starting January" is the first day of it', async () => {
  for (const [words, want] of [['Take Methotrexate on the last day of Feb at 9 am', ['2027-02-28T09:00']], ['Take Methotrexate at 9 am on the last day of December', ['2026-12-31T09:00']], ['Take Methotrexate on the last day of each month starting January at 9 am', ENDS.slice(1)], ['Remind me to pay the maid on the last day of this month at 6 pm', ['2026-12-31T18:00']], ['Remind me to pay rent at month end 8 pm', ['2026-12-31T20:00']]] as const) { const l = life(), t = await l.say(words); await yes(l.e, t); assert.deepEqual(l.all('2027-05-01'), want, `${words}: ${told(t)}`); }
});
test('an hour, and then tomorrow with another one: the first is today, and a Thursday said on a Thursday is asked about', async () => {
  for (const words of ['Take Crocin at 5 pm and tomorrow at 9 am', 'Crocin 5 pm, tomorrow 9 am', 'Shaam 5 baje aur kal subah 9 baje Crocin leni hai', 'Remind me to call Amma at 5 pm and tomorrow at 9 am']) { const l = life(), t = await l.say(words); assert.deepEqual(l.all('2027-01-05'), BOTH, `${words}: ${told(t)}`); }
  const l = life(), t = await l.say('Take Crocin at 5 pm on Thursday and 9 am on Friday'); assert.deepEqual(labels(t), ['Today at 17:00, Fri 18 at 09:00', 'Thu 24 at 17:00, Fri 18 at 09:00', 'No reminder'], told(t)); assert.deepEqual(l.all('2027-01-05'), []);
  const n = life(), g = await n.say('Take Crocin on Thursday at 1 pm and Friday at 9 am'); assert.equal(g.state, 'asking', told(g)); assert.deepEqual(n.all('2027-01-05'), []);
  // Both may be of tomorrow: that is asked, and not decided.
  const m = life(), q = await m.say('Take Crocin at 5 pm and 9 am tomorrow'); assert.equal(q.state, 'asking', told(q)); assert.deepEqual(m.all('2027-01-05'), []);
});
test('two dates of an errand are both kept, and an hour of today that is over is said', async () => {
  const l = life(), t = await l.say('Remind me to pay the school fees on the 5th at 10 am and the 20th at 10 am'); assert.deepEqual(l.all('2027-02-01'), ['2026-12-20T10:00', '2027-01-05T10:00'], told(t));
  const m = life(), q = await m.say('Remind me to call Divya today at 1 pm and tomorrow at 1 pm'); assert.deepEqual(m.all('2027-02-01'), ['2026-12-18T13:00']); assert.match(q.line!, /today at 13:00/);
});
test('the answer to "which day of the month" may hold an hour, keeps two days from being one, and keeps "every 2 months"', async () => {
  const E15 = 'Take Ecosprin on the last Friday of every month at 9 pm'; for (const [first, answer, want] of [[E15, 'the 15th at 8 pm', ['2027-01-15T20:00', '2027-02-15T20:00', '2027-03-15T20:00']], ['Take B12 every 2 months on the 1st at 9 am', 'the 1st', ['2027-01-01T09:00', '2027-03-01T09:00']]] as const) { const l = life(); await l.say(first); const a = await l.say(answer); await yes(l.e, a); assert.deepEqual(l.all('2027-04-01'), want, `${first} / ${answer}: ${told(a)}`); }
  const l = life(); await l.say(E15); const a = await l.say('15th and 30th'); assert.match(a.question!.text, /Which day of the month/); assert.deepEqual(l.all('2027-04-01'), []);
});
test('for how long and until when are no day of the month: that is not asked, nothing is offered on another rhythm, and a typed "the last day" sets nothing', async () => {
  for (const words of ['Take Folvite daily at 9 pm till the end of the month', 'Take iron tablet every Sunday at 10 am for a month', 'Take Crocin at 9 pm for one month', 'Take Metformin at 8 am every day this month', 'Take Crocin at 9 am for the last 3 days of the month', 'Take Methotrexate on the last day of every month at 8 pm until June', 'Take Methotrexate on the last day of every month at 9 am except February', 'Take B12 on the 30th of this month at 8 am', 'Take Ecosprin on the 15th and 30th of every month at 9 pm', 'Take Metformin at 8 am for my first week', 'Give Amma Telma at 8 pm and tomorrow at 8 am and 8 pm']) {
    const l = life(), t = await l.say(words); assert.equal(t.state, 'asking', `${words}: ${told(t)}`); assert.doesNotMatch(t.question!.text, /Which day of the month/, words); assert.ok(labels(t).every((x) => x === 'No reminder' || x === '21:00, every day, with no last day'), `${words}: ${told(t)}`);
    if (!/Folvite/.test(words)) { const m = life(); await m.say(words); const b = await m.say('at 9 pm'); assert.notEqual(b.state, 'done', `${words}: ${told(b)}`); assert.ok(!b.question?.options.some((o) => o.key === 'right'), `${words}: ${told(b)}`); assert.deepEqual(m.all('2027-05-01'), [], words); }
    const a = await l.say('the last day'); assert.notEqual(a.state, 'done', `${words}: ${told(a)}`); assert.ok(!a.question?.options.some((o) => o.key === 'right'), `${words}: ${told(a)}`); assert.deepEqual(l.all('2027-05-01'), [], words);
  }
});
test('who said so is not whose it is', async () => { const l = life(), t = await l.say('Take Aspirin at month end at 8 pm, Amma said so'); assert.match(t.question!.text, /[^’'s] Aspirin, at 20:00/); assert.doesNotMatch(t.question!.text, /Amma's/); });
test('in Spanish and German, a last day beside a name that nobody knows is on every button', async () => {
  for (const words of ['Recuérdame tomar Metotrexato el último día de cada mes a las 9:00', 'Erinnere mich am letzten Tag jeden Monats um 9 Uhr an Methotrexat']) { const l = life(), t = await l.say(words), own = labels(t).filter((x) => /\d/.test(x)); assert.ok(own.length && own.every((x) => /every month on the last day/.test(x)), told(t)); await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); await l.e.idle(); assert.deepEqual(l.all('2027-03-01'), ENDS.slice(0, 3), told(t)); }
});
