// What does not hold for all of something that comes again is said back and never dropped, also when a model read the sentence and left it out (LEAD, 8000004076).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, YOGA = { do: 'event', what: 'yoga', day: 'mon', time: '19:00', repeat: 'weekly' };
/** Wednesday 23 December 2026, ten in the morning in India. `acts`: what a model has read, by hand. */
async function said(words: string, ...acts: object[]) {
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts: acts.map((x) => ({ ...blank, ...x })), unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say(words), out = { line: `${t.line ?? ''} ${t.question?.text ?? ''}`, again: e.store.things('rhythm').length, note: e.store.things('rhythm')[0]?.text, page: (await e.once('task', { id: e.store.things('rhythm')[0]?.id ?? '' }).catch(() => undefined))?.facts }; e.stop(); return out;
}
// First, because a file that has come once is not asked for again.
test('the rules for it cannot be fetched: the reminder is filed as it was read, and it is said that nobody looked', async () => {
  const gone = registerHooks({ resolve(s, c, next) { if (s.endsWith('/left-behind.ts')) throw new Error('no connection'); return next(s, c); } });
  try { const t = await said('Yoga every Monday at 7 pm until the holidays', YOGA); assert.equal(t.again, 1); assert.match(t.line, /I could not check whether I took in all of it\./); assert.doesNotMatch(t.line, /^Noted/); } finally { gone.deregister(); }
});
test('what a model left out of something that comes again is named, whatever the words are', async () => {
  for (const [words, left] of [
    ['Yoga every Monday at 7 pm until the holidays', 'until the holidays'], ['Yoga every Monday at 7 pm when Kiran is home', 'when Kiran is home'], ['Yoga every Monday at 7 pm during term', 'during term'], ['Yoga every Monday at 7 pm but only in winter', 'but only in winter'], ['Yoga every Monday at 7 pm as long as my knee is fine', 'as long as my knee is fine'],
    ['Until the holidays, yoga every Monday at 7 pm', 'Until the holidays'], ['Kiran ke aane tak har Monday 7 baje yoga', 'Kiran ke aane tak'], ['Har Monday 7 baje yoga, Kiran ke aane tak', 'Kiran ke aane tak'], ['Yoga todos los lunes a las 19 hasta las vacaciones', 'hasta las vacaciones'], ['Jeden Montag um 19 Uhr Yoga bis zu den Ferien', 'bis zu den Ferien'],
  ] as const) { const t = await said(words, YOGA); assert.ok(new RegExp(`[“«„]${left}[”»“]`).test(t.line), `${words} -> ${t.line}`); assert.equal(t.again, 1, 'and what was understood is filed'); }
  const t = await said('Remind me every Monday at 8 am to take out the smelly bins before the truck comes', { do: 'task', what: 'take out the bins', day: 'mon', time: '08:00', repeat: 'weekly' }); assert.match(t.line, /did not understand “before the truck comes”/);
});
test('what was taken in is not called misunderstood', async () => {
  for (const [words, ...acts] of [
    ['Yoga every Monday at 7 pm', YOGA], ['Hey Vidura, yoga every Monday at 7 pm please, thank you', YOGA], ['Yoga every Monday at 7 pm for an hour', YOGA], ['Yoga every Monday evening at 7', YOGA], ['Yoga every Monday at 7 pm until 30 March', { ...YOGA, until: '2027-03-30' }], ['Yoga with Asha every Monday and Thursday from 4 January at 7 pm until 30 March', { ...YOGA, what: 'yoga with Asha', who: 'Asha', day: '2027-01-04', until: '2027-03-30' }],
    ['Remind me at half past seven in the morning every day to call Asha', { do: 'task', what: 'call Asha', who: 'Asha', time: '07:30', repeat: 'daily' }], ['Remind me every Monday at 8 am to take out the smelly bins', { do: 'task', what: 'take out the bins', day: 'mon', time: '08:00', repeat: 'weekly' }], ['Har Monday shaam 7 baje yoga yaad dilana', YOGA], ['Yoga every Monday at 7 pm except 28 December', YOGA], ['Yoga every Monday at 7 pm and call the plumber tomorrow at 9 am', YOGA, { do: 'task', what: 'call the plumber', day: 'tomorrow', time: '09:00' }],
  ] as [string, ...object[]][]) { const t = await said(words, ...acts); assert.doesNotMatch(t.line, /did not understand|samajh nahi/, words); assert.ok(t.again >= 1, words); }
});
test('a reason and a place limit nothing: they are the note of the thing, in the words of the person, and in doubt it is said back (LEAD, 8000668798)', async () => {
  for (const [words, note, left] of [
    ['Yoga every Monday at 7 pm because my back hurts', 'because my back hurts'], ['Yoga every Monday at 7 pm so that I sleep well', 'so that I sleep well'], ['Yoga every Monday at 7 pm in the park', 'in the park'], ['Yoga every Monday at 7 pm at home', 'at home'], ['Har Monday 7 baje yoga, park mein', 'park mein'], ['Yoga todos los lunes a las 19 en el parque', 'en el parque'], ['Jeden Montag um 19 Uhr Yoga im Park, weil mein Rücken schmerzt', 'im Park, weil mein Rücken schmerzt'],
    ['Yoga every Monday at 7 pm in the park because my back hurts', 'in the park because my back hurts'], ['Yoga every Monday at 7 pm in the park until the holidays', 'in the park', 'until the holidays'],
    ['Yoga every Monday at 7 pm because my back hurts until the operation', undefined, 'because my back hurts until the operation'], ['Yoga every Monday at 7 pm in winter', undefined, 'in winter'], ['Yoga every Monday at 7 pm in the holidays', undefined, 'in the holidays'], ['Yoga every Monday at 7 pm when the park is open', undefined, 'when the park is open'], ['Yoga every Monday at 7 pm in the park is open season', undefined, 'in the park is open season'],
  ] as [string, string | undefined, string?][]) { const t = await said(words, YOGA); assert.equal(t.note, note, `${words} -> ${t.line}`); if (left) assert.ok(t.line.includes(`“${left}”`), `${words} -> ${t.line}`); else assert.doesNotMatch(t.line, /did not understand|samajh nahi|entendido|verstanden/, words); }
  const t = await said('Yoga every Monday at 7 pm in the park', YOGA); assert.ok(JSON.stringify(t.page).includes('in the park'), 'and it stands on its page');
});
