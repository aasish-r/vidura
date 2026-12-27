// No promise to ring where nothing can ring (#65). Somebody waited three mornings for "I will ask about the tablet at 08:00" in a browser.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agenda } from '../src/phone.ts';
import { ABROAD } from '../../assistant/src/abroad.ts';
import { LINES } from '@vidura/assistant/lines';
import { UNSAID } from '../../assistant/src/lines-unsaid.ts';
import { createEngine, type Options } from '../src/host.ts';

/** "I will ring", "I will remind you", in each language we answer in. */
const PROMISE = /\b(I will|I'll|shall I) (ask|remind|call|ring|tell|wake)\b|yaad (dila(ya jay)?[eu]?ga|dilana hai)|kiske liye bajana|liye bajana|\b(te lo recuerdo|te aviso|lo hago sonar|devo (lembrar|tocar)|vais vous|dois-je|soll ich|ricordo\?|devo suonare)/i;
const PAGE = [LINES.cannotRing.en, LINES.cannotRing.hi, ...ABROAD.cannotRing], OFF = [LINES.ringsOff.en, LINES.ringsOff.hi, ...ABROAD.ringsOff];
const life = (o: Partial<Options> = {}) => { let now = Date.parse('2026-12-23T10:00:00+05:30'); const e = createEngine({ rules: true, clock: () => (now += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...o }); return { e, to: (t: string) => { now = Date.parse(`${t}:00+05:30`); } }; };
const phone = { place: () => ({ kind: 'phone' as const }) };
/** Each with the language that the answer has to be in: its place in the two lists above. */
const SAID: [string, number][] = [['Remind me to take my tablet every morning at eight', 0], ['Remind me to water the tulsi every day at 9', 0], ['Call Asha tomorrow at 7 pm', 0], ['thyroid tablet at 6', 0], ['Remind me at 11 to oil the door', 0], ['roz subah 8 baje dawai yaad dilana', 1], ['kal shaam 5 baje bank ko phone karna yaad dilana', 1],
  ['Recuérdame tomar la pastilla cada día a las 8', 2], ['Recuérdame llamar al banco mañana a las 17:00', 2], ['Lembre-me de tomar o remédio todos os dias às 8', 3], ['Rappelle-moi de prendre mon comprimé chaque jour à 8 h', 4], ['Ricordami di prendere la pastiglia ogni giorno alle 8', 6]];
const answered = async (e: ReturnType<typeof life>['e'], said: string) => { const asked = await e.say(said), q = asked.question; if (q) { const o = q.options.find((x) => /\d/.test(x.label))!; assert.ok((await e.run({ do: 'choose', turn: asked.id, key: o.key })).ok, said); } return { asked, turn: await e.once('turn', { id: asked.id }) }; };

test('where nothing can ring, every answer with an hour says so itself, in its own language, and none promises it', async () => {
  for (const [o, ring, all] of [[{}, undefined, PAGE], [phone, 'no', OFF]] as const) {
    const { e } = life(o); if (ring) await e.run({ do: 'ringing', ring }); let n = 0;
    for (const [said, i] of [...SAID, ...SAID.slice(1, 3)]) {      // the first sentence of all, the second and the fourteenth
      const { asked, turn } = await answered(e, said); n++; assert.ok(turn.line?.endsWith(` ${all[i]}`), `${n} ${said}: ${turn.line}`); assert.equal(turn.ringsOff, ring && true);
      for (const x of [asked.line, asked.question?.text, turn.line]) assert.doesNotMatch(x ?? '', PROMISE, said); if (asked.question) assert.ok(asked.mayRing || /This page cannot ring\. When|Notifications are off, so nothing rings\. When|baj nahi sakta|kuch nahi bajega|no puede sonar|nada suena|não pode tocar|nada toca|peut pas sonner|rien ne sonne|può suonare|non suona niente/.test(asked.question.text), `in the question, or right under it: ${asked.question.text}`); assert.ok(!(asked.mayRing && /cannot ring/.test(asked.question!.text)), 'and once'); assert.equal(turn.mayRing, undefined);
    }
    assert.equal(n, 14);
  }
});
test('the four questions about a reminder promise none either', async () => {
  for (const said of ['Remind me to call Asha', 'Remind me at 11 to call Asha and oil the door', 'Every day at 6 in the morning, please.', 'Erinnere mich daran, Asha anzurufen']) for (const [o, ring] of [[{}, undefined], [phone, 'no'], [phone, 'yes']] as const) {
    const { e } = life(o); if (ring) await e.run({ do: 'ringing', ring }); const t = await e.say(said), text = t.question?.text ?? ''; assert.ok(text, said);
    if (ring === 'yes') { assert.match(text, /remind you|erinnern/, said); continue; } assert.doesNotMatch(text, PROMISE, text); assert.match(text, ring ? /^(Notifications are off|Die Mitteilungen sind aus)/ : /^(This page cannot ring|Diese Seite kann nicht klingeln)/); assert.equal(t.mayRing, undefined, 'said once'); assert.equal(t.ringsOff, ring && true);
  }
});
test('also while the answer still offers "Only today"', async () => {
  const { e } = life(), t = await e.say('Remind me to take my tablet at 6'); await e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => o.label === '18:00')!.key }); const now = await e.once('turn', { id: t.id }); assert.equal(now.state, 'asking'); assert.match(now.question!.text, /^Tablet, every day at 18:00\. This page cannot ring, so/); assert.deepEqual(now.question!.options.map((o) => o.label), ['Only today']);
});
test('the grey line stays only where the sentence does not say it', async () => {
  const foot = async (said: string) => (await life().e.say(said)).first?.foot ?? ''; assert.doesNotMatch(await foot('Remind me to take my tablet every morning at eight'), /cannot ring/); assert.match(await foot('Dentist on Friday at four'), /cannot ring/, 'an appointment has its row in the day, and no phone rings for it either'); assert.doesNotMatch(await foot('Buy milk'), /ring/);
});
test('a phone promises only once it has said yes, and the same answer follows what the phone allows', async () => {
  const { e } = life(phone), t = await e.say('Remind me to take my tablet every morning at eight'), line = async () => (await e.once('turn', { id: t.id })).line, quiet = 'Noted. I will put the tablet in your day at 08:00 each morning.';
  assert.equal(await line(), quiet, 'nobody knows yet'); for (const [ring, want] of [['ask', quiet], ['yes', 'Noted. I will ask about the tablet at 08:00 each morning.'], ['no', `${quiet} ${LINES.ringsOff.en}`], ['yes', 'Noted. I will ask about the tablet at 08:00 each morning.']] as const) { await e.run({ do: 'ringing', ring }); assert.equal(await line(), want, ring); }
  const drawn: (string | undefined)[] = [], stop = e.watch('turn', { id: t.id }, (x) => { drawn.push(x.line); }); await e.run({ do: 'ringing', ring: 'no' }); await new Promise((r) => setTimeout(r, 20)); stop(); assert.equal(drawn.at(-1), `${quiet} ${LINES.ringsOff.en}`, 'an open page changes by itself');
});
test('a browser beside their phone promises nothing and complains of nothing: the phone does the ringing', async () => {
  const { e } = life({ place: () => ({ kind: 'web' as const, devices: [{ id: 'a', name: 'Vidura on Android', note: '', thisOne: false, phone: true }] }) }), t = await e.say('Remind me to take my tablet every morning at eight'); assert.equal(t.line, 'Noted. I will put the tablet in your day at 08:00 each morning.');
});
test('it is said while there is still something to ring for: not of what has no hour, is done, taken back or over', async () => {
  const { e, to } = life(); for (const said of ['Buy milk', 'Lunch 400', 'Dentist on Friday at four']) assert.doesNotMatch((await e.say(said)).line ?? '', /ring/, said);
  const call = await e.say('Call Asha tomorrow at 7 pm'), again = async () => (await e.once('turn', { id: call.id })).line ?? ''; assert.match(await again(), /cannot ring/); assert.ok((await e.run({ do: 'undo', change: call.change! })).ok); assert.doesNotMatch(await again(), /cannot ring/);
  const two = await e.say('Call Kiran tomorrow at 7 pm'); to('2026-12-24T19:30'); e.tick(); assert.doesNotMatch((await e.once('turn', { id: two.id })).line ?? '', /cannot ring/);
});
test('no fixed line of ours promises to ring but those that the phone\'s yes stands behind', () => {
  const mine = /\bI will (ask|remind|call|ring)\b/, ok = new Set(['guessBack', 'remindsAt']); assert.deepEqual(Object.entries({ ...LINES, ...UNSAID }).filter(([k, l]) => mine.test(l.en) && !ok.has(k)).map(([k]) => k), []);
});

// ---- proposal 023: whoever is offered a ring gets one, and "remind me an hour before" rings
const ist = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(5, 16).replace('T', ' ');
const rung = async (e: ReturnType<typeof life>['e']) => { let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 5)); stop(); return a!.entries.filter((x) => !x.after && !x.id.startsWith('open/')); };
test('what the offer names is on the agenda, at that very hour, and what is not there is not offered', async () => {
  for (const [said, at] of [['Dentist on Friday at four', undefined], ['Gym every Monday at 7am', undefined], ['Call the bank on Friday at five', '12-25 17:00'], ['Remind me to take my tablet every morning at eight', '12-24 08:00'], ['Dentist on Friday at 5 pm, remind me an hour before', '12-25 16:00'], ['Buy milk', undefined], ['Lunch 400', undefined]] as const) {
    const { e } = life(phone); await e.run({ do: 'ringing', ring: 'ask' }); const t = await e.say(said), offer = (await e.once('offer', { turn: t.id, device: { ring: 'ask' } })).offer, first = (await rung(e))[0];
    if (!at) { assert.notEqual(offer?.key, 'ring', said); assert.equal(first, undefined, said); continue; }
    assert.equal(offer?.line, `To ring you at ${at.slice(6)}, I need your phone's leave.`, said); assert.equal(ist(first.at), at, said);
  }
});
test('"remind me an hour before" rings then, says when, and only where it can', async () => {
  for (const [said, at, line] of [['Dentist on Friday at 5 pm, remind me an hour before', '12-25 16:00', 'Noted. I will keep Friday at 17:00 for the dentist. I will remind you at 16:00.'], ['Remind me an hour before the dentist on Friday at 5 pm', '12-25 16:00', 'Noted. I will keep Friday at 17:00 for the dentist. I will remind you at 16:00.'],
    ['Call the bank on Friday at five, remind me 10 minutes before', '12-25 16:50', 'Noted. I will keep Friday at 17:00 for calling the bank. I will remind you at 16:50.'], ['Exam on Friday at 9, remind me one day before', '12-24 09:00', 'Noted. I will keep Friday at 09:00 for the exam. I will remind you on Thu 24 at 09:00.'], ['Dentist on Friday, remind me the day before', '12-24 10:00', 'Noted. I will keep Friday for the dentist. I will remind you on Thu 24 at 10:00.']] as const) {
    const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say(said); assert.equal(t.line, line); const all = await rung(e); assert.deepEqual(all.map((x) => ist(x.at)), [at], said); assert.doesNotMatch(all[0].locked, /dentist|bank|exam/i, 'a locked phone names nothing');
    await e.run({ do: 'ringing', ring: 'ask' }); assert.match((await e.once('turn', { id: t.id })).line!, /The reminder is for /); await e.run({ do: 'ringing', ring: 'no' }); assert.match((await e.once('turn', { id: t.id })).line!, /Notifications are off, so I cannot call you then\.$/);
    const w = await life().e.say(said); assert.match(w.line!, /This page cannot ring, so I cannot call you then\.$/); assert.doesNotMatch(w.line!, PROMISE);
  }
});
test('the reminder goes with the thing: moved, taken back, said afterwards, and never late', async () => {
  const { e, to } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); await e.say('Dentist on Friday at 5 pm'); assert.deepEqual(await rung(e), []);
  const t = await e.say('remind me an hour before'); assert.equal(t.line, 'Noted. I will remind you at 16:00.'); const at = async () => (await rung(e)).map((x) => ist(x.at)); assert.deepEqual(await at(), ['12-25 16:00']);
  const id = [...e.store.haps()].find((h) => h.ahead)!.id; assert.ok((await e.run({ do: 'move', id, day: '2026-12-26', at: '11:00' } as never)).ok); assert.deepEqual(await at(), ['12-26 10:00'], 'it moves along');
  await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await at(), [], 'and goes with an Undo');
  const { e: late } = life(phone); await late.run({ do: 'ringing', ring: 'yes' }); assert.match((await late.say('Dentist today at 10:30, remind me an hour before')).line!, /too soon for a reminder before it\.$/); assert.deepEqual(await rung(late), []); void to;
});
test('with no hour the hour of the thing itself is asked for, and the reminder is counted from the answer', async () => {
  const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say('Dentist on Friday, remind me an hour before'); assert.equal(t.question?.text, 'At what time, for Dentist?'); await e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => o.label === '13:00')!.key });
  assert.deepEqual((await rung(e)).map((x) => ist(x.at)), ['12-25 12:00']); assert.match((await e.once('turn', { id: t.id })).line!, /I will remind you at 12:00\.$/);
});
test('a model gets the sentence without those words, and what it reads has the reminder all the same', async () => {
  let got = ''; const { e } = life({ ...phone, relay: (async (job: string, x: { text?: string }) => { if (job !== 'understand') return { ok: false, why: 'resting' }; got = JSON.stringify(x); return { ok: true, out: { acts: [{ do: 'event', what: 'Zahnarzt', gloss: 'dentist', who: '', amount: '', day: 'fri', time: '17:00', until: '', repeat: '' }], unsure: 'none' } }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say('Zahnarzt am Freitag um 17 Uhr, erinnere mich eine Stunde vorher'); assert.match(got, /Zahnarzt am Freitag/); assert.doesNotMatch(got, /Stunde|erinnere/);
  assert.match((await e.once('turn', { id: t.id })).line!, /(I will remind you at 16:00|Ich erinnere dich: 16:00)\.$/); assert.deepEqual((await rung(e)).map((x) => ist(x.at)), ['12-25 16:00']);
});
test('a length of every size rings at that very minute, over midnight and over the day before', async () => {
  for (const [len, min] of [['1 minute', 1], ['7 minutes', 7], ['twenty five minutes', 25], ['quarter of an hour', 15], ['an hour and 30 minutes', 90], ['2.5 hours', 150], ['seventeen hours', 1020], ['17 hours and 1 minute', 1021], ['a day and a half', undefined], ['2 days', 2880]] as const) {
    const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say(`Dentist on Sunday at 5 pm, remind me ${len} before`), at = (await rung(e)).map((x) => x.at); if (min === undefined && t.state === 'asking') continue;
    assert.equal(t.state, 'done', len); assert.deepEqual(at.map(ist), [ist(Date.parse('2026-12-27T17:00:00+05:30') - (min ?? 2160) * 60_000)], len);
  }
});
test('what was not understood about the reminder is named and asked, the rest is done, and nothing rings unasked', async () => {
  for (const words of ["don't remind me an hour before", 'remind me an hour or two before', 'remind me a day before and an hour before', 'no need to remind me an hour before', 'remind me about an hour before', 'remind me 10 to 15 minutes before']) {
    const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say(`Dentist on Friday at 5 pm, ${words}`);
    assert.equal(t.question?.text, `I did not understand “${words}”. How long before shall I remind you?`); assert.deepEqual(t.question!.options.map((o) => o.label), ['10m before', '30m before', '1h before', 'A day before', 'No reminder']); assert.deepEqual(await rung(e), [], words);
    const one = [...e.store.haps()].filter((x) => x.act !== 'said'); assert.equal(one.length, 1); assert.equal(one[0].when.start, '2026-12-25T17:00');
    await e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => o.label === '1h before')!.key }); assert.deepEqual((await rung(e)).map((x) => ist(x.at)), ['12-25 16:00']); assert.equal([...e.store.haps()].filter((x) => x.act !== 'said').length, 1, 'and there is one dentist');
  }
  const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say("Dentist on Friday at 5 pm, don't remind me an hour before"); await e.run({ do: 'choose', turn: t.id, key: t.question!.options.at(-1)!.key }); assert.deepEqual(await rung(e), []); assert.equal([...e.store.haps()].filter((x) => x.act !== 'said').length, 1);
  const w = await life().e.say('Dentist on Friday at 5 pm, remind me an hour or two before'); assert.match(w.question!.text, /This page cannot ring\. How long before should it be\?$/); assert.doesNotMatch(w.question!.text, PROMISE);
});
test('a medicine answers as if nothing had been read ahead, also when a model finds it only later', async () => {
  for (const said of ['Metformin every day at 8 am, remind me an hour before', 'Remind me 30 minutes before breakfast to take Metformin', 'BP tablet at 9 am, remind me 10 minutes before']) { const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); await e.say(said); assert.ok(![...e.store.haps(), ...e.store.things()].some((x) => x.ahead), said); assert.ok((await rung(e)).every((x) => /T0[789]:00|:30/.test(new Date(x.at + 19_800_000).toISOString())), said); }
  const { e } = life({ ...phone, relay: (async (job: string) => job !== 'understand' ? { ok: false, why: 'resting' } : { ok: true, out: { acts: [{ do: 'task', what: 'Korvanil', gloss: 'medicine', who: '', amount: '', day: 'fri', time: '17:00', until: '', repeat: '' }], unsure: 'none' } }) as never });
  await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say('Korvanil lena shukravar ko 5 baje, ek ghanta pehle yaad dilana'), now = await e.once('turn', { id: t.id });
  assert.match(now.question!.text, /ek ghanta pehle” samajh nahi aaya/); assert.ok(![...e.store.haps(), ...e.store.things()].some((x) => x.ahead) && !JSON.stringify([...e.store.haps()]).includes('"ahead"'), 'nothing of it, also not behind a button');
});
test('two hours, another day and what is done before something else: named and asked, and no hour is made up', async () => {
  for (const said of ['Dentist on Friday at 5 pm and gym on Saturday at 7 am, remind me an hour before', 'Remind me to call Asha an hour before the dentist on Friday at 5 pm']) { const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); const t = await e.say(said); assert.match(t.question!.text, /^I did not understand “/, said); assert.equal(t.state, 'asking'); assert.ok([...e.store.haps()].every((x) => x.act === 'said'), said); }
});
// ---- what a second tester found, who had not seen the rules
const kept = (e: ReturnType<typeof life>['e']) => [...e.store.haps()].filter((h) => h.act !== 'said'), ready = async () => { const { e } = life(phone); await e.run({ do: 'ringing', ring: 'yes' }); return e; };
test('whatever stands behind the reminder is a part of it: a take-back, a second thought, a condition. Nothing rings, and the dentist stays on Friday', async () => {
  for (const tail of ['remind me an hour before, nevermind', 'recuérdame una hora antes, déjalo', 'me lembre uma hora antes, deixa pra lá', 'rappelle-moi une heure avant, laisse tomber', "ricordami un'ora prima, lascia stare", 'erinnere mich eine Stunde vorher, lass es', 'एक घंटा पहले याद दिलाना रहने दो', 'ek ghanta pehle yaad dilana rehne do', 'remind me an hour before, I mean two', 'remind me an hour before. Actually two hours.', 'remind me an hour before, nah', 'delete the reminder an hour before', 'evita recordarme una hora antes', 'remind me an hour before on Thursday', 'remind me an hour before every day', 'remind me one day before Thursday', 'remind me the day before at 6 pm', 'remind me an hour before my meeting', 'remind me an hour before only if it rains', 'remind me 1.30 hours before']) {
    const e = await ready(), t = await e.say(`Dentist on Friday at 5 pm, ${tail}`); assert.equal(t.state, 'asking', tail); assert.ok(t.question!.text.includes(tail.replace(/\.$/, '')), t.question!.text); assert.deepEqual(kept(e).map((h) => [h.when.start, h.ahead]), [['2026-12-25T17:00', undefined]], tail); assert.deepEqual(await rung(e), [], tail);
    const f = await ready(); await f.say('Dentist on Friday at 5 pm'); await f.say(tail); assert.ok(kept(f).every((h) => h.when.start === '2026-12-25T17:00' && !h.ahead), `said afterwards: ${tail}`);
  }
  for (const tail of ['remind me an hour before, thanks', 'remind me an hour before ok?', 'an hour before, remind me please']) { const e = await ready(); await e.say(`Dentist on Friday at 5 pm, ${tail}`); assert.deepEqual((await rung(e)).map((x) => ist(x.at)), ['12-25 16:00'], tail); }
});
test('said afterwards it is about what can ring before its hour. Of the rest it is asked, or said that it was not understood', async () => {
  for (const [first, then, options] of [['Dentist on Friday', 'remind me an hour before', ['A day before', 'No reminder']], ['Gym every Monday', 'remind me 10 minutes before', ['A day before', 'No reminder']], ['Lunch 400', 'remind me an hour before', undefined], ['Buy milk', 'remind me an hour before', undefined]] as const) {
    const e = await ready(); await e.say(first); const t = await e.say(then); assert.deepEqual(t.question?.options.map((o) => o.label), options, first); assert.match(t.question?.text ?? t.line!, /^I did not understand “/); assert.ok([...e.store.haps(), ...e.store.things()].every((x) => !x.ahead), first); assert.deepEqual(await rung(e), []);
  }
  const e = await ready(); await e.say('Dentist on Friday at 5 pm'); const t = await e.say('remind me an hour before the dentist'); assert.equal(t.line, 'Noted. I will remind you at 16:00.'); assert.equal(kept(e).length, 1, 'no second dentist');
  const f = await ready(); await f.say('Dentist on Friday at 5 pm'); const q = await f.say('remind me about an hour before'); await f.run({ do: 'choose', turn: q.id, key: 'before60' }); assert.equal((await f.once('turn', { id: q.id })).line, 'Noted. I will remind you at 16:00.', 'and not that it has no day now');
});
test('what nobody here can read gets no hour of today, two things get no reminder without a word, and other people\'s words set none', async () => {
  for (const said of ['dentist fri 5pm remind me 1 hr before', 'Meeting on Friday from 5 to 7 pm, remind me an hour before', 'Dentist on Friday before 5 pm, remind me an hour before', 'If it rains on Friday, remind me an hour before the match at 5 pm', 'Dentista el viernes a las 17:00, recuérdame una hora antes', 'Tell Asha to remind me an hour before the dentist on Friday at 5 pm']) {
    const e = await ready(), t = await e.say(said); assert.equal(t.state, 'asking', said); assert.deepEqual(kept(e), [], said); assert.ok(t.question!.text.includes('hour before') || t.question!.text.includes('1 hr before') || t.question!.text.includes('hora antes'), t.question!.text); assert.ok(!t.question!.options.some((o) => /17:00|19:00/.test(o.label)), said);
  }
  const e = await ready(), t = await e.say('Dentist on Friday at 5 pm and buy milk, remind me an hour before'); assert.match(t.question!.text, /^I did not understand “remind me an hour before”/); assert.ok([...e.store.haps(), ...e.store.things()].every((x) => !x.ahead));
});
test('what is injected or dripped is a medicine in every language, and is not read ahead', async () => {
  for (const what of ['Jab', 'Inyección', 'Gocce', 'Tropfen', 'Spritze', 'Piqûre', 'Sui', 'सुई', 'Vaccination']) { const e = await ready(); await e.say(`${what} tomorrow at 9 am, remind me 10 minutes before`); assert.ok([...e.store.haps(), ...e.store.things()].every((x) => !x.ahead), what); assert.ok((await rung(e)).every((x) => ist(x.at) !== '12-24 08:50'), what); }
});
test('a reminder before something is promised only when the phone holds it already, and otherwise the answer says when it is for', async () => {
  for (const [day, line] of [['12 January', /I will remind you at 16:00\.$/], ['14 January', /The reminder is for 16:00\.$/], ['25 March', /The reminder is for 16:00\.$/]] as const) {
    const e = await ready(), t = await e.say(`Dentist on ${day} at 5 pm, remind me an hour before`), at = await rung(e); assert.match(t.line!, line, day); assert.equal(at.length, /I will remind/.test(t.line!) ? 1 : 0, `${day}: what is promised is on the agenda`);
  }
});
test('a move with a reminder in it does both, to the thing that is there, and makes nothing up where there is none', async () => {
  for (const [said, ahead] of [['Move the dentist to Saturday at 11 and remind me an hour before', 60], ['Move the dentist to Saturday at 11 and remind me an hour or two before', undefined]] as const) {
    const e = await ready(); await e.say('Dentist on Friday at 5 pm'); const t = await e.say(said); assert.deepEqual(kept(e).map((h) => [h.when.start, h.ahead]), [['2026-12-26T11:00', ahead]], said);
    assert.deepEqual((await rung(e)).map((x) => ist(x.at)), ahead ? ['12-26 10:00'] : [], said); if (!ahead) assert.match(t.question!.text, /^I did not understand “and remind me an hour or two before”/);
  }
  const e = await ready(), t = await e.say('Move the dentist to Saturday at 11 and remind me an hour before'); assert.deepEqual([kept(e), await rung(e)], [[], []]); assert.match(t.line!, /^Nothing called “dentist” is planned/);
});
