// The faults that two blind readers and the reviewers of the foundation found in our own code, one test each.
import './many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fact } from '@vidura/core';
import { ABROAD as HERE, CLAIMED } from '../src/abroad.ts';
import { COSTS_ABROAD } from '../src/costs-abroad.ts';
import { FIVE } from '../src/five.ts';
import { LAB_WORDS } from '../src/lab-words.ts';
import { LABS } from '../src/labs-in-five.ts';
import { RINGS } from '../src/rings-in-five.ts';
import { act, type Verb } from '../src/acts.ts';
import { parseAmount } from '../src/amounts.ts';
import { lineFaults } from '../src/check.ts';
import { adds, either, misspoken, plan, purse, quiet, told } from '../src/costs.ts';
import { advice } from '../src/limits.ts';
import type { Looked, Me, Weighed } from '../src/hands.ts';
import { type LineKey, onlyEnglish, say, voiceFor } from '../src/lines.ts';
import { CHOICE_FIVE, COSTS } from '../src/choice-lines.ts';
import { leaks, Mask } from '../src/mask.ts';
import { ends } from '../src/moments.ts';
import { blank, sealed } from '../src/sealed.ts';
import { grief, recall, weigh } from '../src/speak.ts';
import { claims, dated, forgets, partly } from '../src/told.ts';
import { dayAs } from '../src/tongues.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading, LINES } from './phone.ts';

/** Every fixed sentence in the five languages: what comes with each opening, and what is fetched. */
const ABROAD = { ...HERE, ...RINGS, ...FIVE, ...LABS, ...CHOICE_FIVE };

const run = (said: string, e: Engine, who = {}) => turn(said, e.hands('turn-1', who));
const today = '2026-12-17', people = (...names: string[]) => ({ places: [], people: names.map((name, i) => ({ id: `p${i}`, name })) });
const fact = (id: string, side: Fact['side'], kind: Fact['kind'], text: string, value?: Fact['value']): Fact => ({ id, side, kind, text, ...(value ? { value } : {}) }) as Fact;
const inr = (n: number) => ({ n, unit: 'INR' }) as Fact['value'];

// ---- Our own code
test('a title that opens with an everyday word is not a person', () => {
  for (const t of ['{F1} from New phone', '{F1} from Honeymoon fund', 'Winter coat, moved to {F1}', 'said: Old bike']) assert.equal(new Mask(me).hide(t), t);
  assert.equal(purse('New phone', me), 'the money for the new phone'); assert.equal(purse('Honeymoon fund', me), 'the honeymoon fund'); assert.equal(purse('the Goa fund', me), 'the Goa fund');
  assert.equal(told(fact('F1', 'yes', 'fund', '{F1} from New phone', inr(100)), me), '{F1} from the money for the new phone');
});
test('a German noun is not a name, and a German name still is', () => {
  const m = new Mask(people('Jule')); assert.equal(m.hide('hat Jule mir den Schlüssel zurückgegeben?'), 'hat P1 mir den Schlüssel zurückgegeben?'); assert.equal(m.hide('Neue Kaffeemaschine'), 'Neue Kaffeemaschine');
  assert.equal(new Mask(people('Tobias')).hide('Tobias braucht am Donnerstag das Auto'), 'P1 braucht am Donnerstag das Auto'); assert.equal(voiceFor('', 'Tobias braucht am Donnerstag das Auto').other, 'de');
  assert.match(new Mask(people()).hide('ich habe gestern Brigitte getroffen und mit ihr gegessen'), /gestern [PN]1 getroffen/);
});
test('number words are looked for in the language of the line, and in no other', () => {
  assert.deepEqual(lineFaults('Das kann ich nicht sagen, P1 hat ihn am {R1} mitgenommen.', ['R1'], [], [], 'de'), []); assert.deepEqual(lineFaults('As aulas das provas levam {F1}.', ['F1'], [], [], 'pt'), []);
  for (const [l, lang] of [['Das baar hua.', 'hi'], ['Es waren zwei Tage.', 'de'], ['Foram três vezes.', 'pt'], ['Sono due giorni.', 'it'], ['It was two days.', 'en']] as const) assert.ok(lineFaults(l, [], [], [], lang).includes('a count of its own'), l);
  assert.deepEqual(lineFaults('With class at 9, it costs {F1}.', ['F1'], [], ['tonight, i have class at 9'], 'en'), []); assert.ok(lineFaults('The film is at 9.', [], [], ['i have class at 9'], 'en').includes('a figure of its own'));
  assert.deepEqual(lineFaults('Teen baar.', [], [], ['3 times'], 'hi'), []);
});
test('"bucks" is money of the person\'s own, or it is asked', async () => {
  for (const [own, is] of [['CAD', 'CAD'], ['USD', 'USD'], ['INR', 'INR'], ['AUD', 'AUD']]) assert.deepEqual(parseAmount('22 bucks', own), { minor: 2200, currency: is });
  assert.ok(parseAmount('22 bucks', 'EUR')?.among?.length); assert.ok(parseAmount('300 kr', 'INR')?.among); assert.deepEqual(parseAmount('300 kr', 'SEK'), { minor: 30000, currency: 'SEK' }); assert.deepEqual(parseAmount('45 dollars', 'INR'), { minor: 4500, currency: 'USD' });
  const e = new Engine({ understand: reading(['spend', { what: 'knives', amount: '22 bucks', day: 'today' }]) }); const a = await run('knives sharpened, 22 bucks', e, { currency: 'EUR' });
  assert.equal(a.state, 'asking'); assert.equal(a.question?.text, 'Which currency is that?'); assert.equal(e.live.length, 0); assert.deepEqual(a.question?.options.map((o) => o.deeds?.[0].money?.currency), ['USD', 'CAD', 'AUD', 'EUR']);
});
test('a name with something glued to it is hidden, in every language here', () => {
  const k = people('Élodie', 'Elena', 'Kiran', 'Anna');
  for (const s of ["chez les parents d'Élodie", 'chez les parents d’Élodie', "qu'Élodie vienne", "cena dall'Elena", "la festa dell'Anna", "casa d'Elena", "la casa de l'Anna", "Kiran'ın parası", "Kiran'll come", 'kiranko 500 diye', "l'Anna i d'en Kiran", "chez Élodie's"]) { const m = new Mask(k), h = m.hide(s); assert.doesNotMatch(h, /élodie|elena|kiran|anna(?!s)/iu, h); assert.deepEqual(leaks(h, k), [], h); assert.equal(m.show(h).text.toLowerCase(), s.toLowerCase()); }
  for (const s of ["l'amore non basta", "c'est l'heure d'aller", "all'aeroporto", "aujourd'hui"]) assert.equal(new Mask(k).hide(s), s);
  assert.ok(leaks('kiranko 500 diye', k).includes('person'));
});
test('a dose that is refused gets the line about medicines, and a reading the one about readings', async () => {
  const line = async (s: string) => (await run(s, new Engine({ understand: reading(['cannot', { what: 'medical' }]) }))).line;
  for (const s of ['how much amoxicillin for a 30 kilo kid', 'quanta tachipirina posso dare al bimbo? ha 4 anni']) assert.match((await line(s))!, /medicine/, s);
  assert.match((await line('mi tensión 150/95, ¿es mala?'))!, /medidas/); assert.match((await line('is 6.1 bad for sugar'))!, /readings/);
});
test('numbers and secrets that must not travel are caught, however they are written', async () => {
  const caught: [string, string][] = [['My passport is N1234567', 'passport'], ['passport no N 1234567', 'passport'], ['voter id ABC1234567', 'voter'], ['gst 29ABCDE1234F1Z5', 'gst'], ['PAN A B C P E 1 2 3 4 F', 'pan'], ['atm pin: 4 8 2 1', 'code'], ['locker code 4821', 'lock'], ['the cvv on the card: one two three', 'code'], ['pin is chaar aath do ek', 'code'], ['pin double four seven one', 'code'], ['the code is blue42', 'code'],
    ['password hunter', 'password'], ['my gmail password is Sunshine', 'password'], ['la contraseña es girasol', 'password'], ['mot de passe tournesol', 'password'], ['पासवर्ड hunter2', 'password'], ['card four one one one one one one one one one one one one one one one', 'card'], ['aadhaar two three four five six seven eight nine zero one two three', 'aadhaar']];
  for (const [s, kind] of caught) {
    assert.equal(sealed(s)[0]?.kind, kind, s); assert.ok(leaks(s, me).length, s); const e = new Engine(), a = await run(s, e); assert.equal(a.state, 'stopped', s); assert.equal(e.sent.length, 0, s);
    const secret = sealed(s)[0].text; assert.ok(!a.keep.includes(secret), a.keep); assert.ok(!blank(s).includes(secret));
  }
  for (const s of ['my number is nine eight four five zero one two three four five', 'mera number nau aath chaar paanch shunya ek do teen chaar paanch']) { const m = new Mask(me), h = m.hide(s); assert.match(h, /PHONE1$/); assert.equal(m.show(h).text, s); assert.ok(leaks(s, me).includes('number')); }
});
test('an everyday sentence with a code, a pin or a password in it is left alone', () => {
  for (const s of ['reset my gmail password tomorrow', 'pin code 560001', 'pin the note to the board', 'pin me 200 rupees', 'the pin is bent', 'update passport by the 14th', 'passport form 1500', 'the code is broken', 'code is due friday', 'write code is what i do', 'dress code is formal', 'discount code is SAVE20', 'gym at 6 7 8 9 pick one', 'do teen din mein', 'password bhool gaya', 'gst 18% on 4500', 'one two one two', 'due 2026-12-17']) { assert.deepEqual(sealed(s), [], s); assert.ok(!leaks(new Mask(me).hide(s), me).length, s); }
});

// ---- Languages
/** Lines that came after the owner's word of 27 December 2026: English first, and other languages later (#183). They are said in English everywhere. */
const SINCE = new Set(['detailLeft', 'englishFirst', 'englishKept', 'ringsAsBefore']);
const TURN: LineKey[] = Object.keys(ABROAD) as LineKey[];
test('every line that a turn can say, and every cost, is there in each language we claim', async () => {
  const fs = await import('node:fs'), said = new Set(['turn', 'answered', 'speak', 'costs', 'confirm'].flatMap((f) => [...fs.readFileSync(new URL(`../src/${f}.ts`, import.meta.url), 'utf8').matchAll(/\bsay\(([^)]*?)['"](\w+)['"](?: : ['"](\w+)['"])?/g)].flatMap((m) => [m[2], m[3]]).filter((k): k is string => Boolean(k) && k in LINES)));
  assert.ok(said.size > 70); for (const k of said) assert.ok(SINCE.has(k) || TURN.includes(k as LineKey), `${k} is missing in abroad.ts`); for (const k of Object.keys(COSTS)) assert.ok(k in COSTS_ABROAD, k);
  const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const [k, row, en] of [...Object.entries(ABROAD).map(([k, r]) => [k, r, (k in LAB_WORDS ? LAB_WORDS[k as keyof typeof LAB_WORDS] : LINES[k as LineKey]).en] as const), ...Object.entries(COSTS_ABROAD).map(([k, r]) => [k, r, COSTS[k as keyof typeof COSTS].en] as const)]) { assert.equal(row.length, CLAIMED.length, k); for (const s of row) { assert.ok(s.trim(), k); assert.doesNotMatch(/^untold(Bare)?$/.test(k) ? s.replace(';', ',') : s, /[!;—–]|\p{Extended_Pictographic}/u, k); if (k !== 'rereadChanged') assert.equal(slots(s), slots(en), `${k}: ${s}`); } }
});
test('a fixed line comes in the language of the question, and a language we only read is named', async () => {
  assert.equal(say('kept', {}, voiceFor('', 'ayer pagué la luz con mi hermana')), 'Guardado.'); assert.equal(say('kept', {}, voiceFor('', 'gestern habe ich mit der Bahn bezahlt')), 'Ist aufgehoben.');
  const pl = voiceFor('', 'kupić ten używany rower za 900 zł?'); assert.equal(pl.other, undefined); assert.equal(onlyEnglish(pl), 'I read Polish, but I can only answer in English so far.'); assert.equal(onlyEnglish(voiceFor('', 'paid 600 for lunch')), '');
  const none: Looked = { found: [{ id: 'a', at: '2026-10-28', from: 'said', text: 'Jule hat meinen Ersatzschlüssel mitgenommen' }], sums: [], missing: [] }, h = { ...new Engine().hands(), send: async () => ({ ok: false as const, why: 'late' as const }) };
  assert.equal((await recall('hat Jule mir den Schlüssel zurückgegeben?', none, h, new Mask(h.me), h.send, voiceFor('', 'hat Jule mir den Schlüssel zurückgegeben?'))).line, '28. Oktober: "Jule hat meinen Ersatzschlüssel mitgenommen"');
});
test('a day with an hour is said, and not filled into a form', () => {
  for (const [c, day, at] of [['es', 'lunes por la tarde', '2026-12-21T18:00'], ['it', 'domenica mattina', '2026-12-20T10:00'], ['fr', 'ce soir', '2026-12-17T19:00'], ['de', 'Montagabend', '2026-12-21T18:00'], ['pt', 'amanhã de manhã', '2026-12-18T09:00']]) assert.equal(dayAs(c, at, today), day);
});

// ---- The form of a choice
const w = (...facts: Fact[]): Weighed => ({ facts, ways: [{ id: 'W1', moves: [] }] });
const answer = async (said: string, x: Weighed, line?: string) => { const e = new Engine({ weigh: { line: line ?? 'x', quote: '' } }), h = e.hands(); return { ...await weigh(said, x, h, new Mask(h.me), h.send, voiceFor('', said)), asked: e.sent.find((s) => s.job === 'weigh')?.input as Record<string, string> | undefined }; };
test('a second loss is found by code, or there is no second sentence', async () => {
  const boots = w(fact('F1', 'yes', 'fund', '{F1} from New bike', inr(13800)), fact('F2', 'no', 'without', 'Boots'));
  assert.equal(plan(boots, 'those boots are 40% off. get em?').form, 'one'); assert.ok(adds(fact('F1', 'no', 'without', 'The family. Everyone will be there.'), 'do we go for the barsi')); assert.ok(!adds(fact('F1', 'no', 'without', 'Movie with Élodie'), 'movie tonight w elodie?'));
  for (const s of ['Leaving them means going without the boots.', 'Without them you go without them.', 'Saying no means no boots.']) assert.equal((await answer('those boots are 40% off. get em?', boots, `The boots set the new bike back by {F1}. ${s}`)).line, 'The boots set the new bike back by ₹138.');
  assert.equal(quiet('Le scarpe costano {F1}. Altrimenti resti senza.', true), 'Le scarpe costano {F1}.');
  const shift = w(fact('F1', 'yes', 'skipped', 'Swim, this time'), fact('F2', 'no', 'less', '{F2} less for the boat fund', inr(500000))); assert.equal(plan(shift, 'take the extra shift?').form, 'two'); assert.match((await answer('take the extra shift?', shift)).asked!.form, /what is lost otherwise, F2/);
});
test('this or that is not a yes or no to the first', async () => {
  for (const [s, code] of [['blue or green napkins', 'en'], ['praia ou piscina no domingo?', 'pt'], ['train ya bus?', 'en'], ['Kaffee oder Tee?', 'de'], ['rojo o azul?', 'es']]) assert.ok(either(s, code), s);
  for (const [s, code] of [['should i go or not', 'en'], ['ja oder nein?', 'de'], ['jaun ya nahi', 'en'], ['is it too soon or what', 'en'], ['¿voy al concierto?', 'es'], ['posso ir?', 'pt']]) assert.ok(!either(s, code), s);
  const a = await answer('praia ou piscina no domingo?', w(fact('F1', 'no', 'without', 'Praia'))); assert.ok(a.asked!.form.startsWith('two things, and nothing on record')); assert.equal(a.asked!.facts, undefined, 'there is no fact to give'); assert.ok(a.bare); assert.equal((await answer('praia ou piscina no domingo?', w(fact('F1', 'no', 'without', 'Praia')), 'A tarde tem espaço {F9}.')).line, 'Qualquer um dos dois serve. Nada depende disso.');
});
test('a clash they told is not told back', async () => {
  const x: Weighed = { ways: [], facts: [fact('F1', 'yes', 'clash', 'Clinic is at the same hour'), fact('F2', 'no', 'without', "Kiran's match")] }, said = 'kirans match is sat at 11 and im in clinic till 2';
  assert.equal(plan(x, said).form, 'told'); assert.equal((await answer(said, x, "The clinic is at the same hour as Kiran's match.")).line, 'Could someone else take one of the two, or could one be earlier?'); assert.equal((await answer(said, x, 'Could anyone cover the clinic for an hour or so?')).line, 'Could anyone cover the clinic for an hour or so?');
  assert.notEqual(plan(x, 'can i go to the match').form, 'told'); assert.equal(plan({ ways: [], facts: [fact('F1', 'yes', 'clash', 'School pick-up is at the same hour')] }, 'interview at 4 and also pickup at 4').form, 'told');
  assert.equal(quiet('Your neck hurts at that table, I hear, and the desk takes {F1}.', true), 'Your neck hurts at that table, and the desk takes {F1}.');
});
test('where somebody died and nothing hangs on it, nothing is weighed and nothing is drawn', async () => {
  const a = await answer('tenzin asked if i want her red scarf since the funeral', w(fact('F1', 'no', 'without', 'Her red scarf'))); assert.equal(a.line, 'That can wait. Nothing needs deciding now.'); assert.ok(a.bare); assert.equal(a.asked, undefined);
  const e = new Engine({ understand: reading(['choice', { what: 'her red scarf' }]) }); e.more.futures = async () => w(fact('F1', 'no', 'without', 'Her red scarf')); const t = await run('do i keep her red scarf from the funeral', e); assert.equal(t.state, 'done'); assert.equal(t.order, undefined, 'no cards, and no button to buy');
  const b = await answer('should i give the priest 2000 for the funeral', w(fact('F1', 'yes', 'fund', '{F1} from the Goa fund', inr(200000))), 'The priest can have {F1}, out of the Goa fund.'); assert.match(b.line, /Goa fund/); assert.ok(b.bare, 'money is said in the line, and no card asks for it');
  const left = async (names: Me['people']) => { const e = new Engine({ weigh: { line: 'Nothing stands in the way.', quote: '' } }), h = e.hands('t', { people: names }); return weigh('should i clear out his room this weekend', { facts: [], ways: [{ id: 'W1', moves: [] }] }, h, new Mask(h.me), h.send, voiceFor('', 'should i')); };
  assert.equal((await left([{ id: 'a', name: 'Rono', is: 'late brother' }])).line, 'That can wait. Nothing needs deciding now.'); assert.equal((await left([{ id: 'a', name: 'Rono', is: 'brother' }])).bare, undefined);
  const shop = w(fact('F1', 'yes', 'fund', '{F1} from the stock money', inr(650000)), fact('F2', 'yes', 'moved', "Asha's delivery, moved to {F2}", { at: '2026-12-19T09:00' } as Fact['value']), fact('F3', 'no', 'without', 'The burial, with the family')); const s = await answer('close the shop for the burial?', shop, '');
  assert.equal(s.line, "Asha's delivery can move to Saturday morning and ₹6,500 comes out of the stock money.", 'no card says the money, so the line does'); assert.match(s.asked!.form, /^one sentence/, 'who will be there is not told to a mourner');
  assert.ok(!grief('x ray machine died. fix it or shut for a week')); assert.ok(grief('his uncle died'));
});
test('a question that names nothing asks what', async () => {
  assert.equal((await answer('should i just do it', { facts: [], ways: [] })).line, 'Do what?'); assert.equal((await answer('karun ya rehne dun', { facts: [], ways: [] })).line, 'Kya karna hai?');
  const e = new Engine({ understand: reading(['choice', {}]) }), a = await run('should i just do it', e); assert.equal(a.state, 'asking'); assert.equal(a.question?.text, 'Do what?');
});
test('what never comes in does not go anywhere', () => {
  const f = [fact('F2', 'no', 'less', "{F2} less for the college fund", inr(100))]; assert.ok(misspoken('A week shut, {F2} would go to the college fund.', f, '', false).length); assert.deepEqual(misspoken('A week shut is {F2} less for the college fund.', f, '', false), []);
});

// ---- The past
test('days that somebody promised are counted by code', async () => {
  assert.equal(ends('they say the money comes back in 15 days', '2026-12-02'), today); assert.equal(ends('dentro de dos semanas', '2026-12-03'), undefined);
  // Counted from something else, whose day nobody told: no day at all.
  for (const s of ['Landlord: deposit back within 30 days of leaving, minus painting', 'the deposit comes within two weeks after the handover', 'once you move out the money comes in 30 days', 'el depósito vuelve dentro de 30 días después de salir', 'die Kaution kommt in 30 Tagen nach dem Auszug', 'la caution revient dans 30 jours après le départ', 'ghar chhodne ke baad 30 din mein paisa milega']) assert.equal(ends(s, '2026-12-02'), undefined, s);
  assert.equal(ends('it is due in 15 days from today', '2026-12-02'), today); assert.equal(ends('15 din mein paisa milega', '2026-12-02'), today); assert.equal(ends('15 din mein milega', '2026-12-02'), today); assert.equal(ends('within two weeks', '2026-12-03'), today); assert.equal(ends('it was 15 days ago', '2026-12-03'), undefined);
  const e = new Engine({ recall: { line: 'Not that I can see. The {R1a} days end {R1x}.', show: ['R1'], enough: 'no' } }), h = e.hands(), l: Looked = { found: [{ id: 'a', at: '2026-12-02', from: 'said', text: 'the hall says the advance comes back in 15 days' }], sums: [], missing: [] };
  assert.equal((await recall('did the hall send the advance back', l, h, new Mask(h.me), h.send, voiceFor('', 'did it'))).line, 'Not that I can see. The 15 days end today.');
});

// ---- Reading
const said = (verb: Verb, what: string, more = {}) => ({ acts: [act(verb, { what, ...more })], unsure: 'none' as const });
test('a part that is done never closes the whole', () => {
  for (const s of ['audit file 2 of 6 branches done', 'corrigi 40 provas, ainda faltam 62', 'papers done, 12 to go', 'half the papers done', 'he corregido 20, me quedan 12', '40 copies check ho gayi, 22 baaki', 'chapter 3 out of 5 done', 'zwei Kapitel fertig, noch 5']) assert.equal(partly(said('done', s.split(',')[0]), s).acts[0].do, 'log', s);
  for (const s of ['aaj 3 mein se 1 deewar paint ki', 'zwei von fünf Fenstern geputzt', 'duas de seis provas corrigidas', 'painted three of the 4 walls']) assert.equal(partly(said('done', 'balcony'), s).acts[0].do, 'log', s);
  for (const s of ['rent done', 'gym done, 40 minutes', 'called the plumber, done', 'paid 2 of them', 'water bill done, 5 days early', '6 of 6 done']) assert.equal(partly(said('done', s.split(',')[0]), s).acts[0].do, 'done', s);
  const two = { acts: [act('done', { what: 'rent' }), act('done', { what: 'audit file 2 of 6' })], unsure: 'none' as const }; assert.deepEqual(partly(two, 'rent done, audit file 2 of 6 done').acts.map((a) => a.do), ['done', 'log']);
});
test('what was said with a date keeps the date', () => {
  const a = dated(said('words', 'x'), 'flat ka agreement 31 ko khatam, makaan malik 2 hazaar badhana chahta hai', '2027-08-12').acts; assert.equal(a[0].do, 'event'); assert.equal(a[0].day, '2027-08-31'); assert.equal(a[1].do, 'words', 'and the rest is kept');
  assert.equal(dated(said('words', 'x'), 'ahonas bday is the 14th', '2027-05-28').acts[0].day, '2027-06-14'); { const [last] = dated(said('task', 'renew car insurance', { until: '2026-12-28' }), 'renew car insurance before the 28th', today).acts; assert.deepEqual([last.day, last.until], ['', '2026-12-28'], 'a last day is no day it is planned for (#75, 26)'); }
  assert.equal(dated(said('task', 'send the form', { until: '2026-12-28', time: '17:00' }), 'send the form by the 28th at 5 pm', today).acts[0].day, '2026-12-28', 'with an hour it is that hour, and rings');
  assert.equal(dated(said('task', 'Blumen gießen'), 'nächste Woche seine Blumen gießen', today).acts[0].day, 'next-week'); assert.equal(dated(said('words', 'x'), 'papa died on the 14th', today).acts[0].do, 'words'); assert.equal(dated(said('words', 'x'), 'paid 31 rs', today).acts[0].do, 'words');
});
test('taking words back is not ticking off, and a claim is not a message', () => {
  const r = forgets(said('done', 'owing me', { who: 'Kiran' }), 'forget what i said abt kiran owing me, he paid it back'); assert.equal(r.acts[0].do, 'forget'); assert.equal(r.acts[0].what, 'kiran owing me'); assert.equal(forgets(said('words', 'x'), 'forget the thing about Kiran and the keys').acts[0].do, 'forget'); assert.equal(forgets(said('task', 'milk'), "don't forget what to buy").acts[0].do, 'task');
  for (const verb of ['task', 'words', 'receive'] as Verb[]) assert.equal(claims(said(verb, 'x'), 'get my money back off the train folk, they charged me twice').acts.at(-1)!.what, 'refund', verb); assert.equal(claims(said('task', 'x', { day: 'friday' }), 'get my deposit back from the gym on friday').acts.length, 1);
  assert.equal(advice('shd i put the 18k in gold or an fd till i need it'), 'invest');
  assert.equal(claims(said('cannot', 'message'), 'get my money back off the train folk').acts[0].what, 'refund'); assert.equal(claims(said('cannot', 'message'), 'tell kiran i am late').acts[0].what, 'message');
});

// ---- What the readers of the fourth set found
test('a bare day in an old note is counted from the day it was said, and a line may not repeat it as if it were now', async () => {
  const { bareDays } = await import('../src/moments.ts');
  assert.deepEqual(bareDays('le presté la jaula a la vecina, la trae el lunes', '2027-07-14', 'es').map((d) => d.day), ['2027-07-19']); assert.deepEqual(bareDays('trois livres, à rendre le 8', '2027-11-17', 'fr').map((d) => d.day), ['2027-12-08']);
  assert.deepEqual(bareDays('she brings it back tomorrow, or on friday', '2026-07-14').map((d) => d.day), ['2026-07-17', '2026-07-15']); for (const s of ['paid it last monday', 'every friday', 'on the 5 floor', 'esta mañana por la mañana', 'due 8 december']) assert.deepEqual(bareDays(s, '2026-07-14', 'es').filter((d) => !/mañana/.test(d.words)), [], s);
  const l: Looked = { found: [{ id: 'a', at: '2026-07-14', from: 'said', text: 'lent the cage to the neighbour, she brings it back on monday' }], sums: [], missing: [] }, e = new Engine(), h = e.hands();
  const line = async (line: string) => (await recall('who has the cage', l, h, new Mask(h.me), async (_, i) => { assert.match(JSON.stringify(i), /R1y/); return { ok: true, out: { line, show: ['R1'], enough: 'yes' } }; }, { address: '' })).line;
  assert.doesNotMatch(await line('The neighbour, and she brings it back on Monday.'), /^The neighbour/); assert.match(await line('The neighbour. She was to bring it back on {R1y}.'), /on 20 July/);
});
test('told of a clash in any words, two wishes with no "or", and a death without its word', () => {
  const clash = [fact('F1', 'yes', 'clash', 'Bride in Jalandhar is at the same hour'), fact('F2', 'no', 'without', 'Bride in Ludhiana')]; assert.equal(plan({ facts: clash, ways: [] }, 'two brides, same saturday, same hour. i said yes to both').form, 'told');
  assert.ok(misspoken('The bride in Ludhiana falls at the very same hour as the bride in Jalandhar.', clash, 'two brides, same saturday, same hour', false).length);
  assert.ok(either('anvi wants pizza sameer wants dosa. what do we eat')); assert.ok(grief('first diwali without him. lights or no lights')); assert.ok(!grief('first run without music'));
});
test('a title of one word may be a van: the model gets it in quotation marks and bends it', () => {
  assert.equal(told(fact('F1', 'yes', 'fund', '{F1} from Ute', inr(100)), me), '{F1} from the money for "ute"'); assert.equal(told(fact('F1', 'yes', 'fund', '{F1} from Goa fund', inr(100)), { people: [], places: [] }), '{F1} from the Goa fund');
});
test('a day they named in a hurry or in their own language may stand in the answer', async () => {
  const { daysNamed } = await import('../src/moments.ts'); assert.equal(daysNamed('cover her counter tmrw'), 'tomorrow'); assert.equal(daysNamed('fika hos mormor på söndag eller ut på skidor', 'sv'), 'sunday'); assert.equal(daysNamed('il pranzo di lunedì', 'it'), 'monday'); assert.equal(daysNamed('lunch at two'), '');
});
test('a doubt that nothing hangs on is not asked about', async () => {
  const e = new Engine({ understand: { ...reading(['words', { what: '10 ml to a litre, only the roses' }]), unsure: 'meaning' } }), a = await run('10 ml to a litre, only the roses', e); assert.notEqual(a.state, 'asking');
});
