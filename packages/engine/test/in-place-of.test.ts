// One tablet in the place of another (#159): which of the two rings is asked, with both names on buttons, and neither rings unasked. Only where the whole sentence says that and no more: everything else ends as it does without this rule. Zorvex and Xyzol are invented, and no list knows them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from '../src/host.ts';
import { agenda, medicine } from './medicines.ts';

const act = (x: Partial<Act>) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x }), pill = (what: string, time = '08:00') => act({ what, time: time as Act['time'], repeat: 'daily' });
/** `acts`: how a reader reads it; none where no model answers. `rings`: what stands on record already. */
async function life(said: string, acts?: object[], rings: [string, string][] = []) {
  let before = true, now = Date.parse('2026-12-23T15:26:00+05:30');
  const e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job !== 'understand' || (!before && !acts) ? { ok: false, why: 'late' } : { ok: true, out: { acts: before ? [act({ do: 'event', what: 'Dentist', day: 'sat' as Act['day'], time: '16:00' })] : acts, unsure: 'none' } }) } as never);
  for (const [name, at] of rings) e.change(() => e.store.commit('meera', medicine(name, at)));
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Dentist on Saturday at 4'); before = false;
  const { id } = await e.say(said); await e.idle();
  const turn = () => e.once('turn', { id }), on = () => e.store.things('rhythm').filter((x) => !e.store.isOff(x.id) && x.state !== 'dropped').map((x) => `${x.name} ${x.rule?.at ?? ''}`).sort();
  return { on, turn, asks: async () => (await turn()).question, tap: async (key: string) => { await e.run({ do: 'choose', turn: id, key }); await e.idle(); }, say: async (x: string) => { await e.say(x); await e.idle(); } };
}
const labels = (q?: { options: { label: string }[] }): string[] => q?.options.map((o) => o.label) ?? [];
const both = [pill('Zorvex'), pill('Xyzol')], CHANGE = [
  'Switch from Zorvex to Xyzol at 8 am', 'Xyzol instead of Zorvex at 8 am', 'Replace Zorvex with Xyzol at 8 am', 'Zorvex ki jagah Xyzol, 8 am', 'Instead of Zorvex, take Xyzol at 8 am', 'Take Xyzol instead of Zorvex every day at 8 am', 'The doctor has replaced Zorvex by Xyzol, 8 am daily', 'Zorvex was replaced by Xyzol at 8 am', 'switch from zorvex to xyzol at 8 am', 'Zorvex ke badle Xyzol 8 baje', 'Xyzol lo Zorvex ki jagah, 8 baje', 'Zorvex se Xyzol par switch karo, 8 baje', 'Doctor ne Zorvex ki jagah Xyzol di hai, 8 baje'],
  /** Here the old one is refused, and nothing is in doubt about it. */
  REFUSED = ['Not Zorvex but Xyzol at 8 am', 'Zorvex is stopped, Xyzol at 8 am', 'Stop Zorvex, take Xyzol at 8 am', 'Stop Zorvex, Xyzol at 8 am instead', 'No Zorvex, Xyzol at 8 am', 'I no longer take Zorvex, now Xyzol at 8 am', 'Take Xyzol not Zorvex at 8 am', 'Zorvex nahi, Xyzol 8 baje', 'Zorvex band karke Xyzol 8 baje'];

/** Is it asked here which of two rings, or whether the old one ends? */
const here = async (said: string, acts?: object[], rings: [string, string][] = []): Promise<boolean> => { const q = await (await life(said, acts, rings)).asks(), l = labels(q); return (/Which one shall I ring for|Kiske liye bajana hai|¿Para cuál|Für welches/.test(q?.text ?? '') && l.length > 2) || /still rings\. Only this once|abhi bhi bajegi\. Sirf|sigue sonando/.test(q?.text ?? ''); };

test('a tablet that is changed for another is asked about with both names, and neither rings unasked, however the change was said and read (#159)', async () => {
  const asked = async (said: string, acts: object[], [old, next]: string[]) => { const x = await life(said, acts), l = labels(await x.asks()); assert.deepEqual(x.on(), [], `${said}: nothing rings before the answer`); assert.ok(l.some((y) => y.startsWith(`${next}, 08:00`)) && l.some((y) => y.startsWith(`${old}, 08:00`)) && new Set(l).size === l.length, `${said}: ${l.join(' / ')}`); };
  for (const said of CHANGE) {
    await asked(said, both, ['Zorvex', 'Xyzol']);
    // The reader named only the old one, or made one of the two: enough where one of them is known.
    const known = said.replace(/zorvex/i, 'Metformin').replace(/xyzol/i, 'Ecosprin'); for (const what of ['Metformin', 'Metformin Ecosprin']) await asked(known, [pill(what)], ['Metformin', 'Ecosprin']);
  }
});
test('one that is refused rings nowhere and stands on no button, and the new one rings at the hour that was said, or is asked about', async () => {
  for (const said of REFUSED) for (const acts of [both, [pill('Zorvex'), pill('Xyzol', '20:00')]]) {
    const x = await life(said, acts), l = labels(await x.asks()), clear = / am/.test(said); assert.ok(!l.some((y) => /Zorvex/.test(y)) && !x.on().some((y) => /Zorvex/.test(y)), `${said}: ${l.join(' / ')} ${x.on()}`);
    if (clear) assert.deepEqual([x.on(), l], [['Xyzol 08:00'], []], said); else assert.ok(l.length > 2 && x.on().length === 0, `${said}: ${l.join(' / ')}`);
  }
  // Of one that a list knows it was so before, and the new one rings as it did.
  for (const said of ['Metformin nahi, Xyzol 8 baje', 'Not Metformin but Xyzol at 8 am']) assert.deepEqual((await life(said, [pill('Metformin'), pill('Xyzol')])).on(), ['Xyzol 08:00'], said);
  for (const said of ['not crocin but dolo at 10 pm', 'stop pantop, take razo at 7 am']) { const l = labels(await (await life(said)).asks()); assert.ok(l.length > 1 && !l.some((y) => /crocin|pantop/i.test(y)), `${said}: ${l.join(' / ')}`); }
});
test('each button does what it says: one of the two rings, or none', async () => {
  for (const [key, on] of [['w0', ['Xyzol 08:00']], ['w1', ['Zorvex 08:00']], ['none', []]] as const) { const x = await life(CHANGE[0], both); assert.deepEqual(labels(await x.asks()), ['Xyzol, 08:00, every day', 'Zorvex, 08:00, every day', 'No reminder']); await x.tap(key); assert.deepEqual(x.on(), on); assert.equal(await x.asks(), undefined); }
  // No hour was said: the name is tapped, and the hour is asked.
  const x = await life('Switch from Zorvex to Xyzol', [pill('Zorvex', ''), pill('Xyzol', '')]); assert.deepEqual(labels(await x.asks()), ['Xyzol', 'Zorvex', 'No reminder']); await x.tap('w0'); assert.deepEqual(x.on(), []); await x.say('9 pm'); assert.deepEqual(x.on(), ['Xyzol 21:00']);
});
test('nobody answers: the question itself rings at the hour of the tablet, and at the first usual one where none was said, with no name on the locked phone', async () => {
  const rung = async (said: string, at: string, acts?: object[]) => {
    const now = Date.parse(`2026-12-17T${at}:00+05:30`); let read = false; const e = demoEngine({ clock: () => now, place: () => ({ kind: 'phone' as const }), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), relay: (async (job: string) => (job === 'understand' && read && acts ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' })) as never }); read = true; await e.say(said); await e.idle();
    return (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@') && !x.after).map((x) => { assert.doesNotMatch([x.title, x.body, x.locked].join(), /Zorvex|Xyzol|Ecosprin/); return new Date(x.at + 5.5 * 3_600_000).toISOString().slice(5, 16); });
  }, two = (time: string) => [pill('Zorvex', time), pill('Xyzol', time)];
  // Also when the usual hour of a question, 18:00, is over already and the tablet's is not.
  for (const at of ['10:00', '18:30']) assert.deepEqual(await rung('Switch from Zorvex to Xyzol at 8 pm', at, two('20:00')), ['12-17T20:00'], at);
  assert.deepEqual(await rung('Switch from Zorvex to Xyzol at 8 pm', '20:30', two('20:00')), ['12-18T20:00']);
  assert.deepEqual(await rung('Zorvex ki jagah Xyzol 8 baje', '10:00', two('08:00')), ['12-17T20:00', '12-18T08:00']);
  assert.deepEqual(await rung('Switch from Zorvex to Xyzol', '10:30', two('')), ['12-17T18:00']);
});
test('where the reader named only the new one, it rings as it did', async () => {
  for (const said of CHANGE.slice(0, 4)) assert.deepEqual((await life(said, [pill('Xyzol')])).on(), ['Xyzol 08:00'], said);
  assert.equal(await here('Switch from Metformin to Ecosprin at 8 am', [pill('Ecosprin')]), false);
});
test('an old one that rings already rings on until somebody says that it ends, and that is asked, while the new one rings', async () => {
  for (const said of CHANGE.slice(0, 5)) for (const acts of [both, [pill('Xyzol')]]) {
    const x = await life(said, acts, [['Zorvex', '08:00']]); assert.deepEqual(x.on(), ['Xyzol 08:00', 'Zorvex 08:00'], said); const q = await x.asks(); assert.match(q?.text ?? '', /Zorvex still rings/, said);
    await x.tap(q!.options.find((o) => /for good/.test(o.label))!.key); assert.deepEqual(x.on(), ['Xyzol 08:00'], said);
  }
});
test('without a model a change between two that the phone knows is asked with both names', async () => {
  for (const said of ['Switch from Metformin to Ecosprin at 8 am', 'Ecosprin instead of Metformin at 8 am', 'Replace Metformin with Ecosprin at 8 am', 'Metformin ki jagah Ecosprin 8 baje']) { const x = await life(said), l = labels(await x.asks()); assert.deepEqual(x.on(), [], said); assert.ok(l.some((y) => /^Metformin, 08:00/.test(y)) && l.some((y) => /^Ecosprin, 08:00/.test(y)), `${said}: ${l.join(' / ')}`); }
});
test('the old one is offered to be stopped only when the new one has its hour, or has been asked about first: one tap never leaves neither', async () => {
  const Z: [string, string] = ['Zorvex', '09:00'], N = (time: string, m: object = {}) => ({ ...pill('Xyzol', time), ...m });
  // No hour was said, or both ring already: as without this rule. An hour is then not lost either.
  for (const [said, acts, on] of [['Replace Zorvex with Xyzol', [N('')], [Z]], ['ab Zorvex nahi Xyzol leni hai 8 baje', undefined, [Z]], ['I take Xyzol now, not Zorvex', [N('')], [Z]], ['Swap Zorvex for Xyzol at 8 pm', [N('20:00')], [Z, ['Xyzol', '21:30']]], ['Zorvex ki jagah Xyzol', [N('08:00')], [Z]], ['Switch from Zorvex to Xyzol at 8 am', both, [['Xyzol', '08:00']]]] as [string, object[] | undefined, [string, string][]][]) assert.equal(await here(said, acts, on), false, said);
  // An hour that may be two is asked first, and is every day's.
  for (const said of ['Replace Zorvex with Xyzol at 9', 'Zorvex ke badle Xyzol 8 baje', 'ab Zorvex nahi Xyzol leni hai 8 baje']) for (const acts of [[N('20:00')], [pill('Zorvex', '20:00'), N('20:00')]]) {
    const x = await life(said, acts, [Z]), q = await x.asks(); assert.match(labels(q)[0], /\d\d:00, every day|Roz \d\d:00/, said); assert.ok(!/still rings|abhi bhi/.test(q!.text), said); await x.tap(q!.options[0].key);
    const s = await x.asks(); assert.match(s?.text ?? '', /Zorvex (?:still rings|abhi bhi bajegi)/, said); await x.tap(s!.options.find((o) => /for good|Hamesha/.test(o.label))!.key); assert.equal(x.on().filter((y) => /^Xyzol \d/.test(y)).length, 1, `${said}: ${x.on()}`); assert.equal(x.on().length, 1, said);
  }
});
test('what is no tablet is not asked about as one', async () => {
  assert.equal(await (await life('Zorvex ke badle paise lena 5 baje', [act({ what: 'paise', time: '17:00' as Act['time'] })], [['Zorvex', '09:00']])).asks(), undefined, 'something to do once');
  { const q = await (await life('Zorvex is over, Pharmacy at 9 pm', [pill('Zorvex', '21:00')], [['Zorvex', '09:00']])).asks(); assert.match(q?.text ?? '', /I did not understand “is over Pharmacy”/, 'a word behind "over" is asked about as before'); }
  assert.ok((await life('Dr Rao discontinued Metformin', [pill('Rao'), pill('Metformin')])).on().includes('Rao 08:00'), 'a doctor who ended one: as without this rule');
  for (const [said, ...names] of [['Replace bulb with LED at 5 pm', 'Bulb'], ['Replace Arjun with Kiran at 5 pm', 'Arjun'], ['From Delhi to Mumbai', 'Delhi'], ['Switch from Jio to Airtel', 'Jio'], ['Zorvex ki jagah kuch nahi', 'Zorvex', 'Kuch nahi'], ['Exchange Zorvex for refund at 5 pm', 'Zorvex', 'Refund']]) assert.equal(await here(said, names.map((x) => pill(x, '17:00'))), false, said);
});
test('it never offers to stop a tablet of another person than the one spoken of, and somebody else in the sentence or on record keeps this away', async () => {
  const T = [pill('Telma', '09:00')], M: [string, string] = ['Metformin', '20:00'], A: [string, string] = ["Amma's Metformin", '20:00'];
  for (const said of ['Give Amma Telma instead of Metformin at 9 am', 'Amma ko Metformin ki jagah Telma 9 baje', 'Switch Amma from Metformin to Telma at 9 am', 'Telma instead of Metformin for Amma at 9 am', 'Give her Telma instead of Metformin at 9 am', 'Switch Ramesh from Metformin to Telma at 9 am']) for (const on of [[M], [A], [M, A]]) for (const acts of [T, [{ ...T[0], who: 'Amma' }], [pill('Metformin', '09:00'), T[0]]]) assert.equal(await here(said, acts, on), false, `${said}, ${on.join(' and ')}`);
  assert.equal(await here('Switch from Metformin to Telma at 9 am', [{ ...T[0], who: 'Amma' }], [M]), false, 'the reader heard whose it is');
  for (const said of ['Switch from Metformin to Telma at 9 am', 'swap metformin for telma at 9am']) { assert.equal(await here(said, T, [M, A]), false, said); assert.equal(await here(said, undefined, [["Amma's Telma", '09:00']]), false, said); assert.equal(await here(said, T, [M]), true, `${said}: one's own alone is asked about`); }
});
test('a day, a part of the day, two hours, a third thing, a not in front, a question or another language: none of it is asked about here', async () => {
  for (const said of ['Zorvex 5 days more, then Xyzol instead, 9 pm', 'Zorvex until Sunday, then Xyzol at 9 pm', 'Switch from Zorvex to Xyzol tomorrow at 9 pm', 'Switch from Zorvex to Xyzol from Monday at 9 pm', 'Switch from Zorvex to Xyzol for 10 days at 9 pm', 'Switch from Zorvex to Xyzol every Sunday at 9 pm', 'Switch from Zorvex to Xyzol this evening at 9', 'Xyzol instead of Zorvex at 9 am and 9 pm', 'Xyzol instead of Zorvex at 9 am, at 9 pm', 'Switch from Zorvex to Xyzol at 9 pm?', 'Switch from Zorvex to Xyzol at 9 pm and take Telma at 8 pm', 'Do not replace Zorvex with Xyzol at 9 pm', 'Should I switch from Zorvex to Xyzol at 9 pm?', 'If the fever stays, switch from Zorvex to Xyzol at 9 pm', 'Statt Zorvex nehme ich Xyzol um 21 Uhr', 'En lugar de Zorvex tomo Xyzol a las 21:00', 'Zorvex की जगह Xyzol 9 बजे', 'Zorvex బదులు Xyzol 9 గంటలకు', 'Take Zorvex and Xyzol at 9 pm instead of 8 pm', "Don't forget Zorvex and Xyzol at 9 pm"]) assert.equal(await here(said, [pill('Zorvex', '21:00'), pill('Xyzol', '21:00')]), false, said);
  // What the reader heard besides is not lost: a last day, a first day.
  const days = [{ ...pill('Zorvex'), until: '2026-12-27' }, { ...pill('Xyzol'), day: '2026-12-28' }]; assert.equal(await here(CHANGE[0], days), false);
  // A no stays a no, and a word is no tablet.
  for (const said of ['Metformin मत याद दिलाना', 'Metformin mat yaad dilana', 'Metformin nahi, kal lunga', 'Metformin is over, Pharmacy at 9 pm', 'Metformin is finished, buy another strip', 'Coffee instead of Metformin at 9 pm']) { assert.equal(await here(said, [pill('Metformin', '21:00')]), false, said); assert.equal(await here(said), false, said); }
});
