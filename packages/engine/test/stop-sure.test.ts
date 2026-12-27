// A medicine is stopped at once only when the sentence is nothing but the stop, its name and words that change nothing. Every other word, and every day that is not today, asks, and it rings until there is an answer (the LEAD's rule of 23 December).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: 'Metformin', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life(at: string, ...recs: Rec[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-22') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at); e.tick();
  /** Every dose that is still to be rung for, until the middle of February. */
  const left = () => e.store.between(DAY, '2027-02-15').filter((h) => h.act === 'do' && h.state === 'planned' && isDose(e.store, h)).map((h) => h.when.start!.slice(5));
  /** The sentence with a reading given by hand, as a model would give it, or without one: then the phone reads it alone. */
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; if (by.length) await e.run({ do: 'connect', source: 'model', on: true }); const was = left(), a = await e.say(words); return { ...a, was, gone: was.length - left().length }; };
  const tap = async (id: string, label: string) => { const v = await e.once('turn', { id }), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  return { e, left, say, tap };
}
type Turn = { id: string; line?: string; question?: { text: string; options: { label: string }[] } };
const labels = (t: Turn) => t.question?.options.map((o) => o.label), DAYS: Partial<Act>[] = [{}, { day: 'today' }, { day: 'tomorrow' }, { day: '2027-02-01' }];

const ODD = ['Stop Metformin for a few days', 'Stop Metformin temporarily', 'Stop Metformin after the operation', 'Stop Metformin later', 'Stop Metformin until 20 December', 'Stop Metformin for two days', 'Stop Metformin from February', 'Stop Metformin after today', 'Stop Metformin for now', 'Stop Metformin just today', 'Stop Metformin for tonight only', 'Metformin stop', 'Stop Metformin...', 'No more Metformin tablets', 'Stop the Metformin alarm', 'Stop Metformin when the strip is over', 'Stop Metformin or Thyronorm', 'Never stop Metformin', 'Do not skip Metformin tomorrow', 'Stop skipping Metformin', 'Metformin stopped', 'Metformin reminder stopped', 'Asha stopped Metformin', 'Maybe stop Metformin', 'Stop Metformin for Amma', 'Metformin xyzzy band karo', 'Stop Metformin xyzzy',
  'Metformin kuch din band karo', 'kal Metformin mat chhodna', 'मेटफॉर्मिन कुछ दिन बंद करो', 'మెట్‌ఫార్మిన్ కొన్ని రోజులు ఆపు', 'மெட்ஃபார்மின் சில நாட்கள் நிறுத்து', 'Deja la Metformin por ahora', 'Pare Metformin por alguns dias', "N'arrête pas Metformin", 'Arrête Metformin quelques jours', 'Stoppe Metformin für ein paar Tage', 'Smetti Metformin per qualche giorno'];
test('a word that is left over beside the stop and the name asks, whatever a model read, and it rings on', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ODD) for (const m of DAYS) { const l = life(at, ...ONE()), t = await l.say(words, A('drop', m)); assert.equal(t.gone, 0, `${words}, read as ${JSON.stringify(m)} at ${at}: ${t.line}`); }
  // Alone, the phone asks or leaves it unread.
  for (const words of ODD) { const l = life('10:00', ...ONE()); assert.equal((await l.say(words)).gone, 0, words); }
});
test('a number is a word that is left over, whatever it is written with: it asks, and it rings on', async () => {
  const signs = ['½', '८', '²', '①', 'Ⅱ', '⅓', '８', '٨', '㊿', '൰', '5', '五']; for (const at of ['10:00', '20:05']) for (const x of signs) for (const s of [`Stop ${x} Metformin`, `Stop Metformin ${x}`, `Stop ${x}Metformin`]) for (const m of [{}, { day: 'today' }]) { const l = life(at, ...ONE()), t = await l.say(s, A('drop', m)); assert.equal(t.gone, 0, `${s} at ${at}: ${t.line}`); }
  { const l = life('10:00', ...ONE()); assert.equal((await l.say('Skip ½ Metformin tonight', A('drop', { day: 'today' }))).gone, 0); }
  // By dice: any sign for a number, anywhere in the sentence.
  const all: string[] = []; for (let c = 0x80; c < 0x1ffff; c++) if (!(c >= 0xd800 && c < 0xe000)) { const x = String.fromCodePoint(c); if (/\p{N}/u.test(x)) all.push(x); }
  for (let i = 0; i < 120; i++) { const x = all[(i * 7919) % all.length], s = [`Stop ${x} Metformin`, `${x} stop Metformin`, `Stop Metformin ${x}`][i % 3], l = life('10:00', ...ONE()), t = await l.say(s, A('drop')); assert.equal(t.gone, 0, `${s} (${x.codePointAt(0)!.toString(16)}): ${t.line}`); }
});
test('nothing but the stop and its name stops it at once, in every language that is answered', async () => {
  for (const words of ['Stop Metformin', 'Please stop Metformin', 'Stop Metformin now', 'Stop taking my Metformin', 'Stop the reminder for Metformin', 'I stopped Metformin', 'No more Metformin', 'Metformin band karo', 'Metformin band kar do', 'मेटफॉर्मिन बंद करो', 'Stoppe Metformin bitte']) {
    const l = life('10:00', ...ONE()), t = await l.say(words, A('drop')); assert.deepEqual([t.gone > 0, t.question?.text], [true, undefined], words);
  }
  // These are read as today's by an older rule, or asked with "Which one?". Nobody said "today", so it is asked, and never taken for one dose or for all.
  for (const words of ['Deja de tomar Metformin', 'Deja la Metformin, por favor', 'Pare Metformin', "Arrête Metformin s'il te plaît", 'Smetti di prendere Metformin']) { const l = life('10:00', ...ONE()), q = await l.say(words, A('drop')); assert.deepEqual([q.gone, q.state], [0, 'asking'], words); }
  const l = life('10:00', ...ONE()); await l.say('Stop Metformin', A('drop')); assert.deepEqual(l.left(), []);
  const by = life('10:00', ...medicine('Evening tablet', '20:00')); await by.say('Stop the evening tablet', A('drop', { what: 'Evening tablet' })); assert.deepEqual(by.left(), [], 'its own name is no riddle');
});
test('the question says that it still rings, "Stop it for good" stops it and "Leave it" does not', async () => {
  const l = life('20:05', ...ONE()); let t: { id: string; line?: string; question?: { text: string; options: { label: string }[] } } = await l.say('Stop Metformin for a few days', A('drop')); assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label)], ['Metformin still rings. Only this once, or for good?', ['Leave out today, 20:00', 'Stop it for good', 'Leave it']]);
  await l.tap(t.id, 'Stop it for good'); assert.deepEqual(l.left(), []);
  const no = life('10:00', ...ONE()), was = no.left(); t = await no.say('Stop Metformin for a few days', A('drop')); await no.tap(t.id, 'Leave it'); assert.deepEqual(no.left(), was);
  // One of two hours: the question names it, and the other rings on.
  const two = life('07:00', ...TWO()); t = await two.say('Stop the evening Metformin for a while', A('drop')); assert.equal(t.question?.text, 'Metformin, 20:00 still rings. Only this once, or for good?'); await two.tap(t.id, 'Stop it for good'); assert.ok(two.left().length > 1 && two.left().every((x) => x.endsWith('08:00')));
});
test('after "Which one?" the same rule asks, and two medicines are asked about one after the other', async () => {
  const both = () => [...ONE(), ...medicine('Thyronorm', '07:00')];
  for (const [words, m] of [['Stop my tablet before the scan', { day: '2027-02-01' }], ['Stop my tablet for a few days', {}]] as [string, Partial<Act>][]) { const l = life('10:00', ...both()), was = l.left(), t = await l.say(words, A('drop', { what: 'tablet', ...m })); assert.equal(t.question?.text, 'Which one?', words); const then = await l.tap(t.id, 'Metformin'); assert.deepEqual([l.left(), then.question?.text], [was, 'Metformin still rings. Only this once, or for good?'], words); }
  const l = life('10:00', ...both()), t = await l.say('Stop Metformin and Thyronorm', A('drop'), A('drop', { what: 'Thyronorm' })); assert.equal(t.gone, 0); const next = await l.tap(t.id, 'Stop it for good'); assert.match(next.question?.text ?? '', /^Thyronorm still rings/); assert.ok(l.left().every((x) => x.endsWith('07:00')) && l.left().length > 0);
});
test('a day that is not today is asked: "Skip it tomorrow" names the day, and only that day is left out', async () => {
  // Since decision 153 a day that is read for certain is said back with the day it rings again (dose-off.test.ts holds the words).
  const l = life('10:00', ...ONE()), t = await l.say('Skip Metformin tomorrow', A('drop', { day: 'tomorrow' })); assert.deepEqual([t.gone, t.question?.text], [0, 'Metformin: off on Thu 24 Dec. It rings again on Fri 25 Dec. Is that right?']); await l.tap(t.id, 'Yes'); assert.deepEqual(l.left().slice(0, 3), ['12-23T20:00', '12-25T20:00', '12-26T20:00']);
  // The reader wrote another day than the one that was said: that day is on no button.
  const other = life('10:00', ...ONE()), q = await other.say('Skip Metformin tomorrow', A('drop', { day: '2027-02-01' })); assert.deepEqual([q.gone, /Feb/.test(JSON.stringify(q.question))], [0, false]);
  // Nothing in the sentence says a day, and the reader has one.
  for (const words of ['Stop Metformin', 'Skip Metformin']) { const x = life('10:00', ...ONE()); assert.equal((await x.say(words, A('drop', { day: '2027-02-01' }))).gone, 0, words); }
});
test('another day read as a dose that was left out takes nothing from tonight', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ['I will not take Metformin tomorrow', 'No Metformin next week', "I won't take Metformin for a few days", 'main kal Metformin nahi lunga', 'No Metformin in February']) for (const m of DAYS) { const l = life(at, ...ONE()), t = await l.say(words, A('log', m)); assert.equal(t.gone, 0, `${words} ${JSON.stringify(m)} ${at}: ${t.line}`); }
  for (const words of ['I skipped Metformin', 'aaj Metformin nahi li', 'I missed the 8 pm Metformin']) { const l = life('20:05', ...ONE()), t = await l.say(words, A('log')); assert.deepEqual([t.gone, t.question], [1, undefined], words); }
});
test('"today" beside a stop is today\'s dose and never all of them, also after "Which one?" and when the reader lost the day', async () => {
  for (const words of ['Stop Metformin today', 'No more Metformin today', 'Cancel Metformin today', "Stop today's Metformin", 'Metformin aaj band karo', 'aaj ki Metformin band karo', 'आज मेटफॉर्मिन बंद करो', 'Stoppe Metformin heute', 'Deja Metformin hoy', 'Pare Metformin hoje', "Arrête Metformin aujourd'hui", 'Smetti Metformin oggi']) for (const m of [{}, { day: 'today' }]) {
    const l = life('10:00', ...ONE()), t = await l.say(words, A('drop', m)); assert.ok(t.gone <= 1, `${words}: ${t.line}`); assert.ok(l.left().includes('12-24T20:00'), words);
  }
  const l = life('10:00', ...ONE()); assert.equal((await l.say('Stop Metformin today', A('drop'))).gone, 1, 'plainly said, it is done');
  const both = life('10:00', ...ONE(), ...medicine('Thyronorm', '07:00')), t = await both.say('Stop my tablet today', A('drop', { what: 'tablet' })); await both.tap(t.id, 'Metformin'); assert.ok(both.left().includes('12-24T20:00'));
});
/** Nothing here says that this one dose is left out, today, by the one who speaks. The reading is "left out" each time. */
const NOT_THIS = ['No Metformin', 'No Metformin over the weekend', 'No Metformin at Christmas', 'No Metformin before the scan', 'No Metformin after the operation', 'Skip Metformin when fasting', 'weekend pe Metformin nahi lena', 'Diwali par Metformin nahi', 'व्रत के दिन मेटफॉर्मिन नहीं', 'Nas férias não tomo Metformin', 'Pas de Metformin à Noël', 'Am Wochenende kein Metformin', 'In vacanza non prendo Metformin', 'ninna Metformin vesukoledu', 'Ayer no tomé Metformin', 'Hier je n\'ai pas pris Metformin', 'Gestern habe ich Metformin nicht genommen', 'There is no Metformin left', 'I forgot to buy Metformin', 'Asha did not take Metformin', 'पापा ने मेटफॉर्मिन नहीं ली', 'I nearly missed Metformin'];
/** What became of today's dose. A reader who writes "taken" is another matter (decision 152), so here it only must not be left out. */
const tonight = (l: ReturnType<typeof life>) => l.e.store.between(DAY, DAY).filter((h) => h.act === 'do' && isDose(l.e.store, h)).map((h) => h.state);
test('an empty box leaves nothing out: "have" is small only beside a word that tells of a dose', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ['I have no Metformin tonight', 'Today I have no Metformin', 'I have no Metformin', 'Ich habe heute kein Metformin', 'Oggi non ho Metformin']) for (const by of [A('log'), A('drop'), A('drop', { day: 'today' })]) {
    const l = life(at, ...ONE()), t = await l.say(words, by); assert.deepEqual(tonight(l), ['planned'], `${words}, read as ${by.do} ${by.day} at ${at}: ${t.line}`); if (words === 'I have no Metformin tonight') assert.ok(labels(t)?.includes('Leave it'), words);
  }
  for (const words of ['I have skipped Metformin', 'Heute habe ich Metformin nicht genommen']) { const l = life('20:05', ...ONE()); await l.say(words, A('log')); assert.deepEqual(tonight(l), ['skipped'], words); }
});
test('a no with a comma, or any mark between two parts, leaves nothing out', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ['No, Metformin tonight', 'No! Metformin tonight', 'No. Metformin tonight', 'No - Metformin tonight', 'No thanks, Metformin today', 'No, I have Metformin today', 'Metformin tonight, no', 'Metformin, no, tonight', 'Skip it, I have Metformin', 'I have Metformin, skip it', 'Stop. Metformin tonight', 'Skip! Metformin today', 'Skip, Metformin tonight', 'Metformin tonight. Skip']) for (const by of [A('log'), A('drop'), A('drop', { day: 'today' })]) {
    const l = life(at, ...ONE()), t = await l.say(words, by); assert.ok(!tonight(l).includes('skipped') && l.left().includes('12-24T20:00'), `${words}, read as ${by.do} ${by.day} at ${at}: ${t.line}`);
  }
  for (const words of ['Please, skip Metformin tonight', 'Tonight, no Metformin', 'Skip Metformin tonight, please.', 'No Metformin tonight!', 'Skip Metformin']) { const l = life('10:00', ...ONE()); await l.say(words, A('drop', { day: 'today' })); assert.deepEqual(tonight(l), ['skipped'], words); }
});
test('nobody spoke of a medicine: a wrong reading does not even ask about one', async () => {
  for (const words of ['Skip dinner tonight', 'I am not going to the gym tonight']) for (const what of ['Metformin', 'Metfornim']) for (const kind of ['log', 'done'] as const) for (const at of ['10:00', '20:05']) {
    const l = life(at, ...ONE()), t = await l.say(words, A(kind, { what, day: 'today' })); assert.deepEqual([tonight(l), /Metformin/.test(t.question?.text ?? '')], [['planned'], false], `${words}, read as ${kind} ${what}: ${t.question?.text ?? t.line}`);
  }
});
test('one dose goes at once only when nothing but its name, the leaving out and today is said', async () => {
  for (const at of ['10:00', '20:05']) for (const words of NOT_THIS) for (const by of [A('log'), A('log', { day: 'today' }), A('log', { what: 'Metformin not taken' }), A('drop', { day: 'today' })]) { const l = life(at, ...ONE()), t = await l.say(words, by); assert.equal(t.gone, 0, `${words}, read as ${by.do} ${by.day} at ${at}: ${t.line}`); }
  for (const words of ['Skip Metformin', 'Skip Metformin tonight', 'I will skip Metformin tonight', 'No Metformin today', 'I am not taking Metformin tonight', 'Metformin aaj chhod do']) { const l = life('10:00', ...ONE()), t = await l.say(words, A('drop', { day: 'today' })); assert.deepEqual([t.gone, t.question], [1, undefined], words); }
});
test('told as forgotten before its hour, it is an older one: "Do you mean yesterday\'s?", and tonight\'s rings', async () => {
  for (const [at, words] of [['10:00', 'I forgot Metformin'], ['10:00', 'I missed Metformin'], ['19:00', 'I skipped Metformin']]) {
    const l = life(at, ...ONE()), t = await l.say(words, A('log')); assert.deepEqual([t.gone, t.question?.text, labels(t)], [0, "Metformin: the one of 20:00 is still to come. Do you mean yesterday's?", ["Yes, yesterday's", 'Leave out today, 20:00', 'Leave it']], words);
    const was = l.left(); await l.tap(t.id, "Yes, yesterday's"); assert.deepEqual(l.left(), was); assert.equal(l.e.store.between('2026-12-22', '2026-12-22').find((h) => h.act === 'do' && isDose(l.e.store, h))?.state, 'skipped', words);
    const other = life(at, ...ONE()); assert.equal((await other.say(words, A('drop'))).gone, 0, `${words}, read as a stop`);
  }
});
test('told with its day, it is written to that day at once, and tonight\'s rings', async () => {
  const l = life('07:00', ...ONE()), t = await l.say('I forgot my Metformin last night', A('log')); assert.deepEqual([t.gone, t.question], [0, undefined]); assert.equal(l.e.store.between('2026-12-22', '2026-12-22').find((h) => h.act === 'do' && isDose(l.e.store, h))?.state, 'skipped');
});
test('a no before the stop changes nothing, and it is said that it rings on', async () => {
  for (const words of ['Do not stop Metformin', "Don't skip Metformin", 'I never skip Metformin', 'I did not skip Metformin', 'Metformin band mat karo', 'मेटफॉर्मिन बंद मत करो', "N'arrête pas Metformin", 'Stoppe Metformin nicht', 'Não pare Metformin', 'Non smettere Metformin']) for (const by of [A('drop'), A('drop', { day: 'today' }), A('log')]) for (const at of ['10:00', '20:05']) {
    const l = life(at, ...ONE()), t = await l.say(words, by); assert.equal(t.gone, 0, `${words} ${by.do}: ${t.line}`);
  }
  const l = life('10:00', ...TWO()), t = await l.say('Do not stop Metformin', A('drop')); assert.deepEqual([t.line, t.question], ['I changed nothing. Metformin rings at 08:00, 20:00 as before.', undefined]);
});
test('the mild button stands first, and a spoken yes to "this once, or for good?" stops nothing', async () => {
  const l = life('20:05', ...ONE()), t = await l.say('Stop the Metformin alarm', A('drop')); assert.deepEqual(labels(t), ['Quiet for now', 'Leave out today, 20:00', 'Stop it for good']); await l.tap(t.id, 'Quiet for now'); assert.equal(l.left().length, t.was.length);
  const box = life('10:00', ...ONE()); assert.deepEqual(labels(await box.say('No more Metformin tablets', A('drop'))), ['Leave out today, 20:00', 'Stop it for good', 'Leave it']);
  const once = life('10:00', ...ONE()), q = await once.say('No Metformin for a while', A('drop')); await once.tap(q.id, 'Leave out today, 20:00'); assert.equal(once.left()[0], '12-24T20:00');
  const yes = life('10:00', ...ONE()); await yes.say('Stop Metformin for a few days', A('drop')); assert.equal((await yes.say('yes')).gone, 0);
  // Today's is taken: the next one is offered, and never the grave button alone.
  const had = life('20:05', ...ONE()); await had.say('I took my Metformin', A('log')); assert.deepEqual(labels(await had.say('No Metformin for a while', A('drop'))), ['Leave out Thu 24', 'Stop it for good', 'Leave it']);
});
