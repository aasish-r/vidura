// One sentence about a medicine has one answer, whoever read it. Each is said twice: to a phone that asks no model, and with a reader that gives back one medicine, one hour and "daily", and leaves out everything else.
// It looks at what is filed, at what each button would file, at the hours at which the question rings, and at what is named. No live model is called.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Deed } from '@vidura/assistant';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';
import type { Reply } from '../src/reply.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30');
type Read = Partial<{ do: string; what: string; time: string; repeat: string; day: string }>;
async function said(text: string, reads?: Read[]) {
  const e = createEngine({ rules: true, clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => (job === 'understand' && reads ? { ok: true, out: { acts: reads.map((a) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: 'daily', ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never } as never);
  await e.run({ do: 'connect', source: 'model', on: !!reads }); const t = await e.say(text), reply = (e.store.recs.get(t.id) as unknown as { reply: Reply }).reply;
  let rings: string[] = []; const stop = e.agenda((a) => { rings = [...new Set(a.entries.filter((x) => !x.after && x.about?.startsWith('hour@')).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16)))].sort(); }); await new Promise((r) => { setTimeout(r, 3); }); stop();
  const rule = (x: { name: string; rule?: object }) => `${x.name.toLowerCase()} ${JSON.stringify(x.rule)}`, deed = (d: Deed) => JSON.stringify([d.what.toLowerCase(), d.repeat, d.days, d.when]);
  const out = { filed: [...e.store.things('rhythm')].map(rule).sort(), once: [...e.store.haps()].filter((h) => h.act === 'do').length, buttons: (reply.question?.options ?? []).flatMap((o) => (o.deeds?.length ? [`${o.label}: ${o.deeds.map(deed).join()}`] : [])), rings, names: t.question?.text ?? '', behind: JSON.stringify(reply.question?.next?.map((q) => [q.text, q.options.map((o) => o.deeds?.map(deed))]) ?? []), silent: !t.question && t.state === 'kept' && !/Nothing rings|kuch nahi bajega/.test(t.line ?? '') }; e.stop(); return { out, told: `${t.state} | ${t.line ?? ''} | ${out.names} | ${out.buttons.join(' ; ')} | then ${out.behind} | ${out.filed.join(' + ')}` };
}
/** The sentence, the name the reader gives the medicine, and its hour. */
const SAID: [string, string, string][] = [
  ['thyroid tablet at 6 am, not on Sunday', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am unless I fast', 'thyroid tablet', '06:00'], ['Remind me to take insulin 10 units at 8 before breakfast and 12 units at 8 before dinner', 'insulin', '08:00'], ['insulin 12 units at 8 before dinner and 10 units at 8 before breakfast', 'insulin', '20:00'], ['insulin 12 units at 8 pm', 'insulin', '12:00'],
  ['no BP tablet at 9 pm', 'BP tablet', '21:00'], ['BP ki goli raat 9 baje mat lena', 'BP ki goli', '21:00'], ['thyroid tablet at 6 before breakfast but not the BP tablet at 9', 'thyroid tablet', '06:00'], ['no thyroid tablet at 6 am and BP tablet at 9 pm', 'BP tablet', '21:00'], ['thyroid tablet at 6 am today', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am tomorrow', 'thyroid tablet', '06:00'], ['BP tablet at 9 pm on Friday', 'BP tablet', '21:00'],
  ["Don't let me forget my thyroid tablet at 6 am", 'thyroid tablet', '06:00'], ['BP tablet at 9 pm for 5 days with juice', 'BP tablet', '21:00'], ['syrup 5 ml at 9 pm for 3 days', 'syrup', '21:00'], ['thyroid tablet at 6 am and dinner at 9 pm', 'thyroid tablet', '06:00'], ['BP tablet at 9 in the evening before breakfast', 'BP tablet', '09:00'], ['thyroid tablet at 6 am every second week', 'thyroid tablet', '06:00'], ['thyroid tablet at 6 am on Mondays and Thursdays', 'thyroid tablet', '06:00'],
  ['skip breakfast and take thyroid tablet at 6', 'thyroid tablet', '06:00'], ["Amma's thyroid tablet at 6 am", 'thyroid tablet', '06:00'], ['Metformin at 8 am and 8 pm', 'Metformin', '08:00'], ['thyroid ki goli subah 6 baje jab tak doctor bole', 'thyroid ki goli', '06:00'], ['Vitamin B12 tablet every day at 8 am', 'Vitamin B12 tablet', '08:00'], ['half a BP tablet at 9 pm', 'BP tablet', '21:00'], ['2 tablets of Glycomet at 8 am', 'Glycomet', '08:00'],
  ['take the BP tablet when the machine shows 150 at 9 pm', 'BP tablet', '21:00'], ['thyroid tablet at 6 am but only if Kiran calls', 'thyroid tablet', '06:00'], ['thyroid tablet at 6', 'thyroid tablet', '06:00'], ['remind me at 7 to take my thyroid tablet and at 9 my BP tablet', 'thyroid tablet', '07:00'], ['la pastilla de la tensión a las 9 de la noche si me duele la cabeza', 'pastilla de la tensión', '21:00'], ['BP tablet every 8 hours', 'BP tablet', '08:00'], ['thyroid tablet at 6 am and BP tablet at 9 pm, only on Mondays', 'thyroid tablet', '06:00'], ['iron tablet at 1 after lunch until Friday', 'iron tablet', '01:00'], ['thyroid tablet at 6 and BP tablet at 6', 'thyroid tablet', '06:00'], ['thyroid tablet in the morning and BP tablet in the morning', 'thyroid tablet', ''],
];
/** The same faults in the other languages: a no, a day, a second hour, how much, whose, a second medicine. The words are ours; no native speaker has read them. */
const ABROAD: [string, string, string][] = [
  ['बीपी की गोली 9 बजे मत लेना', 'बीपी की गोली', '21:00'], ['आज थायरॉइड की गोली सुबह 6 बजे', 'थायरॉइड की गोली', '06:00'], ['रविवार को नहीं, थायरॉइड की गोली सुबह 6 बजे', 'थायरॉइड की गोली', '06:00'], ['इंसुलिन 10 यूनिट सुबह 8 बजे', 'इंसुलिन', '10:00'], ['थायरॉइड की गोली 6 बजे नाश्ते से पहले और बीपी की गोली 9 बजे नाश्ते के बाद', 'थायरॉइड की गोली', '06:00'], ['थायरॉइड की गोली सुबह 6 बजे और रात 9 बजे', 'थायरॉइड की गोली', '06:00'], ['Amma ki thyroid ki goli subah 6 baje', 'thyroid ki goli', '06:00'], ['aaj BP ki goli raat 9 baje', 'BP ki goli', '21:00'],
  ['बीपीची गोळी 9 वाजता नको', 'बीपीची गोळी', '21:00'], ['थायरॉईडची गोळी नाश्त्याच्या आधी 6 वाजता', 'थायरॉईडची गोळी', '18:00'], ['ಬಿಪಿ ಮಾತ್ರೆ 9 ಗಂಟೆಗೆ ಬೇಡ', 'ಬಿಪಿ ಮಾತ್ರೆ', '21:00'], ['ಬಿಪಿ ಮಾತ್ರೆ ರಾತ್ರಿ ಊಟದ ನಂತರ 9 ಗಂಟೆಗೆ', 'ಬಿಪಿ ಮಾತ್ರೆ', '09:00'],
  ['பிபி மாத்திரை 9 மணிக்கு வேண்டாம்', 'பிபி மாத்திரை', '21:00'], ['இன்சுலின் 10 யூனிட் காலை 8 மணிக்கு', 'இன்சுலின்', '10:00'], ['பிபி மாத்திரை மதிய உணவுக்குப் பின் 1 மணிக்கு', 'பிபி மாத்திரை', '01:00'],
  ['బీపీ మాత్ర 9 గంటలకు వద్దు', 'బీపీ మాత్ర', '21:00'], ['బీపీ మాత్ర రాత్రి 9 గంటలకు, ఆదివారం వద్దు', 'బీపీ మాత్ర', '21:00'], ['ఇన్సులిన్ 10 యూనిట్లు ఉదయం 8 గంటలకు', 'ఇన్సులిన్', '10:00'], ['థైరాయిడ్ మాత్ర 6 గంటలకు టిఫిన్‌కు ముందు, బీపీ మాత్ర 9 గంటలకు టిఫిన్ తర్వాత', 'థైరాయిడ్ మాత్ర', '06:00'],
  ['প্রেশারের ওষুধ 9টায় খাবো না', 'প্রেশারের ওষুধ', '21:00'], ['প্রেশারের ওষুধ রাতের খাবারের পরে 9টায়', 'প্রেশারের ওষুধ', '09:00'], ['બીપીની ગોળી 9 વાગ્યે નહીં', 'બીપીની ગોળી', '21:00'], ['બીપીની ગોળી રાતના જમણ પછી 9 વાગ્યે', 'બીપીની ગોળી', '09:00'],
  ['la pastilla de la tensión a las 8 de la mañana menos los domingos', 'pastilla de la tensión', '08:00'], ['la pastilla de la tiroides a las 6 antes del desayuno y la pastilla para la tensión a las 9 después de la cena', 'pastilla de la tiroides', '06:00'], ['le comprimé pour la tension à 8 heures du matin sauf le dimanche', 'comprimé pour la tension', '08:00'], ['la compressa per la tiroide alle 6 prima di colazione', 'compressa per la tiroide', '18:00'], ['Tablette alle 12 Stunden um 8', 'Tablette', '08:00'], ['remédio no almoço às 13:00', 'remédio', '01:00'],
];
const ALL = [...SAID, ...ABROAD];
const same = (a: Awaited<ReturnType<typeof said>>, b: Awaited<ReturnType<typeof said>>): boolean => JSON.stringify({ ...a.out, names: '', silent: 0 }) === JSON.stringify({ ...b.out, names: '', silent: 0 }) && a.out.names === b.out.names;

test('a sentence about a medicine ends the same with a reader that leaves things out as with none, and never in silence', async () => {
  const wrong: string[] = []; for (const [text, what, time] of ALL) { const alone = await said(text), read = await said(text, [{ what, time }]); if (!same(alone, read)) wrong.push(`${text}\n  alone: ${alone.told}\n  read:  ${read.told}`); if (alone.out.silent || read.out.silent) wrong.push(`${text}: silent\n  ${alone.told}\n  ${read.told}`); }
  assert.equal(wrong.join('\n'), '');
});
// What the phone files by itself is filed with a reader too: a day of the reader's own must not turn it into a question either, or "every day" would begin on Sunday.
test('an hour, a day and a rhythm that nobody said are never filed: every one of them, beside five plain sentences', async () => {
  const wrong: string[] = []; for (const [text, what, right] of SAID.filter(([t]) => /^(?:Don't let me|Vitamin B12|thyroid tablet at 6 am (?:today|tomorrow)|iron tablet at 1)/.test(t))) { const alone = await said(text);
    for (const time of [right, right === '06:00' ? '18:00' : '20:00']) for (const repeat of ['', 'daily', 'weekly', 'weekdays']) for (const day of ['', 'today', 'sun']) { const read = await said(text, [{ what, time, repeat, day }]); if (read.out.silent || read.out.once > alone.out.once || (time === right && alone.out.filed.length && !read.out.filed.length) || (read.out.filed.length && JSON.stringify(read.out.filed) !== JSON.stringify(alone.out.filed))) wrong.push(`${text} [${time} ${repeat} ${day}]\n  alone: ${alone.told}\n  read:  ${read.told}`); } }
  assert.equal(wrong.join('\n'), '');
});
test('whatever a reader makes of the hour, the day and the rhythm, nothing is filed that the words do not say', async () => {
  const wild = fc.record({ i: fc.nat(ALL.length - 1), time: fc.constantFrom('', '00:00', '06:00', '09:00', '10:00', '12:00', '18:00', '21:00'), repeat: fc.constantFrom('', 'daily', 'weekly', 'weekdays'), day: fc.constantFrom('', 'today', 'tomorrow', 'sun', 'fri'), twice: fc.boolean() });
  await fc.assert(fc.asyncProperty(wild, async ({ i, time, repeat, day, twice }) => {
    const [text, what] = ALL[i], alone = await said(text), act = { what, time, repeat, day }, read = await said(text, twice ? [act, { ...act, time: '15:00' }] : [act]);
    // Asking more is allowed, filing something else is not. And what is asked rings.
    if (read.out.filed.length) assert.deepEqual(read.out.filed, alone.out.filed, `${text} ${JSON.stringify(act)}\n  alone: ${alone.told}\n  read:  ${read.told}`); assert.ok(!read.out.silent, `${text}: ${read.told}`);
  }), { numRuns: 400 });
});
