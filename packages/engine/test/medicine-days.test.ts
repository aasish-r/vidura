// "Mondays and Thursdays" is possible, and "not on Sunday" is not Sunday: which days a medicine rings is what the person said, whatever a reader made of it. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { rhythmIn } from '../../assistant/src/days-said.ts';
import { createEngine } from '../src/host.ts';
import { yes } from './medicines.ts';

const NOW = Date.parse('2026-12-22T09:40:00+05:30'), DAYS = Array.from({ length: 22 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10)), wd = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
function life(acts: Partial<Act>[]) {
  let next = acts; const e = createEngine({ rules: true, clock: () => NOW, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => job === 'understand' ? { ok: true, out: { acts: next.map((m) => ({ do: 'task', what: 'thyroid tablet', gloss: '', who: '', amount: '', day: '', time: '18:00', until: '', repeat: 'daily', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  const rings = async () => { let all: string[] = []; const stop = e.agenda((a) => { all = a.entries.filter((x) => !x.after && x.about?.startsWith('dose@') && x.id.endsWith('/0')).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 10)); }); await new Promise((r) => { setTimeout(r, 3); }); stop(); return all; };
  return { e, rings, say: async (w: string, ...a: Partial<Act>[]) => { if (a.length) next = a; await e.run({ do: 'connect', source: 'model', on: true }); return yes(e, await e.say(w)); } };
}
const on = (...all: number[]) => DAYS.filter((d) => all.includes(wd(d)));
/** sentence | the days it rings, in the 22 days a phone knows ahead | what a reader might make of it */
const SAID: [string, string[], Partial<Act>[]][] = [
  ['thyroid tablet at 6 pm on Mondays and Thursdays', on(1, 4), [{ day: 'monday', repeat: 'weekly' }, {}, { day: 'monday', repeat: '' }]],
  ['thyroid tablet at 6 pm, not on Sunday', on(1, 2, 3, 4, 5, 6), [{}, { day: 'sunday', repeat: '' }, { day: 'sunday', repeat: 'weekly' }]],
  ['thyroid tablet at 6 pm every day but Sunday', on(1, 2, 3, 4, 5, 6), [{}]],
  ['thyroid tablet at 6 pm only on Mondays', on(1), [{}, { day: 'monday', repeat: 'weekly' }]],
  ['thyroid tablet at 6 pm every other day', DAYS.filter((_, i) => i % 2 === 0), [{}]],
  ['thyroid tablet at 6 pm on weekends', on(0, 6), [{ day: 'saturday', repeat: 'weekly' }]],
  ['thyroid tablet at 6 pm until Friday', DAYS.slice(0, 4), [{}, { until: 'friday' }]],
  ['thyroid tablet at 6 pm from Monday', DAYS.slice(6), [{}, { day: 'monday', repeat: '' }]],
  ['thyroid tablet at 6 pm from Monday to Friday', on(1, 2, 3, 4, 5), [{ day: 'monday', until: 'friday' }]],
  ['thyroid ki goli shaam 6 baje, Sunday ko nahi', on(1, 2, 3, 4, 5, 6), [{ what: 'thyroid ki goli' }]],
  ['थायरॉइड की गोली शाम 6 बजे हर सोमवार और गुरुवार', on(1, 4), [{ what: 'थायरॉइड की गोली', day: 'monday', repeat: 'weekly' }]],
  ['థైరాయిడ్ మాత్ర సాయంత్రం 6 కి, ఆదివారం వద్దు', on(1, 2, 3, 4, 5, 6), [{ what: 'థైరాయిడ్ మాత్ర' }]],
  ['pastilla de la tiroides a las 18:00, menos los domingos', on(1, 2, 3, 4, 5, 6), [{ what: 'pastilla de la tiroides' }]],
  ['Schilddrüsentablette um 18 Uhr jeden Montag und Donnerstag', on(1, 4), [{ what: 'Schilddrüsentablette', day: 'monday', repeat: 'weekly' }]],
];
test('a medicine rings on the days that were said and on no other, whatever a reader left out', async () => {
  for (const [words, days, reads] of SAID) for (const m of reads) { const { rings, say } = life([m]), t = await say(words); assert.deepEqual(await rings(), days, `${words}, read as ${JSON.stringify(m)}: ${t.line} ${t.question?.text ?? ''}`); }
});
test('the line says the days in full, and Undo takes them back', async () => {
  for (const [words, line] of [['thyroid tablet at 6 pm on Mondays and Thursdays', /every Monday and Thursday/], ['thyroid tablet at 6 pm, not on Sunday', /every day but Sunday/], ['thyroid tablet at 6 pm every other day', /every other day/], ['thyroid tablet at 6 pm until Friday', /until/]] as const) {
    const { e, rings, say } = life([{}]); await say('Paid 600 for dinner', { do: 'spend', what: 'dinner', amount: '600', time: '', repeat: '' }); const t = await say(words, {}); assert.match(t.line ?? '', line, words); assert.ok((await rings()).length); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await rings(), [], words);
  }
});
test('the same medicine at the same hour, now without Sundays: Sunday is quiet', async () => {
  const { rings, say } = life([{}]); await say('thyroid tablet at 6 pm every day', {}); assert.equal((await rings()).length, 22); await say('thyroid tablet at 6 pm, not on Sunday', {}); assert.deepEqual(await rings(), on(1, 2, 3, 4, 5, 6));
});
test('six, and the days: the hour is asked, and its button carries the days', async () => {
  const { e, rings, say } = life([{ time: '18:00' }]), t = await say('thyroid tablet at 6 on Mondays and Thursdays'); assert.deepEqual(await rings(), []); assert.deepEqual(t.question?.options.slice(0, 2).map((o) => o.label), ['06:00, every Monday and Thursday', '18:00, every Monday and Thursday']);
  await e.run({ do: 'choose', turn: t.id, key: 'h18' }); assert.deepEqual(await rings(), on(1, 4));
});
test('one day alone is a date, and a day with nothing about it is none', () => {
  for (const s of ['thyroid tablet at 6 pm on Monday', 'the sun was out', 'comprimido às 6 da manhã no domingo', 'pastilla a las 6 el lunes']) assert.equal(rhythmIn(s, '2026-12-22'), undefined, s);
  // What says how often and is not understood is never "nothing": whoever asks may not take it for every day.
  for (const [s, odd] of [['thyroid tablet at 6 pm three times a week', 'three times a week'], ['tablet for 3 days', '3 days'], ['tablet on the first Monday of every month', 'on the first Monday of every month']] as const) assert.equal(rhythmIn(s, '2026-12-22')?.odd, odd, s);
  assert.deepEqual(rhythmIn('at 6 pm but never on Sunday', '2026-12-22'), { on: [1, 2, 3, 4, 5, 6], rest: 'at 6 pm' });
});
test('with a model: what a reader left out is named, nothing is filed before that, and the question rings', async () => {
  const wrong: string[] = [];
  for (const left of ['three times a week', 'unless I fast', 'during Ramzan', 'as long as it hurts', 'if I have not eaten', 'when the doctor says so', 'twice a month', 'not with milk', 'on blurdays', 'zonder zondag']) for (const [when, time] of [['at 6 pm', '18:00'], ['at 6', '18:00']]) {
    const { e, rings, say } = life([{ time }]), words = `thyroid tablet ${when} ${left}`, t = await say(words); if ((await rings()).length) wrong.push(`filed: ${words} | ${t.line}`);
    const asks = (t.question?.text ?? '').toLowerCase(); if (!left.toLowerCase().split(' ').filter((w) => w.length > 3).every((w) => asks.includes(w))) wrong.push(`not named: ${words} | ${t.question?.text}`);
    let open = 0; const stop = e.agenda((a) => { open = a.entries.filter((x) => !x.after && x.about?.startsWith('hour@')).length; }); await new Promise((r) => { setTimeout(r, 3); }); stop(); if (!open) wrong.push(`silent: ${words}`);
  }
  // What belongs to something else in the sentence was not left out.
  for (const [words, ...more] of [['thyroid tablet at 6 pm and call Asha', { what: 'call Asha', time: '', repeat: '' }], ['Please remind me to take my thyroid tablet at 6 pm every day, thank you'], ['thyroid tablet at 6 pm, and paid 600 for dinner', { do: 'spend', what: 'dinner', amount: '600', time: '', repeat: '' }], ['मुझे थायरॉइड की गोली शाम 6 बजे याद दिलाना'], ['నాకు థైరాయిడ్ మాత్ర సాయంత్రం 6 కి గుర్తు చేయి'], ['எனக்கு தைராய்டு மாத்திரை மாலை 6 மணிக்கு ஞாபகப்படுத்து'], ['Recuérdame tomar la pastilla de la tiroides a las 18:00 todos los días']] as [string, Partial<Act>?][]) {
    const { rings, say } = life([{ ...(/thyroid/.test(words) ? {} : { what: !/pastilla/.test(words) ? words.match(/\S*(?:गोली|మాత్ర|மாத்திரை)\S*/)![0] : 'pastilla de la tiroides', gloss: 'thyroid tablet' }) }, ...more.filter((x) => !!x) as Partial<Act>[]]), t = await say(words); if ((await rings()).length !== 22) wrong.push(`not filed: ${words} | ${t.line} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []);
});
