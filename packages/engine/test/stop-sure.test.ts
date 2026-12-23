// A medicine is stopped at once only when the sentence is nothing but the stop, its name and words that change nothing. Every other word, and every day that is not today, asks, and it rings until there is an answer (the LEAD's rule of 23 December).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-23', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), ONE = () => medicine('Metformin', '20:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: 'Metformin', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function life(at: string, ...recs: Rec[]) {
  let acts: Act[] | undefined; const t = { now: ms('05:00', '2026-12-22') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at); e.tick();
  /** Every dose that is still to be rung for, until the middle of February. */
  const left = () => e.store.between(DAY, '2027-02-15').filter((h) => h.act === 'do' && h.state === 'planned' && isDose(e.store, h)).map((h) => h.when.start!.slice(5));
  /** The sentence with a reading given by hand, as a model would give it, or without one: then the phone reads it alone. */
  const say = async (words: string, ...by: Act[]) => { acts = by.length ? by : undefined; if (by.length) await e.run({ do: 'connect', source: 'model', on: true }); const was = left(), a = await e.say(words); return { ...a, was, gone: was.length - left().length }; };
  const tap = async (id: string, label: string) => { const v = await e.once('turn', { id }), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  return { e, left, say, tap };
}
const DAYS: Partial<Act>[] = [{}, { day: 'today' }, { day: 'tomorrow' }, { day: '2027-02-01' }];

const ODD = ['Stop Metformin for a few days', 'Stop Metformin temporarily', 'Stop Metformin after the operation', 'Stop Metformin later', 'Stop Metformin until 20 December', 'Stop Metformin for two days', 'Stop Metformin from February', 'Stop Metformin after today', 'Stop Metformin for now', 'Stop Metformin just today', "Stop today's Metformin", 'Stop Metformin when the strip is over', 'Stop Metformin or Thyronorm', 'Never stop Metformin', 'Do not skip Metformin tomorrow', 'Stop skipping Metformin', 'Metformin stopped', 'Metformin reminder stopped', 'Asha stopped Metformin', 'Maybe stop Metformin', 'Stop Metformin for Amma', 'Metformin xyzzy band karo', 'Stop Metformin xyzzy',
  'Metformin kuch din band karo', 'kal Metformin mat chhodna', 'aaj ki Metformin band karo', 'मेटफॉर्मिन कुछ दिन बंद करो', 'మెట్‌ఫార్మిన్ కొన్ని రోజులు ఆపు', 'மெட்ஃபார்மின் சில நாட்கள் நிறுத்து', 'Deja la Metformin por ahora', 'Pare Metformin por alguns dias', "N'arrête pas Metformin", 'Arrête Metformin quelques jours', 'Stoppe Metformin für ein paar Tage', 'Smetti Metformin per qualche giorno'];
test('a word that is left over beside the stop and the name asks, whatever a model read, and it rings on', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ODD) for (const m of DAYS) { const l = life(at, ...ONE()), t = await l.say(words, A('drop', m)); assert.equal(t.gone, 0, `${words}, read as ${JSON.stringify(m)} at ${at}: ${t.line}`); }
  // Alone, the phone asks or leaves it unread.
  for (const words of ODD) { const l = life('10:00', ...ONE()); assert.equal((await l.say(words)).gone, 0, words); }
});
test('nothing but the stop and its name stops it at once, in every language that is answered', async () => {
  for (const words of ['Stop Metformin', 'Please stop Metformin', 'Stop Metformin now', 'Stop Metformin today', 'Stop taking my Metformin', 'Stop the reminder for Metformin', 'I stopped Metformin', 'No more Metformin', 'Metformin band karo', 'Metformin band kar do', 'मेटफॉर्मिन बंद करो', 'Deja de tomar Metformin', 'Pare Metformin', 'Arrête Metformin', 'Stoppe Metformin bitte', 'Smetti di prendere Metformin']) {
    const l = life('10:00', ...ONE()), t = await l.say(words, A('drop')); assert.deepEqual([t.gone > 0, t.question?.text], [true, undefined], words);
  }
  // These two are asked with "Which one?", which is older than this rule. The tap is then enough.
  for (const words of ['Deja la Metformin, por favor', "Arrête Metformin s'il te plaît"]) { const l = life('10:00', ...ONE()), q = await l.say(words, A('drop')); const [one] = q.question!.options; assert.deepEqual([q.gone, /^Metformin/.test(one.label)], [0, true], words); assert.equal((await l.tap(q.id, one.label)).question, undefined, words); assert.ok(l.left().length < q.was.length, words); }
  const l = life('10:00', ...ONE()); await l.say('Stop Metformin', A('drop')); assert.deepEqual(l.left(), []);
  const by = life('10:00', ...medicine('Evening tablet', '20:00')); await by.say('Stop the evening tablet', A('drop', { what: 'Evening tablet' })); assert.deepEqual(by.left(), [], 'its own name is no riddle');
});
test('the question says that it still rings, "Stop it for good" stops it and "Leave it" does not', async () => {
  const l = life('20:05', ...ONE()); let t: { id: string; line?: string; question?: { text: string; options: { label: string }[] } } = await l.say('Stop Metformin for a few days', A('drop')); assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label)], ['Metformin still rings. Shall I stop it for good?', ['Stop it for good', 'Leave it']]);
  await l.tap(t.id, 'Stop it for good'); assert.deepEqual(l.left(), []);
  const no = life('10:00', ...ONE()), was = no.left(); t = await no.say('Stop Metformin for a few days', A('drop')); await no.tap(t.id, 'Leave it'); assert.deepEqual(no.left(), was);
  // One of two hours: the question names it, and the other rings on.
  const two = life('07:00', ...TWO()); t = await two.say('Stop the evening Metformin for a week', A('drop')); assert.equal(t.question?.text, 'Metformin, 20:00 still rings. Shall I stop it for good?'); await two.tap(t.id, 'Stop it for good'); assert.ok(two.left().length > 1 && two.left().every((x) => x.endsWith('08:00')));
});
test('after "Which one?" the same rule asks, and two medicines are asked about one after the other', async () => {
  const both = () => [...ONE(), ...medicine('Thyronorm', '07:00')];
  for (const [words, m] of [['Stop my tablet from February', { day: '2027-02-01' }], ['Stop my tablet for a few days', {}]] as [string, Partial<Act>][]) { const l = life('10:00', ...both()), was = l.left(), t = await l.say(words, A('drop', { what: 'tablet', ...m })); assert.equal(t.question?.text, 'Which one?', words); const then = await l.tap(t.id, 'Metformin'); assert.deepEqual([l.left(), then.question?.text], [was, 'Metformin still rings. Shall I stop it for good?'], words); }
  const l = life('10:00', ...both()), t = await l.say('Stop Metformin and Thyronorm', A('drop'), A('drop', { what: 'Thyronorm' })); assert.equal(t.gone, 0); const next = await l.tap(t.id, 'Stop it for good'); assert.match(next.question?.text ?? '', /^Thyronorm still rings/); assert.ok(l.left().every((x) => x.endsWith('07:00')) && l.left().length > 0);
});
test('a day that is not today is asked: "Skip it tomorrow" names the day, and only that day is left out', async () => {
  const l = life('10:00', ...ONE()), t = await l.say('Skip Metformin tomorrow', A('drop', { day: 'tomorrow' })); assert.deepEqual([t.gone, t.question?.text], [0, 'Metformin still rings. Shall I leave out Thu 24?']); await l.tap(t.id, 'Leave out Thu 24'); assert.deepEqual(l.left().slice(0, 3), ['12-23T20:00', '12-25T20:00', '12-26T20:00']);
  // The reader wrote another day than the one that was said: that day is on no button.
  const other = life('10:00', ...ONE()), q = await other.say('Skip Metformin tomorrow', A('drop', { day: '2027-02-01' })); assert.deepEqual([q.gone, q.question?.options.some((o) => /Feb/.test(o.label))], [0, false]);
  // Nothing in the sentence says a day, and the reader has one.
  for (const words of ['Stop Metformin', 'Skip Metformin']) { const x = life('10:00', ...ONE()); assert.equal((await x.say(words, A('drop', { day: '2027-02-01' }))).gone, 0, words); }
});
test('another day read as a dose that was left out takes nothing from tonight', async () => {
  for (const at of ['10:00', '20:05']) for (const words of ['I will not take Metformin tomorrow', 'No Metformin next week', "I won't take Metformin for a few days", 'main kal Metformin nahi lunga', 'No Metformin in February']) for (const m of DAYS) { const l = life(at, ...ONE()), t = await l.say(words, A('log', m)); assert.equal(t.gone, 0, `${words} ${JSON.stringify(m)} ${at}: ${t.line}`); }
  for (const words of ['I skipped Metformin', 'aaj Metformin nahi li', 'I did not take Metformin because I was out', 'I missed the 8 pm Metformin']) { const l = life('20:05', ...ONE()), t = await l.say(words, A('log')); assert.deepEqual([t.gone, t.question], [1, undefined], words); }
});
