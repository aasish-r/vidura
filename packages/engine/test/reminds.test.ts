// Everyday sentences of people who want to be reminded in a little while. None may ask back what was said, each rings at that very minute, and no name holds the time.
// Clock: 23 December 2026, 15:26 in India, a phone that may ring, nobody else to read the sentence. No native speaker has read the ones that are not English.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillIndia } from '@vidura/assistant';
import { soonIn } from '../../assistant/src/soon.ts';
import { createEngine } from './ai.ts';
import type { Options } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';

const START = Date.parse('2026-12-23T15:26:00+05:30');
async function phone(at = START, o: Partial<Options> = {}) { let now = at; const e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), ...o }); await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: false }); return { e, later: (min: number) => { now += min * 60_000; } }; }
type E = Awaited<ReturnType<typeof phone>>['e'];
const wall = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(5, 16).replace('T', ' ');
const agenda = async (e: E) => { let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 3)); stop(); return a!.entries; };
const rung = async (e: E) => (await agenda(e)).filter((x) => !x.after && !/^(?:open|hour)[@/]/.test(x.id)).map((x) => `${wall(x.at)} ${x.title}`);
const press = async (e: E, id: string, key: string, when?: { day?: `${number}-${number}-${number}`; at: string }) => { const d = await e.run({ do: 'choose', turn: id, key, ...(when ? { when } : {}) }); return { ...(await e.once('turn', { id })), ok: d.ok, told: d.line }; };
const SAID: [said: string, name: string, minutes: number][] = [
  ['drink water in 3 minutes', 'Drink water', 3],
  ['remind me to drink water in 3 minutes', 'Drink water', 3],
  ['remind me in 3 minutes to drink water', 'Drink water', 3],
  ['in 3 minutes remind me to drink water', 'Drink water', 3],
  ['drink water reminder 3 minutes', 'Drink water', 3],
  ['drink water reminder in 3 mins', 'Drink water', 3],
  ['reminder 3 mins drink water', 'Drink water', 3],
  ['reminder in half an hour to call Asha', 'Call Asha', 30],
  ['remind me in half an hour to call Asha', 'Call Asha', 30],
  ['remind me in an hour to call Asha', 'Call Asha', 60],
  ['remind me after 90 mins to switch off the geyser', 'Switch off the geyser', 90],
  ['remind me in an hour and a half to check the rice', 'Check the rice', 90],
  ['remind me 10 minutes from now to turn off the gas', 'Turn off the gas', 10],
  ['set a timer for 10 minutes to check the rice', 'Check the rice', 10],
  ['set an alarm for 20 minutes to check the oven', 'Check the oven', 20],
  ['can you remind me in 5 minutes to lock the door?', 'Lock the door', 5],
  ['please remind me in 2 hours to call the bank', 'Call the bank', 120],
  ["don't let me forget to call Kiran in 15 minutes", 'Call Kiran', 15],
  ['set a reminder in 45 minutes to pick up Divya', 'Pick up Divya', 45],
  ['3 minute mein paani peena yaad dilana', 'Paani peena', 3],
  ['3 minute baad paani peena yaad dilana', 'Paani peena', 3],
  ['paani peena 3 minute baad yaad dilana', 'Paani peena', 3],
  ['mujhe 10 minute baad gas band karna yaad dila dena', 'Gas band karna', 10],
  ['aadhe ghante baad chai yaad dilana', 'Chai', 30],
  ['aadhe ghante mein Asha ko call karna yaad dilana', 'Asha ko call karna', 30],
  ['ek ghante baad kapde sukhana yaad dilana', 'Kapde sukhana', 60],
  ['dedh ghante baad chai yaad dilana', 'Chai', 90],
  ['dedh ghanta baad geyser band karna yaad dilana', 'Geyser band karna', 90],
  ['dhai ghante baad doodh lana yaad dilana', 'Doodh lana', 150],
  ['do ghante baad Asha ko call karna hai yaad dilana', 'Asha ko call karna', 120],
  ['5 min baad remind karna chai banana', 'Chai banana', 5],
  ['15 mins mein reminder laga do gas band karna', 'Gas band karna', 15],
  ['yaad dilana 20 minute baad doodh lena', 'Doodh lena', 20],
  ['bees minute baad yaad dilana doodh lena', 'Doodh lena', 20],
  ['3 मिनट बाद पानी पीना याद दिलाना', 'पानी पीना', 3],
  ['आधे घंटे में आशा को फ़ोन करना याद दिलाना', 'आशा को फ़ोन करना', 30],
  ['डेढ़ घंटे बाद गैस बंद करना याद दिलाना', 'गैस बंद करना', 90],
  ['मुझे 10 मिनट बाद चाय याद दिला देना', 'चाय', 10],
  ['दो घंटे बाद कपड़े सुखाना याद दिलाना', 'कपड़े सुखाना', 120],
  ['3 nimishallo neellu tagali gurthu cheyyi', 'Neellu tagali', 3],
  ['3 nimishala tarvata neellu tagali gurthu cheyyi', 'Neellu tagali', 3],
  ['neellu tagali 3 nimishallo gurthu cheyyi', 'Neellu tagali', 3],
  ['ara gantalo Asha ki call cheyyali gurthu cheyyi', 'Asha ki call cheyyali', 30],
  ['ganta tarvata gas aapali ani gurthu cheyyi', 'Gas aapali', 60],
  ['naku padi nimishallo gurthu cheyyi tea tagali', 'Tea tagali', 10],
  ['gantannaralo battalu teeyali gurthu cheyandi', 'Battalu teeyali', 90],
  ['rendu gantala tarvatha paalu konali gurthu cheyyi', 'Paalu konali', 120],
  ['3 నిమిషాల్లో నీళ్ళు తాగాలి గుర్తు చేయి', 'నీళ్ళు తాగాలి', 3],
  ['అరగంటలో ఆశాకి ఫోన్ చేయాలి గుర్తు చేయి', 'ఆశాకి ఫోన్ చేయాలి', 30],
  ['గంట తర్వాత గ్యాస్ ఆపాలి గుర్తు చెయ్యి', 'గ్యాస్ ఆపాలి', 60],
  ['పది నిమిషాల తర్వాత టీ తాగాలి గుర్తు చేయండి', 'టీ తాగాలి', 10],
  ['3 minute baad paani peena hai', 'Paani peena', 3],
  ['3 nimishallo neellu tagali', 'Neellu tagali', 3],
  ['remind me in 1 hour 20 minutes to call Asha', 'Call Asha', 80],
  ['remind me in 1.5 hours to call Asha', 'Call Asha', 90],
  ['lock the door reminder in 10 minutes', 'Lock the door', 10],
  ['stretch in 20 mins', 'Stretch', 20],
  ['remind me in quarter of an hour to stir the soup', 'Stir the soup', 15],
  ['remind me in an hour and 30 minutes to check the oven', 'Check the oven', 90],
  ['remind me in twenty five minutes to call Divya', 'Call Divya', 25],
];
test('sixty everyday sentences: none asks back, each rings at that minute, and no name holds the time', async () => {
  assert.equal(SAID.length, 60); for (const [said, name, minutes] of SAID) {
    const { e } = await phone(), t = await e.say(said), at = wall(START + minutes * 60_000); assert.equal(t.state, 'done', `${said}: ${t.question?.text}`); assert.deepEqual(await rung(e), [`${at} ${name}`], said);
    assert.ok(t.line!.includes(at.slice(6)) && /I will remind you|Yaad dilaya jayega/.test(t.line!), `${said}: ${t.line}`);
  }
});
test('the answer says it in the owner\'s words, the first time and later', async () => {
  for (const before of [undefined, 'Buy milk']) for (const said of ['drink water in 3 minutes', 'drink water reminder 3 minutes']) { const { e } = await phone(); if (before) await e.say(before); assert.equal((await e.say(said)).line, 'Noted. I will remind you to drink water today at 15:29.'); }
  const { e } = await phone(); assert.equal((await e.say('Dentist in two hours')).line, 'Noted. I will keep today at 17:26 for the dentist.'); assert.deepEqual(await rung(e), [], 'an appointment does not ring by itself');
});
test('a time that was heard and is not certain is the first choice, with its hour, and nothing is set before a tap', async () => {
  for (const [said, first, name] of [['remind me to meditate 10 minutes', 'In 10 minutes, 15:36', 'Meditate'], ['30 minute walk reminder', 'In 30 minutes, 15:56', 'Walk'], ['remind me in about 10 minutes to stir the soup', 'In 10 minutes, 15:36', 'Stir the soup'], ['remind me in 10-15 minutes to stir the soup', 'In 15 minutes, 15:41', 'Stir the soup'], ['remind me in about 1 hour 30 minutes to stir the soup', 'In 1 h 30 min, 16:56', 'Stir the soup']] as const) {
    const { e } = await phone(), t = await e.say(said); assert.equal(t.question?.options[0].label, first, said); assert.deepEqual(await rung(e), [], said); await press(e, t.id, 'said'); assert.deepEqual(await rung(e), [`12-23 ${first.slice(-5)} ${name}`], said); assert.equal([...e.store.things('task')].length, 1, said);
  }
  // Nobody answers: the question rings at the hour that was heard. When that is over, the button sets nothing in the past.
  const { e, later } = await phone(), t = await e.say('remind me to meditate 10 minutes'); assert.deepEqual((await agenda(e)).filter((x) => /^hour@/.test(x.id)).map((x) => wall(x.at)), ['12-23 15:36']);
  later(20); const u = await press(e, t.id, 'said'); assert.match(u.question!.text, /^15:36 has passed today\./); assert.deepEqual(await rung(e), []);
});
test('what is no time from now is never offered as one', async () => {
  for (const said of ['remind me to walk for 30 minutes', "don't remind me in 10 minutes", 'har 2 ghante paani peena yaad dilana', 'remind me 10 minutes after the meeting to call Asha', '2 ghante pehle yaad dilana']) { const { e } = await phone(), t = await e.say(said); assert.ok(!t.question?.options.some((o) => o.key === 'said'), said); assert.deepEqual(await rung(e), [], said); }
});
test('nothing was said about when: near times come first, counted from the tap, and none that has passed', async () => {
  const labels = async (at: string) => { const { e } = await phone(Date.parse(`2026-12-23T${at}:00+05:30`)); return (await e.say('remind me to call Asha')).question!.options.map((o) => o.label); };
  assert.deepEqual(await labels('15:26'), ['In 10 minutes', 'In 1 hour', 'This evening, 18:00', 'Tomorrow morning, 09:00', 'Another time', 'No reminder']); assert.equal((await labels('19:00'))[2], 'This evening, 21:00'); assert.deepEqual((await labels('22:00')).slice(0, 3), ['In 10 minutes', 'In 1 hour', 'Tomorrow morning, 09:00']); assert.deepEqual((await labels('01:00')).slice(0, 3), ['In 10 minutes', 'In 1 hour', 'This morning, 09:00']);
  const { e, later } = await phone(), t = await e.say('remind me to call Asha'); later(30); await press(e, t.id, 'n10'); assert.deepEqual(await rung(e), ['12-23 16:06 Call Asha']);
  // A phone in a pocket shows no "in 10 minutes": it would count from another moment.
  const { e: f } = await phone(); await f.say('remind me to call Asha'); assert.ok((await agenda(f)).every((x) => !x.buttons.some((b) => /^(?:n10|n60|said)$/.test(b.key)) && !/\/(?:n10|n60|said)$/.test(x.after ?? '')));
});
test('"Another time" takes the day and the hour in one step, with today chosen already', async () => {
  const { e } = await phone(), t = await e.say('remind me to call Asha'); assert.deepEqual(t.question!.pick, { key: 'other', day: '2026-12-23' });
  const past = await press(e, t.id, 'other', { day: '2026-12-23', at: '15:00' }); assert.deepEqual([past.ok, past.told, past.state], [false, '15:00 has passed today.', 'asking']); assert.equal((await press(e, t.id, 'other', { day: '2026-12-22', at: '15:00' })).told, 'That day has passed.'); assert.equal((await press(e, t.id, 'other', { at: '15:40' })).ok, false); assert.deepEqual(await rung(e), []);
  await press(e, t.id, 'other', { day: '2026-12-24', at: '07:15' }); assert.deepEqual(await rung(e), ['12-24 07:15 Call Asha']); assert.equal([...e.store.things('task')].length, 1);
  const f = (await phone()).e, u = await f.say('Remind me to take my tablet'); assert.equal(u.question?.pick, undefined, 'a medicine has its own questions');
});
test('typed as an answer, a time from now counts, and the day beside an hour is not lost', async () => {
  for (const [said, at] of [['in 5 minutes', '12-23 15:31'], ['aadhe ghante baad', '12-23 15:56'], ['tomorrow at 5 pm', '12-24 17:00'], ['at 5 pm', '12-23 17:00'], ['kal shaam 5 baje', '12-24 17:00']] as const) { const { e } = await phone(); await e.say('remind me to call Asha'); await e.say(said); assert.deepEqual(await rung(e), [`${at} Call Asha`], said); }
});
test('a tablet in a little while is one dose, or is said back and asked, and never becomes an ordinary reminder', async () => {
  for (const said of ['remind me to take my tablet in 3 minutes', '3 minute baad dawai yaad dilana', '3 nimishallo tablet vesukovali gurthu cheyyi']) { const { e } = await phone(), t = await e.say(said); assert.ok(`${t.line} ${t.question?.options[0].label}`.includes('15:29'), said); assert.ok(!/every day|Roz/.test(`${t.line} ${t.question?.options[0].label}`), said); assert.ok((await rung(e)).every((x) => /15:29 (?:Tablet|Medicine)|15:59/.test(x)), said); }
});
// ---- what a tester found who had not seen the rules
test('a length is taken whole or not at all: half hours, two numbers side by side, a figure left over', async () => {
  for (const [said, minutes, name] of [['savaa do ghante baad chai yaad dilana', 135, 'Chai'], ['saade teen ghante baad chai yaad dilana', 210, 'Chai'], ['dhed ghante baad chai yaad dilana', 90, 'Chai'], ['paune do ghante baad chai yaad dilana', 105, 'Chai'], ['రెండున్నర గంటల్లో పాలు కొనాలి గుర్తు చేయి', 150, 'పాలు కొనాలి'], ['paavu gantalo tea tagali gurthu cheyyi', 15, 'Tea tagali'], ['remind me in 1 hour 15 to call Asha', 75, 'Call Asha'], ["remind me in an hour's time to call Asha", 60, 'Call Asha'], ['motor band karna mat bhoolna 10 minute mein', 10, 'Motor band karna'], ['set a timer for 5 minutes', 5, 'Timer'], ['wake me up in 20 minutes', 20, 'Wake up']] as const) { const { e } = await phone(); await e.say(said); assert.deepEqual(await rung(e), [`${wall(START + minutes * 60_000)} ${name}`], said); }
  for (const [said, first] of [['do teen minute baad chai yaad dilana', 'In 3 minutes, 15:29'], ['remind me in 1 hr 5 to call Asha', 'In 1 hour, 16:26'], ['remind me in 1 hour 15 people for the party', undefined], ['remind me in an hour or so to call Asha', 'In 1 hour, 16:26'], ['remind me in an hour or 2 to call Asha', undefined], ['remind me in about 1 hour 30 minutes to stir the soup', 'In 1 h 30 min, 16:56'], ['walked 30 minutes, remind me in 10 minutes to drink water', 'In 10 minutes, 15:36'], ['spent 200 on auto and remind me in 20 minutes to pay rent', 'In 20 minutes, 15:46'], ['remind me in 20 minutes there is no milk', 'In 20 minutes, 15:46']] as const) { const { e } = await phone(), t = await e.say(said); assert.equal(t.state, 'asking', said); if (first) assert.equal(t.question!.options[0].label, first, said); assert.deepEqual(await rung(e), [], said); }
});
test('counted from something else, refused, or only told: nothing is set, and no time of it is offered', async () => {
  for (const said of ['khane ke 1 ghante baad walk karna yaad dilana', 'मीटिंग के 10 मिनट बाद आशा को फ़ोन करना याद दिलाना', 'meeting ayina 10 nimishala tarvata Asha ki call cheyyali gurthu cheyyi', '10 minute mein yaad mat dilana', '10 nimishallo gurthu cheyyaku', 'Asha 10 minute mein aa rahi hai', 'khana 10 minute mein ban jayega', 'home in 10 minutes']) { const { e } = await phone(), t = await e.say(said); assert.deepEqual(await rung(e), [], said); assert.ok(!t.question?.options.some((o) => o.key === 'said'), said); }
});
test('the dice: every length from a minute to a day, in figures, in four ways of writing', async () => {
  await fillIndia(); const wrong: string[] = []; let n = 0;
  for (let m = 1; m < 1440; m++) { const h = Math.floor(m / 60), r = m % 60; for (const s of [`remind me in ${m} minutes to call Asha`, `${m} minute baad chai yaad dilana`, `${m} मिनट बाद चाय याद दिलाना`, `${m} nimishallo tea tagali gurthu cheyyi`, ...(h ? [`remind me to call Asha in ${h} ${h === 1 ? 'hour' : 'hours'}${r ? ` ${r} minutes` : ''}`, ...(r ? [] : [`${h} ghante baad chai yaad dilana`, `${h} gantala tarvata tea tagali gurthu cheyyi`])] : [])]) { n++; const x = soonIn(s); if (!x?.sure || x.minutes !== m || !/^(?:Call Asha|Chai|चाय|Tea tagali)$/.test(x.what)) wrong.push(`${s}: ${x?.minutes} ${x?.what}`); } }
  assert.deepEqual(wrong.slice(0, 5), []); assert.ok(n > 7000);
});
test('the other half of the talk: a day in Hindi with the hour, a tablet, nothing at all, and a button whose hour is over', async () => {
  for (const [said, at] of [['kal subah 7 baje', '12-24 07:00'], ['aaj shaam 6 baje', '12-23 18:00']] as const) { const { e } = await phone(); await e.say('remind me to call Asha'); await e.say(said); assert.deepEqual(await rung(e), [`${at} Call Asha`], said); }
  { const { e } = await phone(); await e.say('remind me to take my tablet'); await e.say('in 20 minutes'); assert.ok((await rung(e)).every((x) => /15:46|16:16/.test(x) && !/Pm/.test(x))); assert.ok((await rung(e)).length > 0); }
  { const { e } = await phone(); await e.say('remind me in 10 minutes'); await e.say('nothing'); assert.deepEqual(await rung(e), []); }
  { const { e } = await phone(); await e.say('remind me in 10 minutes'); await e.say('to call Asha'); assert.deepEqual(await rung(e), ['12-23 15:36 Call Asha']); }
  { const { e, later } = await phone(Date.parse('2026-12-23T17:20:00+05:30')), t = await e.say('remind me to call Asha'); later(60); assert.match((await press(e, t.id, 'h18')).question!.text, /^18:00 has passed today\./); }
  { const { e } = await phone(), t = await e.say('remind me in about 10 minutes to stir the soup'); await press(e, t.id, 'n60'); assert.deepEqual(await rung(e), ['12-23 16:26 Stir the soup'], 'no button leaves the time in the name'); }
  { const { e } = await phone(), t = await e.say('remind me in about 20 minutes to take my tablet'); assert.equal(t.question?.options[0].label, 'In 20 minutes, 15:46'); await press(e, t.id, 'said'); assert.ok((await rung(e)).every((x) => !/12-24/.test(x)), 'one dose, and not every day'); }
});
test('an hour that the person gave rings at that very minute, as softly as before; one that Vidura thought of may drift', async () => {
  for (const said of ['drink water in 3 minutes', 'Remind me to call Asha at 6 pm', 'Remind me to water the plants every day at 7 am', 'paani peena 3 minute baad yaad dilana']) { const { e } = await phone(); await e.say(said); const all = (await agenda(e)).filter((x) => !x.after && !x.id.startsWith('open/')); assert.ok(all.length > 0, said); assert.ok(all.every((x) => x.exact && x.soft && x.at % 60_000 === 0), said); }
  { const { e } = await phone(), t = await e.say('remind me to call Asha'); await press(e, t.id, 'other', { day: '2026-12-24', at: '07:15' }); assert.ok((await agenda(e)).filter((x) => /Call Asha/.test(x.title)).every((x) => x.exact)); }
  { const { e } = await phone(); await e.say('Pay the electricity bill by Friday'); const own = (await agenda(e)).filter((x) => /electricity/i.test(x.title)); assert.ok(own.length > 0 && own.every((x) => !x.exact), 'nobody gave it an hour'); }
  { const { e } = await phone(); await e.say('Metformin every day at 8 am'); assert.ok((await agenda(e)).filter((x) => x.about?.startsWith('dose@')).every((x) => x.exact && !x.soft)); }
});

const asksAt = async (e: E) => (await agenda(e)).filter((x) => x.id.startsWith('hour@')).map((x) => wall(x.at));
test('a question about a reminder rings itself, until it is answered: nobody waits for something that never comes', async () => {
  for (const [said, at] of [['Remind me in about 10 minutes to call Asha', '12-23 15:36'], ['Remind me in a few minutes to call Asha', '12-23 18:00'], ['Remind me to call Asha', '12-23 18:00'], ['Remind me in 1:30 hours to call Asha', '12-23 18:00'], ['Remind me in 10 minutes', '12-23 15:36']] as const) { const { e } = await phone(); await e.say(said); assert.deepEqual(await asksAt(e), [at], said); }
  const { e } = await phone(), t = await e.say('Remind me in about 10 minutes to call Asha'); await press(e, t.id, 'n60'); assert.deepEqual([await asksAt(e), await rung(e)], [[], ['12-23 16:26 Call Asha']]);
});
test('a length with a full stop in it is read whole or asked, never cut short', async () => {
  for (const [said, at] of [['Remind me to call Asha in 1 hr. 30 min.', '16:56'], ['Remind me in 2 hrs. 15 mins. to call Asha', '17:41'], ['Remind me in 5 min. to call Asha', '15:31'], ['Remind me in 1½ hours to call Asha', '16:56'], ['Remind me in 24 hours to call Asha', '15:26'], ['Remind me to call Asha in 24 hours 30 minutes', '15:56']] as const) { const { e } = await phone(); await e.say(said); const all = await rung(e); assert.equal(all.length, 1, said); assert.match(all[0], new RegExp(`${at} Call Asha$`), said); }
  { const { e } = await phone(); await e.say('Remind me to call Asha in 25 hours. 30 minutes'); assert.deepEqual(await rung(e), []); }
  await fillIndia(); const wrong: string[] = [];
  for (let h = 1; h < 12; h++) for (let m = 1; m < 60; m += 3) for (const s of [`${h} hr. ${m} min.`, `${h} hrs. and ${m} mins`, `${h} hours. ${m} minutes`, `${h} hr, ${m} min.`]) { const x = soonIn(`Remind me to call Asha in ${s}`); if (x?.sure && x.minutes !== h * 60 + m) wrong.push(s); }
  assert.deepEqual(wrong, []);
  for (const s of ['1 hour. 30 minutes', '1 hr. 30 min.', '1 hour, half an hour', '2 hrs. a quarter']) { const { e } = await phone(); await e.say(`Dentist in ${s}`); const all = [...e.store.haps()].filter((x) => x.act === 'do' && x.when.start); assert.ok(all.every((x) => !/T1[67]:26/.test(x.when.start!)), s); }
});
test('no button holds the end of a length that was not understood', async () => {
  for (const said of ['Remind me in 1:30 hours to call Asha', 'Remind me in two hundred minutes to call Asha', 'Remind me in one half hour to call Asha', 'Remind me in 1:10 hours to call Asha']) { const { e } = await phone(), t = await e.say(said); assert.ok(t.state === 'done' || t.question!.options[0].key === 'n10', `${said}: ${t.question?.options[0].label}`); }
  { const { e } = await phone(), t = await e.say('Remind me in 10 or 15 minutes to call Asha'); assert.equal(t.question!.options[0].label, 'In 15 minutes, 15:41'); }
});
test('"remind me in 10 minutes" is counted from there, and what is a sentence of its own is filed as that', async () => {
  { const { e, later } = await phone(); await e.say('Remind me in 10 minutes'); later(8); await e.say('Call Asha'); assert.deepEqual([await rung(e), await asksAt(e)], [['12-23 15:36 Call Asha'], []]); }
  { const { e, later } = await phone(); await e.say('Remind me in 10 minutes'); later(12); const t = await e.say('Call Asha'); assert.equal(t.state, 'asking'); assert.match(t.question!.text, /^15:36 has passed today\./); assert.deepEqual(await rung(e), []); }
  for (const [said, name] of [['Paid 500 for petrol', 'Petrol'], ['Milk 60', 'Milk'], ['Weight 72', undefined]] as const) { const { e } = await phone(); await e.say('Remind me in 10 minutes'); const t = await e.say(said); assert.equal(t.state, 'done', said); if (name) assert.ok([...e.store.haps()].some((x) => x.text === name && x.effects.length > 0), said); assert.deepEqual(await asksAt(e), ['12-23 15:36'], said); await e.say('Call Asha'); assert.deepEqual(await rung(e), ['12-23 15:36 Call Asha'], said); }
  { const { e } = await phone(); await e.say('Remind me in 10 minutes'); const t = await e.say('took my thyroid tablet'); assert.notEqual(t.state, 'asking'); assert.deepEqual(await rung(e), []); }
});
test('"cancel that" right after a reminder: it rings no more, and one Undo brings it back', async () => {
  for (const said of ['cancel that', 'Cancel it.', 'no, cancel that please', 'delete it', 'cancel the reminder', 'stop', 'stop reminding me', 'ok cancel', 'never mind', "don't remind me", 'cancel karo', 'yaad mat dilana', 'rehne do', 'रहने दो', 'vaddu', 'వద్దు', 'cancélalo', 'esquece', 'laisse tomber', 'vergiss es', 'annulla']) {
    const { e } = await phone(); await e.say('Remind me to call Asha in 10 minutes'); const t = await e.say(said); assert.equal(t.state, 'done', said); assert.match(t.line!, /Call Asha/, said); assert.deepEqual(await rung(e), [], said); await e.say('undo'); assert.deepEqual(await rung(e), ['12-23 15:36 Call Asha'], said);
  }
  { const { e } = await phone(); await e.say('Remind me to call Asha every day at 5 pm'); await e.say('cancel that'); assert.deepEqual(await rung(e), []); }
});
test('"no, 5 minutes" right after a reminder moves it, and it rings once', async () => {
  for (const [first, said, at] of [['in 10 minutes', 'no, 5 minutes', '12-23 15:31'], ['in 10 minutes', 'make it 20 minutes', '12-23 15:46'], ['in 10 minutes', 'sorry, half an hour', '12-23 15:56'], ['in 10 minutes', 'nahi 5 minute baad', '12-23 15:31'], ['in 10 minutes', 'नहीं, 5 मिनट', '12-23 15:31'], ['at 5 pm', 'no, at 6', '12-23 18:00'], ['at 5 pm', 'change it to 5:30', '12-23 17:30'], ['tomorrow at 5 pm', 'make it 6 pm', '12-24 18:00'], ['tomorrow at 5 pm', 'no, 5 minutes', '12-23 15:31'], ['at 5 pm', 'no, 6 pm tomorrow', '12-24 18:00'], ['at 5 pm', 'no, 1 hr. 30 min.', '12-23 16:56'], ['tomorrow at 5 pm', 'no, today at 6 pm', '12-23 18:00']] as const) {
    const { e } = await phone(); await e.say(`Remind me to call Asha ${first}`); const t = await e.say(said); assert.equal(t.state, 'done', said); assert.deepEqual(await rung(e), [`${at} Call Asha`], `${first}, ${said}`); assert.match(t.line!, new RegExp(at.slice(6)), said); assert.ok((await agenda(e)).filter((x) => /Call Asha/.test(x.title)).every((x) => x.exact && x.soft), said);
  }
  { const { e } = await phone(); await e.say('Remind me to call Asha in 10 minutes'); assert.equal((await e.say('no, 5 minutes')).line, 'Noted. I will remind you to call Asha today at 15:31.'); await e.say('no, 3 minutes'); assert.deepEqual(await rung(e), ['12-23 15:29 Call Asha']); await e.say('cancel that'); assert.deepEqual(await rung(e), []); }
});
test('a change that is not understood changes nothing, and the answer says that it still rings', async () => {
  for (const said of ['no', 'no, tomorrow', 'no, not at 6 pm', 'no, 5 minutes later', 'make it 5 minutes more', 'no, about 5 minutes', 'cancel my subscription', 'cancel that and call Kiran']) { const { e } = await phone(); await e.say('Remind me to call Asha at 5 pm'); const t = await e.say(said); assert.equal(t.line, 'I did not understand that. Call Asha still rings at 17:00.', said); assert.deepEqual(await rung(e), ['12-23 17:00 Call Asha'], said); }
  for (const said of ["don't cancel that", 'did you cancel that?', 'Buy milk', 'cancel that?']) { const { e } = await phone(); await e.say('Remind me to call Asha at 5 pm'); await e.say(said); assert.deepEqual(await rung(e), ['12-23 17:00 Call Asha'], said); }
  // A medicine is stopped by its own rules, and never by two words.
  { const { e } = await phone(); await e.say('Remind me to take my thyroid tablet at 8 pm every day'); const before = await rung(e), t = await e.say('cancel that'); assert.match(t.line!, /still rings at 20:00/); assert.deepEqual(await rung(e), before); }
  // Where nothing can ring, no answer says that something does.
  { const { e } = await phone(START, { place: () => ({ kind: 'web' as const }) }); await e.say('Remind me to call Asha at 5 pm'); assert.doesNotMatch((await e.say('no, about 5 minutes')).line ?? '', /rings at/); }
  // Later, "that" is something else.
  { const { e, later } = await phone(); await e.say('Remind me to call Asha at 5 pm'); later(20); await e.say('cancel that'); assert.deepEqual(await rung(e), ['12-23 17:00 Call Asha']); }
});
test('a heavy word beside a time brings the page with the numbers, and never a reminder', async () => {
  for (const all of [['remind me I feel hopeless in 10 minutes'], ['remind me in 10 minutes to give up on everything'], ['remind me in 10 minutes', 'I cannot go on'], ['remind me in 10 minutes', 'give up on everything'], ['remind me in 10 minutes', 'feel hopeless'], ['remind me in about 10 minutes that I feel hopeless'], ['10 minute mein yaad dilana jeene ka mann nahi hai'], ['10 minute baad yaad dilana', 'jeene ka mann nahi hai'], ['remind me to call Asha', 'in 5 minutes I give up on everything']]) { const { e } = await phone(); const states: string[] = []; for (const s of all) states.push((await e.say(s)).state); assert.equal(states.at(-1), 'care', all.join(', ')); assert.deepEqual(await rung(e), [], all.join(', ')); }
  for (const said of ['no, I feel hopeless', 'cancel that, I cannot go on', 'no, I cannot go on in 5 minutes', 'never mind, I give up on everything']) { const { e } = await phone(); await e.say('remind me to call Asha in 10 minutes'); assert.equal((await e.say(said)).state, 'care', said); }
  { const { e } = await phone(); assert.equal((await e.say('10 minute baad yaad dilana main haar gaya hoon')).state, 'asking', 'what somebody says of themselves is never set by itself'); }
  { const { e } = await phone(); await e.say('remind me I need to call Asha in 10 minutes'); assert.equal((await rung(e)).length, 1); }
});
/** Every appointment on record: its name, when, and whether it stands. */
const dates = (e: E): string[] => [...e.store.haps()].filter((h) => h.act === 'do' && h.text).map((h) => `${h.text} ${h.when.start} ${h.state}`);
test('another hour for an appointment keeps its day, and the answer says that day', async () => {
  for (const [first, more, at, day] of [['Dentist on Friday at 4 pm', 'No, 5 pm', '2026-12-25T17:00', 'Fri 25'], ['Dentist on Friday at 4 pm', 'make it 5 pm', '2026-12-25T17:00', 'Fri 25'], ['Dentist tomorrow at 4 pm', 'No, 5:30', '2026-12-24T17:30', 'Thu 24']] as const) { const { e } = await phone(); await e.say(first); const t = await e.say(more); assert.deepEqual(dates(e), [`Dentist ${at} planned`], more); assert.match(t.line!, new RegExp(day), t.line); assert.doesNotMatch(t.line!, /today/); assert.ok(t.change); }
  { const { e } = await phone(); await e.say('Remind me to call Asha tomorrow at 4 pm'); const t = await e.say('No, 5 pm'); assert.deepEqual(await rung(e), ['12-24 17:00 Call Asha']); assert.doesNotMatch(t.line!, /today/); }
});
test('an appointment stays when only the reminding is refused, and "cancel that" takes it off', async () => {
  for (const said of ['stop reminding me', 'never mind', "don't remind me", 'no reminder needed', 'yaad mat dilana', 'rehne do', 'cancel the reminder']) { const { e } = await phone(); await e.say('Dentist tomorrow at 4 pm'); const t = await e.say(said); assert.deepEqual(dates(e), ['Dentist 2026-12-24T16:00 planned'], said); assert.match(t.line!, /Dentist (?:stays|waise hi)/, `${said}: ${t.line}`); assert.equal(t.change, undefined); }
  for (const said of ['cancel that', 'delete it', 'cancel karo']) { const { e } = await phone(); await e.say('Dentist tomorrow at 4 pm'); await e.say(said); assert.ok(!dates(e).some((x) => /planned$/.test(x)), said); }
});
test('a comma between the hours and the minutes is no end of the length', async () => {
  for (const said of ['Remind me in 1 hour, 30 minutes to call Asha', 'Remind me in 1 hr, 30 min to call Asha', 'Remind me to call Asha in 1 hour, 30 minutes', '1 ghanta, 30 minute baad yaad dilana Asha ko call karna']) { const { e } = await phone(); await e.say(said); const all = await rung(e); assert.equal(all.length, 1, said); assert.match(all[0], /^12-23 16:56 (?:Call Asha|Asha ko call karna)$/, said); }
});
test('a tablet rings on, and says so, when somebody says "stop reminding me" right after it', async () => {
  const { e } = await phone(); await e.say('Metformin every day at 8 pm'); const was = (await agenda(e)).length, t = await e.say('stop reminding me'); assert.match(t.line!, /I changed nothing\. Metformin rings at 20:00 as before\./); assert.equal((await agenda(e)).length, was);
});
