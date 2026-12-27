// "Remind me to call Asha on Christmas at 5 pm" rang today, and on Christmas nothing came (#79). An hour alone means today only when no other word of when is left. Read by the phone alone, on Wednesday 23 December at 15:26.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

async function life(country = 'IN', now = '2026-12-23T15:26') {
  const e = createEngine({ rules: true, clock: () => Date.parse(`${now}:00${country === 'IN' ? '+05:30' : '+02:00'}`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: country === 'IN' ? 'Asia/Kolkata' : 'Africa/Cairo', locale: `en-${country}`, relay: async () => ({ ok: false, why: 'late' }) });
  await e.run({ do: 'connect', source: 'model', on: false });
  const at = () => [...e.store.recs.values()].flatMap((x) => ('when' in x && 'thing' in x && x.thing && x.state === 'planned' ? [x.when.start ?? x.when.day ?? ''] : [])).sort();
  const names = () => e.store.things('task').map((x) => x.name), pick = async (turn: string, label: string) => { const t = await e.once('turn', { id: turn }), o = t.question!.options.find((x) => x.label === label); assert.ok(o, `${label}: ${t.question!.options.map((x) => x.label).join()}`); await e.run({ do: 'choose', turn, key: o.key }); };
  return { e, at, names, pick };
}
const ask = (x: string) => `Remind me to call Asha ${x}`;

test('a day that is the same date every year is that date, and leaves the name', async () => {
  for (const [said, day] of [['on March 5th at 5 pm', '2027-03-05'], ['on Jan. 5 at 5 pm', '2027-01-05'], ['on the 5th of March at 5 pm', '2027-03-05'], ['on Christmas at 5 pm', '2026-12-25'], ['on Christmas Day at 5 pm', '2026-12-25'], ['on Christmas Eve at 5 pm', '2026-12-24'], ['on Boxing Day at 5 pm', '2026-12-26'], ["on New Year's Eve at 5 pm", '2026-12-31'], ["on New Year's Day at 5 pm", '2027-01-01'], ['on 5 January 2028 at 5 pm', '2028-01-05']] as const) {
    const l = await life(), t = await l.e.say(ask(said)); assert.deepEqual([t.state, l.at(), l.names()], ['done', [`${day}T17:00`], ['Call Asha']], said);
  }
});
test('where Christmas may be in January it is asked, and nothing is filed before', async () => {
  const l = await life('EG'), t = await l.e.say(ask('on Christmas at 5 pm')); assert.deepEqual([t.state, l.at()], ['asking', []]);
});
test('a word of when that was not read is asked, and never becomes today', async () => {
  for (const said of ['next week at 5 pm', 'next month at 5 pm', 'in January at 5 pm', 'on Republic Day at 9 am', 'on Diwali at 6 pm', 'on Navroz at 6 pm', 'on her birthday at 9 am', "on Meera's birthday at 9 am", 'after Christmas at 5 pm', 'the day after Christmas at 5 pm', 'on payday at 5 pm', 'later at 5 pm', 'on Christmas about the cake at 5 pm'.replace('Christmas', 'Easter'), 'in the first week of January at 5 pm', 'on 5 and 6 January at 10 am', 'on Good Friday at 5 pm', 'on Easter Monday at 5 pm', 'on Raksha Bandhan at 5 pm', 'on Jan 5 and Jan 6 at 5 pm', 'Christmas at 5 pm', 'on the fifth at 5 pm', 'next Tue at 5 pm', 'the week after next at 5 pm', 'tomorrow or Friday at 5 pm', 'from 5 to 7 January at 5 pm', 'on 5, 6 and 7 January at 5 pm', 'at five or six pm', 'morning and evening at 7', 'next weekend at 5 pm', 'this weekend at 5 pm']) {
    const l = await life(), t = await l.e.say(ask(said)); assert.equal(t.state, 'asking', `${said}: ${t.line}`); assert.deepEqual(l.at(), [], said); assert.ok(t.question!.options.length > 1, `${said}: something to tap`);
  }
});
test('today is one of the buttons while its hour is still to come, and the tapped or typed day is the one that is kept', async () => {
  const a = await life(), t = await a.e.say(ask('on her birthday at 5 pm')); await a.pick(t.id, 'Today'); assert.deepEqual([a.at(), a.names()], [['2026-12-23T17:00'], ['Call Asha on her birthday']]);
  const over = await (await life()).e.say(ask('on her birthday at 9 am')); assert.ok(!over.question!.options.some((o) => o.label === 'Today'));
  const b = await life(), u = await b.e.say(ask('on her birthday at 5 pm')); assert.equal(u.state, 'asking'); await b.e.say('5 January'); assert.deepEqual(b.at(), ['2027-01-05T17:00']);
  for (const [typed, day] of [['January 5', '2027-01-05'], ['the 5th', '2027-01-05'], ['28 December', '2026-12-28'], ['5 Jan', '2027-01-05'], ['Friday', '2026-12-25']] as const) { const x = await life(); await x.e.say(ask('on her birthday at 5 pm')); await x.e.say(typed); assert.deepEqual(x.at(), [`${day}T17:00`], typed); }
  const c = await life(), w = await c.e.say(ask('next week at 5 pm')); await c.pick(w.id, 'Mon 28'); assert.deepEqual([c.at(), c.names()], [['2026-12-28T17:00'], ['Call Asha']], 'the week is no part of the name');
});
test('"on 5 and 6 January" can be both, with one tap', async () => {
  const a = await life(), t = await a.e.say(ask('on 5 and 6 January at 10 am')); await a.pick(t.id, 'Tue 5 Jan, Wed 6 Jan'); assert.deepEqual(a.at(), ['2027-01-05T10:00', '2027-01-06T10:00']);
  const b = await life(), u = await b.e.say(ask('on 5 or 6 January at 10 am')); assert.ok(!u.question!.options.some((o) => o.label.includes(','))); await b.pick(u.id, 'Wed 6 Jan'); assert.deepEqual(b.at(), ['2027-01-06T10:00']);
});
test('"on Fridays" is every Friday, and "this weekend" is no rule for every week unless they say so', async () => {
  const a = await life(); await a.e.say(ask('on Fridays at 5 pm')); assert.deepEqual(a.e.store.things('rhythm').map((x) => [x.name, x.rule?.freq, x.rule?.at]).map((x) => [x[0], x[2]]), [['Call Asha', '17:00']]);
  const b = await life(), t = await b.e.say(ask('this weekend at 5 pm')); assert.equal(b.e.store.things('rhythm').length, 0); await b.pick(t.id, 'Sat 26, Sun 27'); assert.deepEqual(b.at(), ['2026-12-26T17:00', '2026-12-27T17:00']);
});
test('a word of time that says what and not when changes nothing: it is today', async () => {
  for (const what of ['buy the Christmas tree', 'buy cake for her birthday', 'wish Kiran a happy birthday', 'call Asha about the Sunday lunch', 'call Asha about Christmas', 'send the May bill', 'pack for the weekend', 'plan next week', 'shop for next week', 'turn on the geyser', 'switch on Alexa', 'check on Amma', 'get on the bus', 'call Asha on WhatsApp', 'buy bread and milk', 'water the plants in the evening', 'wish Asha a merry Christmas', 'watch the match on Hotstar', 'book a cab on Uber', 'meet Asha on Church Street', 'sit in the first row', 'meet Asha at the end of the road', 'keep food for later', "check next week's schedule", 'send the invoice at the end of the day']) {
    const l = await life(), t = await l.e.say(`Remind me to ${what} at 6 pm`); assert.equal(t.state, 'done', `${what}: ${t.question?.text}`); assert.deepEqual(l.at(), ['2026-12-23T18:00'], what);
  }
  const l = await life(), t = await l.e.say('Remind me to call Asha at 5 pm today'); assert.deepEqual([t.state, l.at(), l.names()], ['done', ['2026-12-23T17:00'], ['Call Asha']]);
});
test('a day that was read holds, whatever other word of time is in the name', async () => {
  const at = async (said: string) => { const l = await life(), t = await l.e.say(said); return [t.state, l.at(), l.names()]; };
  for (const [said, when, name] of [['Remind me on Friday to pack for the weekend at 5 pm', '2026-12-25T17:00', 'Pack for the weekend'], ['Remind me on Friday at 5 pm to pack for the weekend', '2026-12-25T17:00', 'Pack for the weekend'], ['Remind me to pack for the weekend on January 5 at 5 pm', '2027-01-05T17:00', 'Pack for the weekend'], ['Remind me tomorrow at 5 pm to send the March 5 report', '2026-12-24T17:00', 'Send the March 5 report'], ["Remind me to pay this month's rent on Friday at 5 pm", '2026-12-25T17:00', "Pay this month's rent"], ['Remind me to buy gifts before Christmas tomorrow at 9 am', '2026-12-24T09:00', 'Buy gifts before Christmas'],
    ['Remind me to finish the plan for next week on Friday at 5 pm', '2026-12-25T17:00', 'Finish the plan for next week'], ['Remind me to plan next week on Friday at 5 pm', '2026-12-25T17:00', 'Plan next week'], ['Remind me to pay the rent for next month on the 28th at 5 pm', '2026-12-28T17:00', 'Pay the rent for next month'], ['Remind me to review the budget for next month on Friday at 5 pm', '2026-12-25T17:00', 'Review the budget for next month'],
    [ask('on the 5th of next month at 5 pm'), '2027-01-05T17:00', 'Call Asha'], [ask('next month on the 5th at 5 pm'), '2027-01-05T17:00', 'Call Asha'], [ask('next week on Friday at 5 pm'), '2027-01-01T17:00', 'Call Asha'], [ask('on Friday next week at 5 pm'), '2027-01-01T17:00', 'Call Asha']] as const) assert.deepEqual(await at(said), ['done', [when], [name]], said);
  const l = await life(); await l.e.say(ask('every day until January 5 at 5 pm')); assert.deepEqual(l.e.store.things('rhythm').map((x) => [x.name, x.rule?.at, x.rule?.until]), [['Call Asha', '17:00', '2027-01-05']]);
});
test('on the day itself, and at the end of a week or a month, there is always a day to tap, and none that is over', async () => {
  for (const [now, said] of [['2026-12-25T18:00', 'on Christmas at 5 pm'], ['2026-12-27T10:00', 'this week at 5 pm'], ['2026-12-31T10:00', 'this month at 5 pm'], ['2027-01-29T10:00', 'in January at 5 pm'], ['2026-12-27T18:00', 'this weekend at 5 pm'], ['2026-12-28T00:30', 'this weekend at 9 am']] as const) {
    const l = await life('IN', now), t = await l.e.say(ask(said)); assert.deepEqual([t.state, l.at()], ['asking', []], `${now} ${said}: ${t.line}`); assert.ok(t.question!.options.length > 1, said); const first = t.question!.options[0]; await l.e.run({ do: 'choose', turn: t.id, key: first.key }); assert.ok(l.at().length === 1 && l.at().every((x) => x > now), `${now} ${said}: ${l.at()}`);
  }
  const l = await life('IN', '2026-12-27T10:00'), t = await l.e.say(ask('this weekend at 5 pm')); await l.pick(t.id, 'Today'); assert.deepEqual(l.at(), ['2026-12-27T17:00']);
});

/** The same net under a model that wrote an hour and no day (#104). `m`: what it made of the sentence. */
async function read(said: string, m: { what: string; time: string; day?: string }): Promise<{ state: string; at: string[]; line: string }> {
  let first = true; const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: [first ? act({ do: 'note', what: 'a first line' }) : act(m)], unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Note: a first line'); first = false; const t = await e.say(said), end = await e.once('turn', { id: t.id });
  return { state: end.state, line: end.line ?? end.question?.text ?? '', at: [...e.store.recs.values()].flatMap((x) => ('when' in x && 'thing' in x && x.thing && x.state === 'planned' ? [x.when.start ?? x.when.day ?? ''] : [])) };
}
test('a day that a model left out is asked, and never becomes today', async () => {
  for (const said of [...['on Diwali', 'on her birthday', 'after the exam', 'next month', 'on Republic Day', 'on our anniversary', 'in January'].flatMap((x) => [ask(`${x} at 5 pm`), ask(`at 5 pm ${x}`)]), 'Remind me at 5 pm on her birthday to call Asha', 'Recuérdame llamar a Asha el día de su cumpleaños a las 17:00', 'Erinnere mich an ihrem Geburtstag um 17 Uhr Asha anzurufen']) {
    const t = await read(said, { what: 'Call Asha', time: '17:00' }); assert.deepEqual([t.state, t.at], ['asking', []], `${said}: ${t.line}`);
  }
});
test('a day that a model left out and the phone can read is that day', async () => {
  for (const [when, day] of [['the day after tomorrow', '2026-12-25'], ['tomorrow', '2026-12-24'], ['on Friday', '2026-12-25'], ['in ten weeks', '2027-03-03'], ['two weeks from now', '2027-01-06'], ['on the 5th', '2027-01-05'], ['on March 14', '2027-03-14']] as const) for (const said of [ask(`${when} at 5 pm`), ask(`at 5 pm ${when}`)]) {
    const t = await read(said, { what: 'Call Asha', time: '17:00' }); assert.deepEqual([t.state, t.at], ['done', [`${day}T17:00`]], `${said}: ${t.line}`);
  }
});
test('where no day was said, a model that writes none means today, and nobody is asked', async () => {
  for (const [said, what, hour] of [['Remind me to call Asha at 5 pm', 'Call Asha', 17], ['Call Asha at 5 pm today', 'Call Asha', 17], ['Call Asha at 5 pm, it is urgent', 'Call Asha', 17], ['At 5 pm I have to call Asha because she is ill', 'Call Asha', 17], ['Dinner with Kiran at 8 pm at the Leela', 'Dinner with Kiran', 20], ['Gym at 6 pm after work', 'Gym', 18], ['Remind me to call the bank at 5 pm about my card', 'Call the bank', 17], ['Call Asha at 5 pm before I forget', 'Call Asha', 17], ['Remind me to buy cake for her birthday at 6 pm', 'Buy cake for her birthday', 18], ['Call Asha at 5 pm this evening', 'Call Asha', 17], ['Call Asha at 5 pm when I get home', 'Call Asha', 17], ['Remind me to call the shop at 5 pm before it closes', 'Call the shop', 17], ['Remind me at 6 pm to buy a birthday present', 'Buy a present', 18], ['Um 18 Uhr nach Berlin fahren', 'Nach Berlin fahren', 18], ['Llamar a Asha a las 17:00 antes de dormir', 'Llamar a Asha', 17], ['Remind me at 5 pm to call Asha about the birthday party', 'Call Asha', 17], ["appeler Asha aujourd'hui à 17h", 'appeler Asha', 17], ['Asha heute um 17 Uhr anrufen', 'Asha anrufen', 17], ['aaj 5 baje shaam Asha ko call karna', 'Asha ko call karna', 17]] as const) {
    const t = await read(said, { what, time: `${hour}:00` }); assert.deepEqual([t.state, t.at], ['done', [`2026-12-23T${hour}:00`]], `${said}: ${t.line}`);
  }
  // A week that was said stays that week, in every language, and is never today.
  for (const said of ['Remind me to call Asha next week at 5 pm', 'Asha nächste Woche um 17 Uhr anrufen', 'Llamar a Asha la semana que viene a las 17:00']) assert.deepEqual((await read(said, { what: 'Call Asha', time: '17:00' })).at.filter((x) => x.startsWith('2026-12-2')), [], said);
  // A day that only the model wrote was said by nobody: it is offered first, and nothing is filed (#130).
  const exam = await read(ask('after the exam at 5 pm'), { what: 'Call Asha', time: '17:00', day: 'fri' }); assert.deepEqual([exam.state, exam.at], ['asking', []]);
});
