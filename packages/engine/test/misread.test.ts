// What the real model made of four plain sentences on 27 December (#182 A2, A4, A5; #179), given here as the same readings. No model is asked in this file.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing } from '@vidura/core';
import { createEngine } from '../src/host.ts';

type A = Record<string, string>;
const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
async function read(said: string, acts: A[], now = '2026-12-27T14:08') {
  let t = Date.parse(`${now}:00+05:30`); const e = createEngine({ rules: true, clock: () => (t += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never });
  await e.run({ do: 'connect', source: 'model', on: true }); const turn = await e.say(said); await e.idle(); const s = e.ctx().s, things = [...s.things()].filter(isThing);
  const haps = [...s.haps()].filter((h) => h.act !== 'said'); e.stop();
  return { turn, line: `${turn.line ?? ''}${turn.question ? ` ?${turn.question.text}` : ''}`, money: haps.filter((h) => h.effects.some((x) => x.unit === 'INR')).map((h) => `${h.text}: ${Math.max(...h.effects.map((x) => x.n ?? 0)) / 100}`), days: haps.filter((h) => h.state === 'planned').map((h) => `${h.text ?? things.find((x) => x.id === h.thing)?.name} ${h.when.day}`), notes: things.filter((x) => x.role === 'note').map((x) => x.text), known: things.filter((x) => x.role === 'known').map((x) => x.name), done: haps.length };
}
const QUADRA: A[] = [{ do: 'spend', what: 'quadra', amount: '280', day: 'today' }, { do: 'receive', what: 'quadra', amount: '280/10', day: 'today' }, { do: 'done', what: 'quadra', amount: '280/10', day: 'today' }];

test('a bill among many is counted once: the whole that was paid, and the shares stay in the words', async () => {
  const r = await read('Paguei a quadra, 280, dividido por dez, oito já pagaram', QUADRA); assert.deepEqual(r.money, ['Quadra: 280']); assert.equal(r.done, 1); assert.deepEqual(r.notes, ['Quadra: dividido por dez, oito já pagaram']); assert.equal(r.turn.question, undefined); assert.match(r.line, /“Quadra: dividido por dez, oito já pagaram” fica nas suas palavras; não contei dinheiro por isso\.$/);
  for (const [s, rest] of [['Paid 900 for the court, split six ways, four have paid', 'split six ways, four have paid'], ['Pagué la pista, 280, dividido entre diez, ocho ya pagaron', 'dividido entre diez, ocho ya pagaron'], ['Ich habe den Platz bezahlt, 280, geteilt durch zehn, acht haben schon bezahlt', 'geteilt durch zehn, acht haben schon bezahlt']] as const) { const x = await read(s, [{ do: 'spend', what: 'court', amount: /900/.test(s) ? '900' : '280', day: 'today' }, { do: 'receive', what: 'court', amount: /900/.test(s) ? '900/6' : '280/10', day: 'today' }]); assert.deepEqual(x.money, [`Court: ${/900/.test(s) ? 900 : 280}`], s); assert.deepEqual(x.notes, [`Court: ${rest}`], s); }
  // What else was said in the same breath is done as before.
  const more = await read('Paid 900 for the court, split six ways, four have paid, call Asha', [{ do: 'spend', what: 'court', amount: '900', day: 'today' }, { do: 'receive', what: 'court', amount: '900/6', day: 'today' }, { do: 'task', what: 'call Asha' }]); assert.deepEqual(more.money, ['Court: 900']); assert.match(JSON.stringify(more.line), /Asha/);
});
test('a bill between two, with a name, is as before: the whole, and the part that is owed', async () => {
  const r = await read('Split the 840 dinner with Asha', [{ do: 'spend', what: 'dinner', amount: '840', day: 'today' }, { do: 'lend', what: 'dinner', who: 'Asha', amount: '840/2', day: 'today' }]); assert.deepEqual(r.notes, []); assert.match(r.line, /840/); assert.deepEqual(r.money, ['Dinner: 420']);
  // Among three, and one of them by name: what Asha owes is hers, and stays.
  const three = await read('Paid 900 for dinner, split three ways, Asha owes me 300', [{ do: 'spend', what: 'dinner', amount: '900', day: 'today' }, { do: 'lend', what: 'dinner', who: 'Asha', amount: '300', day: 'today' }]); assert.deepEqual(three.notes, []); assert.deepEqual(three.money, ['Dinner: 600']);
});
test('"half paid", and nobody said by whom: the day stands, and no money is counted', async () => {
  for (const [s, note] of [['Kamau wedding 9 Jan, 60k, half paid', 'Wedding, Kamau: 60k, half paid'], ['Kamau wedding 9 Jan, 60k, deposit paid', 'Wedding, Kamau: 60k, deposit paid'], ['Casamento do Kamau 9 Jan, 60k, metade paga', 'Wedding, Kamau: 60k, metade paga']] as const) for (const kind of ['spend', 'receive']) { const r = await read(s, [{ do: 'event', what: 'Wedding', who: 'Kamau', day: '2027-01-09' }, { do: kind, what: 'Wedding', amount: 'half of 60k', day: 'today' }]); assert.deepEqual(r.money, [], s); assert.deepEqual(r.notes, [note], s); assert.equal(r.days.length, 1, s); assert.match(r.days[0], /^Wedding.* 2027-01-09$/, s); assert.equal(r.turn.question, undefined, s); }
  // Whoever says that they paid did.
  // As the real reader gave it, three times of three: the name stands with the money as well.
  for (const day of ['today', '']) { const r = await read('Kamau wedding 9 Jan, 60k, half paid', [{ do: 'event', what: 'wedding', who: 'Kamau', day: '2027-01-09' }, { do: 'spend', what: 'wedding', who: 'Kamau', amount: '60k/2', day }]); assert.deepEqual([r.money, r.notes], [[], ['Wedding, Kamau: 60k, half paid']]); }
  assert.deepEqual((await read('I paid half of the 840 for dinner', [{ do: 'spend', what: 'dinner', amount: '840/2', day: 'today' }])).money, ['Dinner: 420']); assert.deepEqual((await read('Dinner tomorrow, I half paid 400 for it', [{ do: 'event', what: 'dinner', day: 'tomorrow' }, { do: 'spend', what: 'dinner', amount: '400', day: 'today' }])).money, ['Dinner: 400']);
});
test('a shift that somebody else has is something known, and no appointment', async () => {
  for (const [s, words, what] of [['marco has my saturday', 'Marco has my saturday', 'Saturday with marco'], ['Marco is covering my Friday shift.', 'Marco is covering my Friday shift', 'Friday shift'], ['Kiran took my shift, call Asha', 'Kiran took my shift', 'shift'], ['O Marco pegou meu turno', 'Marco pegou meu turno', 'turno'], ['Marco übernimmt meine Schicht', 'Marco übernimmt meine Schicht', 'Schicht']] as const) { const r = await read(s, [{ do: 'event', what, who: /Marco/i.test(what) ? '' : s.match(/marco|kiran/i)![0], day: 'sat' }, ...(/Asha/.test(s) ? [{ do: 'task', what: 'call Asha' }] : [])]); assert.deepEqual(r.days, [], s); assert.deepEqual(r.known, [words], s); if (/Asha/.test(s)) assert.match(r.line, /Asha|both/); }
  for (const s of ['Marco has my Saturday dinner on his list', 'Marco has my keys on Saturday', 'Who has my Saturday']) assert.deepEqual((await read(s, [{ do: 'event', what: 'Saturday', who: 'Marco', day: 'sat' }])).known, [], s);
});
test('"the rest is Monday" is something on Monday, and nobody is asked how much', async () => {
  for (const [now, day] of [['2026-12-27T14:08', '2026-12-28'], ['2026-12-28T10:00', '2027-01-04'], ['2026-12-30T10:00', '2027-01-04']]) { const r = await read('30k cash from Kamau, the rest is Monday', [{ do: 'receive', what: 'cash', who: 'Kamau', amount: '30k', day: 'today' }, { do: 'receive', what: 'the rest', who: 'Kamau', day: 'mon' }], now); assert.equal(r.turn.question, undefined, `${now}: ${r.line}`); assert.deepEqual(r.money, ['Cash: 30000']); assert.deepEqual(r.days, [`The rest, Kamau ${day}`]); }
  const r = await read('30k cash from Kamau, the rest later', [{ do: 'receive', what: 'cash', who: 'Kamau', amount: '30k', day: 'today' }, { do: 'receive', what: 'the rest', who: 'Kamau', day: 'today' }]); assert.equal(r.turn.question, undefined); assert.deepEqual(r.days, []); assert.match(r.line, /still needs a day/);
});
