// One tablet in the place of another (#159): which of the two rings is asked, with both names on buttons, and neither rings unasked. What somebody wants is never silent. Zorvex and Xyzol are invented, and no list knows them.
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
  'Switch from Zorvex to Xyzol at 8 am', 'Replace Zorvex with Xyzol at 8 am', 'Not Zorvex but Xyzol at 8 am', 'Xyzol instead of Zorvex at 8 am', 'Instead of Zorvex, take Xyzol at 8 am', 'Zorvex is stopped, Xyzol at 8 am', 'Stop Zorvex, take Xyzol at 8 am', 'No Zorvex, Xyzol at 8 am', 'I no longer take Zorvex, now Xyzol at 8 am', 'Take Xyzol not Zorvex at 8 am', 'The doctor has replaced Zorvex by Xyzol, 8 am daily', 'Zorvex was replaced by Xyzol at 8 am', "Zorvex didn't suit me, Xyzol at 8 am now", 'Old tablet Zorvex, new tablet Xyzol at 8 am', 'switch from zorvex to xyzol at 8 am', 'Stop Zorvex, Xyzol at 8 am instead',
  'Zorvex band karke Xyzol subah 8 baje', 'Zorvex ki jagah Xyzol subah 8 baje', 'Zorvex ke badle Xyzol subah 8 baje', 'Zorvex nahi, Xyzol subah 8 baje', 'Xyzol lo Zorvex ki jagah, subah 8 baje', 'Zorvex se Xyzol par switch karo, subah 8 baje',
  'Zorvex की जगह Xyzol सुबह 8 बजे', 'Zorvex बंद करके Xyzol सुबह 8 बजे', 'Zorvex नहीं, Xyzol लेनी है सुबह 8 बजे', 'ज़ोरवेक्स की जगह ज़ाइज़ोल सुबह 8 बजे', 'ज़ोरवेक्स बंद करके ज़ाइज़ोल सुबह 8 बजे',
  'Zorvex badulu Xyzol 8 gantalaku', 'Zorvex బదులు Xyzol ఉదయం 8 గంటలకు', 'Zorvexకి బదులుగా Xyzol ఉదయం 8 గంటలకు', 'Zorvex ఆపేసి Xyzol ఉదయం 8 గంటలకు', 'జోర్వెక్స్ వద్దు, జైజోల్ ఉదయం 8 గంటలకు', 'Deja Zorvex y empieza Xyzol a las 8', 'Xyzol en lugar de Zorvex a las 8'];

test('a tablet that is changed for another is asked about with both names, and neither rings unasked, however the change was said and read (#159)', async () => {
  // The reader took both, only the old one, or made one of the two.
  for (const said of CHANGE) for (const [how, acts] of [['both', both], ['the old one', [pill('Zorvex')]], ['one of two', [pill('Zorvex Xyzol')]]] as const) {
    const x = await life(said, [...acts]); if (how === 'one of two' && /जो|ज़ो|జో/.test(said)) continue; const q = await x.asks(), l = labels(q);
    assert.deepEqual(x.on(), [], `${said}, read as ${how}: nothing rings before the answer`); assert.ok(l.some((y) => /xyzol|ज़ाइज़ोल|జైజోల్/i.test(y)) && l.some((y) => /zorvex|ज़ोरवेक्स|జోర్వెక్స్/i.test(y)), `${said}, read as ${how}: ${l.join(' / ')}`);
  }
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
  assert.deepEqual(await rung('Switch from Zorvex to Xyzol', '10:30', two('')), ['12-17T18:00']); assert.deepEqual(await rung('Xyzol is over', '18:30', [pill('Xyzol', '20:00')]), ['12-17T20:00']);
  // The same where the gate asks how far a no reaches.
  assert.deepEqual(await rung('no thyroid tablet at 6 am and BP tablet at 9 pm', '18:30'), ['12-17T21:00', '12-18T06:00']);
});
test('where the reader named only the new one, it rings as it did', async () => {
  for (const said of ['Switch from Zorvex to Xyzol at 8 am', 'Not Zorvex but Xyzol at 8 am', 'Zorvex ki jagah Xyzol subah 8 baje', 'Zorvex బదులు Xyzol ఉదయం 8 గంటలకు']) assert.deepEqual((await life(said, [pill('Xyzol')])).on(), ['Xyzol 08:00'], said);
});
test('an old one that rings already rings on until somebody says that it ends, and that is asked, while the new one rings', async () => {
  for (const said of CHANGE.slice(0, 5)) for (const acts of [both, [pill('Xyzol')]]) {
    const x = await life(said, acts, [['Zorvex', '08:00']]); assert.deepEqual(x.on(), ['Xyzol 08:00', 'Zorvex 08:00'], said); const q = await x.asks(); assert.match(q?.text ?? '', /Zorvex still rings/, said);
    await x.tap(q!.options.find((o) => /for good/.test(o.label))!.key); assert.deepEqual(x.on(), ['Xyzol 08:00'], said);
  }
});
test('the day, the owner and what else was said keep their places', async () => {
  const q = async (said: string, acts: object[] = both) => labels(await (await life(said, acts)).asks());
  assert.deepEqual((await q('Switch from Zorvex to Xyzol every Sunday at 8 am'))[0], 'Xyzol, 08:00, every Sunday');
  // The day on which a change begins is not its only day.
  assert.deepEqual((await q('Switch from Zorvex to Xyzol tomorrow at 8 am'))[0], 'Xyzol, 08:00, every day, from Thu 24');
  assert.deepEqual((await q('Give Amma Xyzol instead of Zorvex at 8 am')).slice(0, 2), ["Amma's Xyzol, 08:00, every day", "Amma's Zorvex, 08:00, every day"]);
  assert.deepEqual((await q('Switch from Zorvex 40 to Zorvex 80 at 8 am', [pill('Zorvex 40'), pill('Zorvex 80')])).slice(0, 2), ['Zorvex 80, 08:00, every day', 'Zorvex 40, 08:00, every day']);
  assert.deepEqual((await q('Call Asha at 5 pm and switch from Zorvex to Xyzol at 8 am', [...both, act({ what: 'Call Asha', time: '17:00', day: 'today' as Act['day'] })])).slice(0, 2), ['Xyzol, 08:00, every day', 'Zorvex, 08:00, every day']);
});
test('one that has had its time is asked about too', async () => {
  for (const said of ["I don't need Xyzol any more", 'Xyzol is over']) { const x = await life(said, [pill('Xyzol')]); assert.deepEqual(x.on(), [], said); assert.ok(labels(await x.asks()).includes('No reminder'), said); }
  const x = await life('Stop Metformin and Xyzol for a week', [pill('Metformin'), pill('Xyzol')]); assert.deepEqual(x.on(), []); assert.equal(labels(await x.asks()).length, 3);
});
test('without a model a change between two that the phone knows is asked with both names, and the new one is not silent', async () => {
  for (const said of ['Switch from Metformin to Ecosprin at 8 am', 'Ecosprin instead of Metformin at 8 am', 'Metformin is stopped, Ecosprin at 8 am', 'Stop Metformin and start Xyzol at 8 am']) { const x = await life(said), l = labels(await x.asks()); assert.deepEqual(x.on(), [], said); assert.ok(l.length > 2 && l.some((y) => /Metformin/.test(y)) && l.some((y) => /Ecosprin|Xyzol/.test(y)), `${said}: ${l.join(' / ')}`); }
});
test('a no or a change that is about something else asks nothing more: what somebody wants rings as before', async () => {
  for (const said of ['Take Zorvex and Xyzol at 8 am, no milk', 'Take Zorvex and Xyzol at 8 am instead of 9 am', "Don't forget Zorvex and Xyzol at 8 am", 'Zorvex aur Xyzol subah 8 baje lena, bhoolna mat', 'Zorvex ke saath Xyzol subah 8 baje', 'Zorvex mat bhoolna, Xyzol bhi subah 8 baje', 'The tea is finished, take Zorvex and Xyzol at 8 am', "I haven't stopped Zorvex, and now Xyzol at 8 am", 'Not only Zorvex but Xyzol too at 8 am', 'Take Zorvex from the blue box and Xyzol from the red box at 8 am', 'ज़ोरवेक्स और ज़ाइज़ोल सुबह 8 बजे, दूध नहीं']) {
    const x = await life(said, both), q = await x.asks(); assert.ok(!labels(q).some((y) => /^Xyzol, /.test(y)) || !labels(q).some((y) => /^Zorvex, /.test(y)), `${said}: ${labels(q).join(' / ')}`); assert.ok(q || x.on().length === 2, said);
  }
  assert.deepEqual((await life('Take Metformin at 8 am, not Xyzol', [pill('Metformin'), pill('Xyzol')])).on(), ['Metformin 08:00']);
  // What is no tablet is changed as it was.
  { const x = await life('Switch from Airtel to Jio tomorrow', [act({ what: 'Switch from Airtel to Jio', day: 'tomorrow' as Act['day'] })]); assert.equal(await x.asks(), undefined); }
  // A name that is no name: the words behind a no.
  for (const said of ['मेटफॉर्मिन बंद करो', 'Metformin is finished, buy another strip']) { const l = labels(await (await life(said, [pill('Metformin')])).asks()); assert.ok(!l.some((y) => /करो|buy/.test(y)), said); }
});
test('the phone alone, and a third tablet is named: no question about two of them, or the third would be on no button and never ring', async () => {
  for (const said of ['Stop Zorvex and take Metformin at 8 pm and Telma at 9 pm', 'Switch from Zorvex to Metformin at 8 pm and take Telma at 9 pm']) { const x = await life(said), q = await x.asks(); assert.ok(q, said); assert.ok(!/Which one/.test(q.text), `${said}: ${q.text}`); assert.ok(['20:00', '21:00'].every((at) => (q as { rings?: string[] }).rings?.includes(at) || q.text.includes(at) || labels(q).some((l) => l.includes(at))), `${said}: both hours, ${q.text} ${labels(q)}`); assert.deepEqual(await x.on(), [], said); }
});
test('a third tablet in the same sentence rings by its own words, and the two are still asked about, however many of them were read', async () => {
  for (const said of ['Switch from Zorvex to Xyzol at 8 pm and take Telma at 9 pm', 'Stop Zorvex and take Xyzol at 8 pm and Telma at 9 pm', 'Not Zorvex but Xyzol at 8 pm, Telma at 9 pm', 'Take Telma at 9 pm, and Xyzol instead of Zorvex at 8 pm', 'Zorvex ki jagah Xyzol raat 8 baje aur Telma raat 9 baje', 'Zorvex बंद करके Xyzol रात 8 बजे और Telma रात 9 बजे']) {
    const T = pill('Telma', '21:00'), a = await life(said, [pill('Zorvex', '20:00'), pill('Xyzol', '20:00'), T]), l = labels(await a.asks()); assert.deepEqual(a.on(), ['Telma 21:00'], said); assert.ok(/^Xyzol, .*20:00/.test(l[0]) && /^Zorvex, .*20:00/.test(l[1]), `${said}: ${l.join(' / ')}`);
    assert.deepEqual((await life(said, [pill('Xyzol', '20:00'), T])).on(), ['Telma 21:00', 'Xyzol 20:00'], `${said}: the old one was left out by the reader`);
  }
  // One that nobody here knows, and no model: no question about the other two at its hour.
  const x = await life('Zorvex ki jagah Metformin raat 8 baje aur Quorvin raat 9 baje'); assert.ok(!labels(await x.asks()).some((y) => /^(?:Metformin|Zorvex), /.test(y)));
});
