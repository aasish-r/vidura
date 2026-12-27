// What is told of a medicine that rings is answered with how it rings, and several things are said as they were done (proposals 067 and 068, docs/decisions/159).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
type Q = { text: string; options: { key: string; label: string }[] };
interface Life { e: Host; say(words: string, ...as: object[]): Promise<Turn>; tap(t: Turn, key: string): Promise<unknown>; rings(): string[]; q(t: Turn): Q | undefined }
/** `read`: is there a model? Its answer stands beside each sentence. */
async function life(read: boolean, ...set: string[]): Promise<Life> {
  const t = { now: at('2026-12-17T10:00') }; let acts: object[] = []; const e = createEngine({ rules: true, clock: () => t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (read && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const l: Life = { e, q: (x) => x.question as Q | undefined, async say(words, ...as) { acts = as; t.now += 60_000; const x = await e.say(words); await e.idle(); return x; }, async tap(x, key) { t.now += 1000; const r = await e.run({ do: 'choose', turn: x.id, key } as never); await e.idle(); return r; },
    rings: () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && x.rule?.at).map((x) => x.name).sort() };
  for (const s of set) { const [what, time] = s.split('|'); await l.say(`Take ${what} every day at ${time}`, { do: 'task', what, time, repeat: 'daily' }); } return l;
}
const MINE = ['Metformin|20:00', 'Telma|21:00'], AMMA = ["Amma's Telma|21:00", "Amma's Metformin|20:00"];
const TOLD = ['I am allergic to Metformin', 'The doctor says Metformin is bad for my kidneys', 'I now take Glycomet in place of Metformin', 'Metformin gives me a rash', 'My sister thinks Metformin is a bad idea'];
const ENDED = ['The doctor stopped my Metformin', 'I no longer take Metformin', 'Dr Rao discontinued Metformin'];

test('told of a medicine that rings: the answer says that it rings, with a model and without', async () => {
  for (const read of [true, false]) for (const as of read ? ['remember', 'note'] : ['']) for (const s of TOLD) { const l = await life(read, ...MINE), t = await l.say(s, { do: as, what: s }); assert.match(`${t.line} ${l.q(t)?.text ?? ''}`, /Metformin rings at 20:00 as before/, `${read} ${as} ${s}: ${t.line}`); assert.doesNotMatch(t.line!, /Telma/); assert.equal(l.rings().length, 2); }
});
test('told that it has ended: it is asked, nothing ends without a tap, and each button does what it says', async () => {
  for (const read of [true, false]) for (const s of ENDED) { const l = await life(read, ...MINE), t = await l.say(s, { do: 'remember', what: s }), q = l.q(t); assert.match(q?.text ?? '', /^Metformin still rings\. Only this once, or for good\?/, `${read} ${s}: ${t.line}`); assert.deepEqual(l.rings(), ['Metformin', 'Telma']); await l.tap(t, 'good'); assert.deepEqual(l.rings(), ['Telma'], s); }
  const l = await life(false, ...MINE), t = await l.say(ENDED[0]); await l.tap(t, 'leave'); assert.deepEqual(l.rings(), ['Metformin', 'Telma']);
});
test('"Don\'t stop Metformin" and a question about it are asked nothing', async () => {
  for (const s of ["Don't stop Metformin", 'Is Metformin over?', 'The doctor told me to never stop Metformin']) for (const read of [true, false]) { const l = await life(read, ...MINE), t = await l.say(s, { do: 'remember', what: s }); assert.doesNotMatch(l.q(t)?.text ?? '', /for good/, s); assert.equal(l.rings().length, 2); }
});
test('the box is empty and not the course over: nobody is asked whether the medicine ends', async () => {
  for (const s of ['Metformin is finished in the box, order more', 'Metformin khatam ho gayi, aur mangao', 'The strip is over, buy Metformin', 'Metformin is finished, buy another strip']) for (const read of [true, false]) { const l = await life(read, ...MINE), t = await l.say(s, { do: 'remember', what: s }); assert.doesNotMatch(l.q(t)?.text ?? '', /for good|hamesha/, `${read} ${s}: ${l.q(t)?.text}`); assert.deepEqual(l.rings(), ['Metformin', 'Telma']); }
  for (const s of ['The doctor stopped Metformin, order Glycomet', 'The course of Metformin is finished, throw the box away']) { const l = await life(true, ...MINE), t = await l.say(s, { do: 'remember', what: s }); assert.match(l.q(t)?.text ?? '', /for good/, s); }
});
test('whose it is counts: what is told of the one of Amma says nothing of mine', async () => {
  const l = await life(true, 'Telma|22:00', ...AMMA), s = "The doctor stopped Amma's Telma", t = await l.say(s, { do: 'remember', what: s }); assert.match(l.q(t)?.text ?? t.line!, /Amma's Telma/); await l.tap(t, 'good'); assert.deepEqual(l.rings(), ["Amma's Metformin", 'Telma']);
  const m = await life(true, 'Telma|22:00', ...AMMA), mine = 'My Telma gives me a rash', x = await m.say(mine, { do: 'remember', what: mine }); assert.match(x.line!, /Telma rings at 22:00/); assert.doesNotMatch(x.line!, /Amma/);
});
test('somebody has died and their medicines ring: one line, one button, asked once, and only the tap ends them', async () => {
  for (const read of [true, false]) for (const s of ['Amma passed away', 'Amma died this morning', 'We lost Amma today', 'Amma has passed away.']) {
    const l = await life(read, 'Metformin|20:00', "Amma's Telma|21:00"), as = { do: 'remember', what: s, who: 'Amma' }, t = await l.say(s, as), q = l.q(t); assert.equal(q?.text, "Amma's Telma rings at 21:00 as before.", `${read} ${s}: ${t.line}`); assert.deepEqual(q.options.map((o) => o.label), ['End the reminder for Telma']); assert.equal(l.rings().length, 2);
    const again = await l.say(s, as); assert.equal(l.q(again), undefined, 'it is asked once'); assert.match(again.line!, /Amma's Telma rings at 21:00/); await l.tap(t, 'over'); assert.deepEqual(l.rings(), ['Metformin'], s);
  }
});
test('no death, or not theirs: nothing is offered to end', async () => {
  for (const s of ['The plant Amma gave me died', "Amma's sister died", 'I dreamt that Amma died', 'Amma almost died', "Amma's phone died", 'Kiran passed away', 'Amma called, the dog died']) { const l = await life(false, ...AMMA), t = await l.say(s); assert.equal(l.q(t)?.options.some((o) => o.key === 'over') ?? false, false, s); assert.equal(l.rings().length, 2); }
});
test('what was done with a medicine gets no line more', async () => {
  for (const [s, a] of [['Bought Metformin for 240', { do: 'spend', what: 'Metformin', amount: '240' }], ['Buy Metformin tomorrow', { do: 'task', what: 'Buy Metformin', day: 'tomorrow' }], ['Lunch 400', { do: 'spend', what: 'Lunch', amount: '400' }]] as const) { const l = await life(true, ...MINE), t = await l.say(s, a); assert.doesNotMatch(t.line ?? '', /as before/, `${s}: ${t.line}`); }
});
test('several things are said as they were done, and what is not on the list is said too', async () => {
  const set = async () => { const l = await life(true); for (const [what, time] of [['Dentist', '16:00'], ['Gym', '18:00'], ['Film', '21:00']]) await l.say(`${what} tomorrow at ${time}`, { do: 'event', what, day: 'tomorrow', time }); return l; }, drop = (what: string) => ({ do: 'drop', what });
  let l = await set(); assert.equal((await l.say('Cancel the dentist and the gym', drop('dentist'), drop('gym'))).line, 'Dentist is off. Gym is off.');
  l = await set(); assert.equal((await l.say('Cancel the dentist, the gym and the film', drop('dentist'), drop('gym'), drop('film'))).line, 'Dentist is off. Gym is off. Film is off.');
  l = await set(); assert.equal((await l.say('Cancel the dentist and the opera', drop('dentist'), drop('opera'))).line, 'Dentist is off. I found nothing open called opera. Your words are kept.');
  l = await set(); assert.match((await l.say('Lunch 400 and cancel the opera', { do: 'spend', what: 'Lunch', amount: '400' }, drop('opera'))).line!, /^₹400.*I found nothing open called opera\./);
  l = await set(); assert.match((await l.say('Lunch 400 and tea 20', { do: 'spend', what: 'Lunch', amount: '400' }, { do: 'spend', what: 'Tea', amount: '20' })).line!, /^Two things, both kept/);
});
const LIST = (l: Life): string[] => l.e.store.things('task').filter((x) => x.state !== 'dropped').map((x) => x.name);
/** The box is empty, in every language that we read. */
const BOX: [words: string, task: string][] = [
  ['Metformin is finished in the box, order more', 'Order more Metformin'], ['मेटफॉर्मिन डिब्बे में खत्म हो गई, और मंगवाओ', 'Metformin aur mangwani hai'], ['Metformin khatam ho gayi', 'Metformin aur mangwani hai'], ['The Metformin is over', 'Order more Metformin'], ['Metformin is finished', 'Order more Metformin'], ['I am out of Metformin', 'Order more Metformin'], ['Metformin has run out', 'Order more Metformin'], ['No Metformin left in the box', 'Order more Metformin'], ['My Metformin box is empty', 'Order more Metformin'], ["I need more Metformin, it's finished", 'Order more Metformin'], ['Metformin is finished, ask the doctor for more', 'Order more Metformin'],
  ['Metformin aipoyayi, teppinchu', ''], ['మెట్‌ఫార్మిన్ అయిపోయాయి, తెప్పించు', ''], ['Metformin theerndhu pochu, vaanganum', ''], ['মেটফরমিন শেষ হয়ে গেছে', ''], ['મેટફોર્મિન ખતમ થઈ ગઈ', ''], ['मेटफॉर्मिन संपली', ''], ['ಮೆಟ್ಫಾರ್ಮಿನ್ ಮುಗಿದಿದೆ', ''], ['ਮੈਟਫੋਰਮਿਨ ਖਤਮ ਹੋ ਗਈ', ''],
  ['Se me ha acabado la Metformin', ''], ['Acabou a Metformin, encomendar mais', ''], ["Je n'ai plus de Metformin", ''], ['Metformin ist leer, bitte nachbestellen', ''], ['Ho finito la Metformin, ordinarne altra', ''],
];
test('an empty box is a task to order more, whoever reads it and in every language: it rings as before, and nothing is asked', async () => {
  for (const [s, task] of BOX) for (const as of [undefined, 'done', 'drop', 'log', 'remember', 'task']) {
    const l = await life(!!as, ...MINE), was = LIST(l), t = await l.say(s, ...(as ? [{ do: as, what: as === 'task' ? 'order Metformin' : 'Metformin' }] : [])), how = `${as} ${s}: ${t.line}`; assert.equal(l.q(t), undefined, how); assert.match(t.line ?? '', /Metformin.*20:00/, how); assert.deepEqual(l.rings(), ['Metformin', 'Telma'], how);
    const made = LIST(l).filter((x) => !was.includes(x)); assert.equal(made.length, 1, how); assert.match(made[0], /Metformin/, how); if (task) assert.equal(made[0], task, how);
  }
  const day = await life(false, ...MINE); await day.say('Metformin khatam ho gayi, kal lani hai'); assert.ok(day.e.store.between('2026-12-18', '2026-12-18').some((h) => h.act === 'do' && day.e.store.find(h.thing)?.name === 'Metformin aur mangwani hai'));
});
test('an empty box is only one of three things in the sentence: the others are done, and it is still the one task', async () => {
  const call = { do: 'task', what: 'Call Asha', day: 'tomorrow', time: '17:00' };
  for (const as of ['drop', 'done', 'log', 'remember']) { const l = await life(true, ...MINE), was = LIST(l), t = await l.say('Metformin is finished in the box, order more, and call Asha tomorrow at 5 pm', { do: as, what: 'Metformin' }, call); assert.equal(l.q(t), undefined, `${as}: ${t.line}`); assert.match(t.line!, /Metformin rings at 20:00 as before/); assert.deepEqual(LIST(l).filter((x) => !was.includes(x)).sort(), ['Call Asha', 'Order more Metformin'], as); assert.equal(l.rings().length, 2); }
  const lunch = await life(false, ...MINE), t = await lunch.say('Paid 400 for lunch and Metformin is finished'); assert.doesNotMatch(lunch.q(t)?.text ?? '', /for good/); assert.equal(lunch.rings().length, 2);
  // It was taken as well: that is not lost. Its hour is still to come, so it is asked.
  const took = await life(true, ...MINE), u = await took.say('Took Metformin, and the strip is empty now', { do: 'log', what: 'Metformin' }); assert.match(took.q(u)?.text ?? '', /Did you take it already/);
});
test('what is no empty box: the treatment that ends is asked as before, and a doubt, a no, a dose or something else orders nothing', async () => {
  for (const s of ['The Metformin course is finished', 'The doctor said Metformin is over', 'I am finished with Metformin']) { const l = await life(true, ...MINE), was = LIST(l), t = await l.say(s, { do: 'remember', what: s }); assert.match(l.q(t)?.text ?? '', /for good/, `${s}: ${t.line}`); assert.deepEqual(LIST(l), was, s); }
  for (const s of ['The match is over, took Metformin', 'Lunch is finished and I took Metformin']) { const l = await life(true, ...MINE), was = LIST(l); await l.say(s, { do: 'log', what: 'Metformin' }); assert.deepEqual(LIST(l), was, s); }
  // No name that nobody said: the only one on record is not Amma's sugar tablet.
  for (const s of ['Amma ki sugar ki dawai khatam ho rahi hai, kal lani hai', 'The sugar tablets are finished, order more', 'breakfast mudichu Metformin potachu']) { const l = await life(false, 'Metformin|20:00'), was = LIST(l); await l.say(s); assert.deepEqual(LIST(l).filter((x) => !was.includes(x) && /Metformin/.test(x)), [], s); }
  const mine = await life(false, 'Metformin|20:00'); await mine.say('My tablets are finished, order more'); assert.ok(LIST(mine).includes('Order more Metformin'));
  for (const s of ['Is Metformin over?', 'Metformin is not finished', 'If Metformin is finished, order more', 'Metformin khatam nahi hui', 'Metformin is finished for today', 'The match is over, took Metformin', 'Milk is finished', 'No more Metformin for me', 'Ich nehme kein Metformin mehr', 'Took Metformin']) { const l = await life(false, ...MINE), was = LIST(l); await l.say(s); assert.deepEqual(LIST(l), was, s); assert.equal(l.rings().length, 2, s); }
});
test('a name with an "and" or a point inside is one name, also where its box is empty', async () => {
  for (const [name, s] of [['Calcium and D3', 'Calcium and D3 is finished in the box, order more'], ['Telma 2.5', 'Telma 2.5 is finished, order more']]) for (const as of [{ do: 'drop', what: name }, { do: 'task', what: `order ${name}` }]) for (const times of [1, 2]) { const l = await life(true, `${name}|08:00`); let t = await l.say(s, as); if (times === 2) t = await l.say(s, as); assert.equal(l.q(t), undefined, s); assert.match(t.line!, /^Order (?:more )?/, s); assert.deepEqual(l.rings(), [name]); }
  const l = await life(true, 'Calcium and D3|08:00'); await l.say('I stopped Calcium and D3', { do: 'drop', what: 'Calcium and D3' }); assert.deepEqual(l.e.store.between('2026-12-20', '2026-12-25').filter((h) => h.act === 'do' && h.state === 'planned'), [], 'what was stopped stops');
});
