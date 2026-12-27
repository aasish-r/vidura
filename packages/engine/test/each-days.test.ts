// Several things said in one breath, a medicine among them: each has its own days and its own hour (#108, proposals 056 and 058). Read by a stand-in for the model, rightly or with a slip, on Wednesday 23 December at 15:26.
// A weekly tablet that is filed for every day is the worst there is here, so nothing may file one unasked; and a daily one must not fall silent on six days of seven.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { wordsEach } from '../../assistant/src/own-words.ts';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

type Some = Partial<Act> & Pick<Act, 'what'>;
const DAYS = Array.from({ length: 28 }, (_, i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10)), wd = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
const read = (said: string, ...acts: Some[]) => tell(said, acts), alone = (said: string, known: Rec[]) => tell(said, undefined, known);
/** `acts`: what the reader made of it. Without them no model is asked. */
async function tell(said: string, acts?: Some[], known: Rec[] = []) {
  let first = true; const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: first ? [act({ do: 'note', what: 'a first line' })] : acts!.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  if (known.length) e.change(() => e.store.commit('meera', known)); await e.run({ do: 'connect', source: 'model', on: !!acts }); await e.say('Note: a first line'); first = false; const { id } = await e.say(said); await e.idle();
  /** How it stands in the four weeks from tomorrow: every day, on these days of the week, on one day, or not at all. */
  const of = (name: RegExp) => {
    const ids = new Set([...e.store.recs.values()].flatMap((x) => ('name' in x && typeof x.name === 'string' && name.test(x.name) ? [x.id] : [])));
    const on = [...new Set(e.store.between(DAYS[0], DAYS[27]).filter((x) => x.thing && ids.has(x.thing) && x.state === 'planned').map((x) => (x.when.start ?? x.when.day ?? '').slice(0, 10)))].filter((d) => DAYS.includes(d));
    return !on.length ? 'nothing' : on.length === 28 ? 'daily' : on.length === 1 ? on[0] : [...new Set(on.map(wd))].sort().join();
  };
  const at = (name: RegExp) => [...new Set(e.store.between('2026-12-23', DAYS[27]).filter((x) => x.thing && name.test(e.store.find(x.thing)?.name ?? '')).flatMap((x) => (x.when.start ? [x.when.start.slice(11, 16)] : [])))].join();
  const turn = () => e.once('turn', { id }), asked: string[] = [];
  /** Yes to each question about a medicine, as somebody in a hurry does. "Only today" beside what is filed already is no question. */
  const yes = async () => { for (let i = 0; i < 6; i++) { const q = (await turn()).question; if (!q || q.options.every((o) => o.key === 'once')) return; asked.push(q.text); await e.run({ do: 'choose', turn: id, key: q.options[0].key }); await e.idle(); } assert.fail(`it asks without end: ${asked.join(' / ')}`); };
  return { e, of, at, turn, yes, asked };
}
const M = (what: string, repeat: Act['repeat'], m: Partial<Act> = {}): Some => ({ what, time: '20:00', repeat, ...(repeat === 'weekly' ? { day: 'sun' as Act['day'] } : {}), ...m });
const call = (repeat: Act['repeat'], m: Partial<Act> = {}): Some => M('Call Asha', repeat, { time: '21:00', ...m });

test('where one "Sunday" may be meant for both, no weekly tablet is filed for every day, whatever the reader made of it', async () => {
  for (const said of [
    'Remind me every Sunday to call Asha at 9 pm, and to take Methotrexate at 8 pm', 'Every Sunday call Asha at 9 pm and take Methotrexate at 8 pm', 'Every Sunday, call Asha at 9 pm and take Methotrexate at 8 pm',
    'Every Sunday take Methotrexate at 8 pm and call Asha at 9 pm', 'Take Methotrexate at 8 pm and call Asha at 9 pm. Both on Sundays', 'Take Methotrexate at 8 pm and call Asha at 9 pm, both on Sundays',
    'Take Methotrexate at 8 pm and call Asha at 9 pm every Sunday', 'Take Methotrexate at 8 pm, and call Asha at 9 pm, every Sunday', 'Call Asha at 9 pm and take Methotrexate at 8 pm every Sunday',
    'Call Asha at 9 pm and take Methotrexate at 8 pm. Both every Sunday', 'On Sundays call Asha at 9 pm and take Methotrexate at 8 pm', 'On Sundays, take Methotrexate at 8 pm and call Asha at 9 pm',
    'Remind me on Sundays to call Asha at 9 pm and to take Methotrexate at 8 pm', 'Every Sunday I call Asha at 9 pm, then take Methotrexate at 8 pm', 'Sundays: call Asha at 9 pm, take Methotrexate at 8 pm',
    'Har Sunday call Asha at 9 pm aur take Methotrexate at 8 pm', 'Call Asha every Sunday at 9 pm, and take Methotrexate at 8 pm',
  ]) for (const repeat of ['weekly', 'daily', ''] as const) {
    const t = await read(said, ...(/Asha.*Metho/.test(said) ? [call('weekly'), M('Methotrexate', repeat)] : [M('Methotrexate', repeat), call('weekly')]));
    assert.equal(t.of(/Metho/i), 'nothing', `${said} (${repeat}): filed unasked`); assert.ok((await t.turn()).question, `${said} (${repeat}): nothing is asked`);
    await t.yes(); assert.equal(t.of(/Metho/i), '0', `${said} (${repeat}): ${t.asked.join(' / ')}`);
  }
});
test('of a daily and a weekly medicine each keeps its own days, also with a Yes to each question', async () => {
  for (const day of ['Metformin', 'Thyronorm', 'Amlodipine']) for (const week of ['Methotrexate', 'Alendronate', 'Vitamin D']) for (const turned of [false, true]) for (const comma of ['', ',']) {
    const d = `${day} every day at 8 pm`, w = `${week} every Sunday at 8 pm`, said = `Take ${turned ? w : d}${comma} and ${turned ? d : w}`, acts = [M(day, 'daily'), M(week, 'weekly')], t = await read(said, ...(turned ? acts.reverse() : acts));
    await t.yes(); assert.equal(t.of(new RegExp(day, 'i')), 'daily', `${said}: ${t.asked.join(' / ')}`); assert.equal(t.of(new RegExp(week, 'i')), '0', `${said}: ${t.asked.join(' / ')}`); assert.ok(t.asked.every((x) => !x.startsWith(`${day},`)), said);
  }
});
test('a medicine for every day is filed as that beside anything with days of its own, and nothing is asked', async () => {
  for (const [other, act] of [['pay the rent every month on the 5th', M('Pay the rent', 'monthly', { day: '2027-01-05', time: '' })], ['call Asha every Sunday at 9 pm', call('weekly')], ['go to the gym on Mondays and Thursdays at 6 pm', M('Go to the gym', 'weekly', { day: 'mon', time: '18:00' })], ['meet Kiran on Friday at 5 pm', M('Meet Kiran', '', { day: 'fri', time: '17:00' })]] as [string, Some][])
    for (const said of [`Take Metformin every day at 8 pm, and ${other}`, `Take Metformin every day at 8 pm and ${other}`, `Take Metformin at 8 pm daily. ${other[0].toUpperCase()}${other.slice(1)}`]) { const t = await read(said, M('Metformin', 'daily'), act), v = await t.turn(); assert.equal(v.question, undefined, `${said}: ${v.question?.text}`); assert.equal(t.of(/Metformin/), 'daily', said); }
});
test('what may take a day away from both, or end both, is asked and never dropped', async () => {
  for (const [said, wrong] of [['Take Metformin every day at 8 pm and call Asha at 9 pm, both except Sunday', 'daily'], ['Take Metformin every day at 8 pm and call Asha every day at 9 pm, but not on Sundays', 'daily'], ['Take Metformin every day at 8 pm and call Asha every day at 9 pm until Friday', 'daily']] as const) {
    const t = await read(said, M('Metformin', 'daily'), call('daily')); assert.notEqual(t.of(/Metformin/), wrong, `${said}: ${(await t.turn()).line}`); assert.ok((await t.turn()).question, said);
  }
});
test('where the reader has more than the words beside the medicine, the whole sentence is read and asked', async () => {
  const t = await read('Take Methotrexate every evening at 8 pm and call Asha at 9 pm every Sunday', M('Methotrexate', 'weekly'), call('weekly')); assert.equal(t.of(/Metho/i), 'nothing'); assert.ok((await t.turn()).question);
  const b = await read('Take Methotrexate every day at 8 pm and call Asha every Sunday at 9 pm', M('Methotrexate', 'weekly'), call('weekly')); assert.equal(b.of(/Metho/i), 'nothing'); assert.ok((await b.turn()).question);
});

const paid: Some = { do: 'spend', what: 'dinner', amount: '900', day: 'yesterday', time: '20:00' }, shop: Some = { do: 'note', what: 'the shop closes at 9 pm' }, slept: Some = { do: 'log', what: 'slept', day: 'yesterday', time: '23:00' };
test('the hour of one thing is no hour of the other, not in what is filed and not on a button', async () => {
  for (const [front, act, hour] of [['Paid 900 for dinner at 8 pm yesterday', paid, '20:00'], ['Note: the shop closes at 9 pm', shop, '21:00'], ['Slept at 11 pm yesterday', slept, '23:00'], ['Had tea with Kiran at 5 pm', { do: 'log', what: 'tea with Kiran', time: '17:00' }, '17:00']] as [string, Some, string][])
    for (const [task, own] of [['call Asha on Friday', { what: 'Call Asha', day: 'fri' }], ['buy milk', { what: 'Buy milk' }], ['water the plants every Sunday', { what: 'Water the plants', repeat: 'weekly', day: 'sun' }]] as [string, Some][])
      for (const turned of [false, true]) {
        const said = turned ? `Remind me to ${task}. ${front}` : `${front}, and remind me to ${task}`, t = await read(said, ...(turned ? [own, act] : [act, own])), v = await t.turn(), name = new RegExp(own.what, 'i');
        assert.equal(t.at(name), '', `${said}: ${t.at(name)}`); assert.ok(v.question, `${said}: an hour is asked for`); assert.ok(v.question!.options.every((o) => !o.label.includes(hour)), `${said}: ${v.question!.options.map((o) => o.label).join()}`);
      }
});
test('an hour that a reader left out is still put in from the words beside its own thing', async () => {
  const a = await read('Paid 900 for dinner yesterday, and remind me to call Asha on Friday at 5 pm', { ...paid, time: '' }, { what: 'Call Asha', day: 'fri' }); assert.equal(a.at(/Asha/), '17:00');
  const b = await read('At 5 pm remind me to call Asha, and paid 900 for dinner', { what: 'Call Asha' }, { ...paid, day: 'today', time: '' }); assert.equal(b.at(/Asha/), '17:00');
});
test('of two things that come again, each comes on all of its days', async () => {
  for (const [said, a, b, first, second] of [
    ['Gym on Mondays and Thursdays at 6 pm, and call Amma every Sunday at 5 pm', M('Gym', 'weekly', { day: 'mon', time: '18:00' }), M('Call Amma', 'weekly', { time: '17:00' }), '1,4', '0'],
    ['Yoga every Tuesday and Friday at 7 am and pay the maid every Saturday', M('Yoga', 'weekly', { day: 'tue', time: '07:00' }), M('Pay the maid', 'weekly', { day: 'sat', time: '' }), '2,5', '6'],
    ['Call Amma every Sunday at 5 pm, and gym every Monday, Wednesday and Friday at 6 pm', M('Call Amma', 'weekly', { time: '17:00' }), M('Gym', 'weekly', { day: 'mon', time: '18:00' }), '0', '1,3,5'],
  ] as [string, Some, Some, string, string][]) { const t = await read(said, a, b); assert.equal(t.of(new RegExp(a.what, 'i')), first, said); assert.equal(t.of(new RegExp(b.what, 'i')), second, said); }
});
test('where nobody can tell whose words are whose, what was said of the other thing is still no part of the medicine', async () => {
  for (const front of ['Good morning, ', 'Hello Vidura, ']) { const said = `${front}take Thyronorm every day at 8 pm, and paid 600 for dinner`, t = await read(said, M('Thyronorm', 'daily'), { do: 'spend', what: 'dinner', amount: '600', day: 'today' }), q = (await t.turn()).question; assert.ok(!/dinner|600|paid/.test(q?.text ?? ''), `${said}: ${q?.text}`); await t.yes(); assert.equal(t.of(/Thyro/i), 'daily', said); }
});
test('without a model, two medicines with days of their own are two, each with its name and its days', async () => {
  for (const known of [false, true]) for (const day of ['Metformin', 'Thyronorm', 'Amlodipine']) for (const [week, when, days] of [['Methotrexate', 'every Sunday at 8 pm', '0'], ['Alendronate', 'every Monday at 6 am', '1'], ['Vitamin D', 'on Sundays at 9 am', '0']]) for (const turned of [false, true]) for (const comma of ['', ',']) {
    const d = `${day} every day at 8 pm`, w = `${week} ${when}`, said = `Remind me to take ${turned ? w : d}${comma} and ${turned ? d : w}`, t = await alone(said, known ? medicine(day, '07:00').concat(medicine(week, '07:00')) : []);
    await t.yes(); assert.equal(t.of(new RegExp(`^${day}$`, 'i')), 'daily', `${said}: ${t.asked.join(' / ')}`); assert.equal(t.of(new RegExp(`^${week}$`, 'i')), days, `${said}: ${t.asked.join(' / ')}`); assert.equal(t.of(/ and |every|\d/i), 'nothing', `${said}: a name with an hour in it`);
  }
});
test('on the phone alone nothing is filed unasked where a part is not wholly understood, says no days of its own or comes to an end', async () => {
  for (const said of ['Take Metformin at 8 pm and Methotrexate every Sunday at 8 pm', 'Take Metformin every day at 8 and Methotrexate every Sunday at 8 pm', 'Take Metformin every day at 8 pm and Methotrexate twice a week at 8 pm', 'Take Metformin every day at 8 pm if I ate and Methotrexate every Sunday at 8 pm', 'Take Metformin every day at 8 pm for 5 days and Methotrexate every Sunday at 8 pm', 'Take Metformin every 8 hours from 6 am and Methotrexate every Sunday at 8 pm', 'Take Metformin today at 8 pm and Methotrexate every Sunday at 8 pm', 'Take Metformin every day at 8 pm until Friday and Methotrexate every Sunday at 8 pm']) { const t = await alone(said, []); assert.equal(t.of(/./), 'nothing', said); assert.ok((await t.turn()).question, said); }
});
// What an independent reader found on 99502776, each with one slip of the reader or none.
const milk: Some = { what: 'Buy milk' };
test('one day that stands with the other thing makes no tablet for every day', async () => {
  for (const said of ['On Sunday call Asha at 9 pm and take Methotrexate at 8 pm', 'Call Asha every day at 9 pm, and on Sunday, take Methotrexate at 8 pm', 'Tomorrow call Asha at 9 pm and take Methotrexate at 8 pm', 'On 5 January call Asha at 9 pm and take Methotrexate at 8 pm', 'Next Sunday call Asha at 9 pm and take Methotrexate at 8 pm', 'Call Asha at 9 pm and take Methotrexate at 8 pm next Sunday']) for (const m of [{ time: '' }, { repeat: 'weekly' }, { repeat: 'daily' }, { repeat: 'daily', day: '' }, { repeat: 'weekly', day: '' }] as Partial<Act>[]) {
    const t = await read(said, call(said.includes('every day') ? 'daily' : '', { day: said.includes('every day') ? '' : 'sun' }), { what: 'Methotrexate', day: 'sun', time: '20:00', ...m }); assert.notEqual(t.of(/Metho/i), 'daily', `${said} ${JSON.stringify(m)}: ${(await t.turn()).line}`);
  }
  for (const on of ['on Sunday', 'next Sunday', 'on 5 January', 'tomorrow']) for (const said of [`Call Asha ${on} at 9 pm and take Methotrexate at 8 pm`, `Buy milk, and ${on} call Asha at 9 pm and take Methotrexate at 8 pm`]) for (const m of [{ time: '' }, { repeat: 'weekly' }, { repeat: 'daily' }] as Partial<Act>[]) {
    const day = on.includes('Jan') ? '2027-01-05' : on === 'tomorrow' ? 'tomorrow' : 'sun', t = await read(said, ...(said.startsWith('Buy') ? [milk] : []), call('', { day }), { what: 'Methotrexate', day, time: '20:00', ...m }); assert.notEqual(t.of(/Metho/i), 'daily', `${said} ${JSON.stringify(m)}: ${(await t.turn()).line}`);
  }
});
test('"every evening" beside a Sunday that may be meant for it is asked', async () => {
  for (const said of ['Call Asha every day at 9 pm, and on Sundays, take Methotrexate every evening at 8 pm', 'Take Methotrexate every evening at 8 pm and call Asha at 9 pm, Sundays', 'Every Sunday call Asha at 9 pm, take Methotrexate each night at 8 pm', 'Every week call Asha at 9 pm and take Methotrexate every night at 8 pm', 'Take Methotrexate every night at 8 pm and call Asha at 9 pm once a week', 'Take Methotrexate every evening at 8 pm and call Asha at 9 pm on Sundays, please']) { const t = await read(said, call(/every day/.test(said) ? 'daily' : 'weekly'), M('Methotrexate', 'daily')); assert.equal(t.of(/Metho/i), 'nothing', said); assert.ok((await t.turn()).question, said); }
});
test('a daily medicine stays daily, also where the reader left that out, or it has two hours', async () => {
  const a = await read('Take Folic acid every day at 9 pm and Methotrexate every Sunday at 8 pm', M('Folic acid', '', { time: '21:00' }), M('Methotrexate', 'weekly')); await a.yes(); assert.equal(a.of(/Folic/i), 'daily'); assert.equal(a.of(/Metho/i), '0');
  for (const said of ['Take Metformin every morning at 8 and every night at 9, and call Asha every Sunday at 9 pm', 'Take Metformin twice a day at 8 am and 8 pm, and call Asha every Sunday at 9 pm']) { const t = await read(said, M('Metformin', 'daily', { time: '08:00' }), call('weekly')); await t.yes(); assert.equal(t.of(/Metf/i), 'daily', `${said}: ${t.asked.join(' / ')}`); }
});
test('what stands beside a task gives it no rhythm that the reader did not see, and takes none away', async () => {
  for (const [said, a, b, first] of [
    ['Call Asha every day at 9 pm, and on Sundays, buy milk', call('daily'), { ...milk, repeat: 'weekly', day: 'sun' }, 'daily'],
    ['Water the plants every day at 8 am and call Asha every day at 9 pm for 10 days', M('Water the plants', 'daily', { time: '08:00' }), call('daily', { until: '2027-01-01' }), 'daily'],
    ['Send the weekly report on Friday at 4 pm, and buy milk', { what: 'Send the weekly report', day: 'fri', time: '16:00' }, milk, '2026-12-25'],
    ['Water the plants every Sunday, and call Asha every day at 9 pm, no Sundays', M('Water the plants', 'weekly', { time: '' }), call('daily'), '0'],
    ['Every Monday and Thursday at 8 am water the plants and feed the cat', M('Water the plants', 'weekly', { day: 'mon', time: '08:00' }), M('Feed the cat', 'weekly', { day: 'mon', time: '08:00' }), '1,4'],
  ] as [string, Some, Some, string][]) { const t = await read(said, a, b); assert.equal(t.of(new RegExp(a.what, 'i')), first, said); if (/no Sundays/.test(said)) assert.equal(t.of(/Asha/), 'daily', said); if (/10 days/.test(said)) assert.notEqual(t.of(/Asha/), 'nothing', said); if (/cat/.test(said)) assert.equal(t.of(/cat/), '1,4', said); }
});
test('"Sunday evenings" are every Sunday, and no single one', async () => {
  for (const said of ['Call Asha every day at 9 pm and take Methotrexate Sunday evenings at 8 pm', 'On Sunday nights take Methotrexate at 8 pm and call Asha at 9 pm']) { const t = await read(said, call('daily'), M('Methotrexate', 'weekly')); await t.yes(); assert.equal(t.of(/Metho/i), '0', `${said}: ${t.asked.join(' / ')}`); }
});
test('only what stands behind the last thing may be meant for all of them', () => {
  const full = (what: string) => ({ do: 'task', what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }) as Act, two = [full('Call Asha'), full('Buy milk')];
  assert.equal(wordsEach('Call Asha at 9 pm, on Monday, call Asha again, and buy milk', two).tail, ''); assert.equal(wordsEach('Call Asha at 9 pm and buy milk, both on Monday', two).tail, 'both on Monday');
  assert.deepEqual([...wordsEach('Call Asha every day at 9 pm, and on Sundays, buy milk', two)], [undefined, undefined], 'nobody can tell whose Sundays they are');
});
test('a task that is said to be for every day keeps every day, whatever days the thing beside it has', async () => {
  const cat = M('Feed the cat', 'daily', { time: '09:00' });
  for (const when of ['on weekdays', 'every other day', 'every 3 days', 'every day except Sundays']) { const said = `Feed the cat every day at 9 am and call Asha ${when} at 9 pm`, t = await read(said, cat, call('daily')); assert.equal(t.of(/cat/), 'daily', said); }
  const one = await read('Feed the cat every single day at 9 am and call Asha on weekdays at 9 pm', cat, call('daily')); assert.equal(one.of(/cat/), 'daily');
  const t = await read('Take Methotrexate Sunday evenings at 8 pm and feed the cat every day at 9 am', M('Methotrexate', '', {}), cat); assert.equal(t.of(/cat/), 'daily');
});
test('a date that begins the sentence is asked for the tablet and never filed, and one further on is the other thing\'s', async () => {
  for (const said of ['Tomorrow call Asha at 9 pm and take Metformin at 8 pm', 'On 5 January call Asha at 9 pm and take Metformin at 8 pm']) { const t = await read(said, call('', { day: 'tomorrow' }), M('Metformin', 'daily')), q = (await t.turn()).question; assert.equal(t.of(/Metf/i), 'nothing', said); assert.match(q?.text ?? '', /Metformin/); assert.match(q!.options[1].label, /every day/); }
  for (const [said, day] of [['On Friday call Asha at 9 pm, and take Metformin every evening at 8 pm', 'fri'], ['Take Metformin every evening at 8 pm, and call Asha at 9 pm on Friday', 'fri'], ['Take Metformin at 8 pm and call Asha tomorrow at 9 pm', 'tomorrow'], ['Take Metformin at 8 pm and call Asha on Friday at 9 pm', 'fri']] as const) { const c = call('', { day }), m = M('Metformin', 'daily'), t = await read(said, ...(said.startsWith('On') ? [c, m] : [m, c])); assert.equal(t.of(/Metf/i), 'daily', `${said}: ${(await t.turn()).question?.text}`); }
});
test('a course keeps its days beside something that comes every week', async () => {
  for (const often of [' every day', '']) for (const [n, last] of [['10 days', '2027-01-01'], ['5 days', '2026-12-27']]) { const t = await read(`Take Metformin${often} at 8 pm for ${n} and call Asha every Sunday at 9 pm`, M('Metformin', 'daily', { until: last }), call('weekly')); await t.yes(); assert.equal(t.of(/Metf/i), '0,1,2,3,4,5,6'.slice(0, n === '5 days' ? 0 : undefined) || '0,4,5,6', `${n}: ${t.asked.join(' / ')}`); }
});
test('"every day" that was said stays, and two medicines behind a date are not put on that day alone', async () => {
  for (const next of ['Next Sunday', 'Next Friday']) { const said = `Take Metformin every day at 8 pm. ${next}, call Asha at 9 pm`, t = await read(said, M('Metformin', 'daily'), call('', { day: next === 'Next Sunday' ? 'sun' : 'fri' })); assert.equal(t.of(/Metf/i), 'daily', `${said}: ${(await t.turn()).question?.text}`); }
  const t = await read('On Friday call Asha at 9 pm, take Metformin at 8 pm and take Thyronorm at 7 am', call('', { day: 'fri' }), M('Metformin', 'daily'), M('Thyronorm', 'daily', { time: '07:00' })); await t.yes(); assert.equal(t.of(/Metf/i), 'daily', t.asked.join()); assert.equal(t.of(/Thyro/i), 'daily');
});
test('what comes again beside another thing keeps its end and its start', async () => {
  const plants = (m: Partial<Act>) => M('Water the plants', 'weekly', { day: 'mon', time: '08:00', ...m }), dates = (t: Awaited<ReturnType<typeof read>>) => [...new Set(t.e.store.between(DAYS[0], '2027-02-28').filter((x) => /plants/.test(t.e.store.find(x.thing ?? '')?.name ?? '')).map((x) => (x.when.start ?? '').slice(0, 10)))].sort();
  const a = await read('Water the plants every Monday and Thursday at 8 am, and call Asha every Sunday at 9 pm, both until 14 January', plants({ until: '2027-01-14' }), call('weekly', { until: '2027-01-14' })); assert.equal(a.of(/plants/), '1,4'); assert.equal(dates(a).at(-1), '2027-01-14');
  const b = await read('Water the plants every Monday and Thursday at 8 am from 4 January, and call Asha every Sunday at 9 pm', plants({ day: '2027-01-04' as Act['day'] }), call('weekly')); assert.equal(b.of(/plants/), '1,4'); assert.equal(dates(b)[0], '2027-01-04');
});

// Issue 110: proposals 059, 061 and 060, and what they must not do.
const ALIKE = [['Vitamin B12', 'Vitamin D'], ['Vitamin C', 'Vitamin D3'], ['BP tablet', 'vitamin D tablet'], ['BP medicine', 'bone medicine']], exact = (name: string) => new RegExp(`^${name}$`, 'i');
const both = async (said: string, acts: Some[] | undefined, known: string[], want: Record<string, string>) => {
  const t = await tell(said, acts, known.flatMap((x) => medicine(x, '07:00'))); await t.yes();
  for (const [name, days] of Object.entries(want)) assert.equal(t.of(exact(name)), days, `${said} (${acts ? 'a model' : 'alone'}): ${name}, ${t.asked.join(' / ')}`);
  assert.equal(t.of(/ and |every|except|\d:/i), 'nothing', `${said}: one name for two`); return t;
};
test('Vitamin D is not Vitamin B12: names that are alike are told apart, with a model and without', async () => {
  for (const [day, week] of ALIKE) for (const turned of [false, true]) for (const join of [' and', ', and']) for (const alone of [false, true]) {
    const d = `${day} every day at 8 pm`, w = `${week} every Sunday at 8 pm`, acts = [M(day, 'daily'), M(week, 'weekly')];
    await both(`Take ${turned ? w : d}${join} ${turned ? d : w}`, alone ? undefined : turned ? acts.reverse() : acts, [], { [day]: 'daily', [week]: '0' });
  }
});
test('whose words they are is told by the whole name, and by the longer one of two', () => {
  const full = (what: string) => ({ do: 'task', what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }) as Act;
  assert.deepEqual([...wordsEach('Take Telma every day at 8 pm and Telma H every Sunday at 9 pm', [full('Telma'), full('Telma H')])], ['Take Telma every day at 8 pm', 'Telma H every Sunday at 9 pm']);
  assert.deepEqual([...wordsEach('Take Telma H every Sunday at 9 pm, and Telma every day at 8 pm', [full('Take Telma H'), full('Take Telma')])], ['Take Telma H every Sunday at 9 pm', 'Telma every day at 8 pm']);
});
test('where a reader slips, a weekly medicine with a name like the other one is not filed for every day', async () => {
  for (const [day, week] of ALIKE) for (const said of [`Next Sunday take ${week} at 8 pm and ${day} every day at 9 pm`, `Take ${week} at 8 pm and ${day} at 9 pm, both on Sundays`, `Every Sunday take ${week} at 8 pm and ${day} at 9 pm`, `Take ${day} every day at 9 pm and ${week} every day at 8 pm, both except Sunday`, `Take ${day} every day at 9 pm and ${week} every day at 8 pm, but not on Sundays`]) for (const m of [{ repeat: 'daily', day: '' }, { repeat: '', day: 'sun' }] as Partial<Act>[]) {
    const [a, b] = [M(day, 'daily', { time: '21:00' }), M(week, 'daily', m)], t = await read(said, ...(said.indexOf(week) < said.indexOf(day) ? [b, a] : [a, b])); assert.notEqual(t.of(exact(week)), 'daily', `${said} ${JSON.stringify(m)}`);
  }
});
test('each medicine is looked at alone: two rhythms side by side are two, on record or not, with a model and without', async () => {
  const w = M('Methotrexate', 'weekly'), rest = '1,2,3,4,5,6';
  for (const known of [[], ['Folic acid', 'Methotrexate']]) for (const alone of [false, true]) for (const [a, act, days] of [
    ['Folic acid every day except Sunday at 8 pm', M('Folic acid', 'daily'), rest], ['Folic acid every day but Sunday at 8 pm', M('Folic acid', 'daily'), rest], ['Folic acid every day at 8 pm except Sunday', M('Folic acid', 'daily'), rest],
    ['Folic acid every Monday at 9 am', M('Folic acid', 'weekly', { day: 'mon', time: '09:00' }), '1'], ['Folic acid every Sunday at 9 am', M('Folic acid', 'weekly', { time: '09:00' }), '0'], ['Folic acid daily at 8 am', M('Folic acid', 'daily', { time: '08:00' }), 'daily'],
  ] as [string, Some, string][]) for (const turned of [false, true]) {
    const b = turned ? 'Methotrexate on Sundays at 8 pm' : 'Methotrexate every Sunday at 8 pm';
    await both(`Take ${turned ? b : a} and ${turned ? a : b}`, alone ? undefined : turned ? [w, act] : [act, w], known, { 'Folic acid': days, Methotrexate: '0' });
  }
});
test('an exception that may be meant for both takes no day from anybody unasked', async () => {
  const a = M('Folic acid', 'daily', { time: '21:00' });
  for (const [said, m] of [['Take Folic acid every day at 9 pm and Methotrexate every Sunday and Monday at 8 pm, both except Sunday', 'weekly'], ['Take Methotrexate every Sunday and Monday at 8 pm and Folic acid every day at 9 pm except Sunday', 'weekly'], ['Take Methotrexate every evening at 8 pm and Folic acid every day at 9 pm except Sunday', 'daily'], ['Take Methotrexate every day at 8 pm and Folic acid every day at 9 pm except Sunday', 'daily']] as const) {
    const w = M('Methotrexate', m), t = await read(said, ...(said.startsWith('Take Folic') ? [a, w] : [w, a])); assert.equal(t.of(/./), 'nothing', said); assert.ok((await t.turn()).question, said);
  }
});
test('a Yes that opens another question is not lost: every question keeps its buttons, and what waited comes after it', async () => {
  const t = await tell('Take Alendronate every Sunday at 9 am and Metformin every day at 8', [M('Alendronate', 'weekly', { time: '09:00' }), M('Metformin', 'daily', { time: '08:00' })], medicine('Alendronate', '07:00')), asked: string[] = [];
  for (let i = 0; i < 5; i++) { const v = await t.turn(), q = v.question; assert.ok(!/\?/.test(v.line ?? ''), `a question without its buttons: ${v.line}`); if (!q) break; asked.push(q.text); await t.e.run({ do: 'choose', turn: v.id, key: q.options[0].key }); await t.e.idle(); }
  assert.equal(asked.length, 3, asked.join(' / ')); assert.match(asked[1], /instead/); assert.equal(t.of(/Alendronate/), '0'); assert.equal(t.at(/Alendronate/).includes('09:00'), true); assert.equal(t.of(/Metformin/), 'daily');
});
// What an independent reader found on 15c966a7.
test('an errand or a payment that names the medicine takes none of its words', async () => {
  for (const [said, day, name, a, b] of [
    ['Take Metformin every day at 8 pm and pay 500 for the Metformin strips on Friday', M('Metformin', 'daily'), 'Metformin', { what: 'Pay for strips', day: 'fri', amount: '500' }, false],
    ['Take BP tablet every day at 8 pm and call Kiran about the BP tablet on Sunday', M('Take BP tablet', 'daily'), 'BP tablet', { what: 'Call Kiran about tablets', day: 'sun' }, false],
    ['Buy Vitamin D on Friday, and take Vitamin D every day at 8 pm', M('Take Vitamin D', 'daily'), 'Vitamin D', { what: 'Buy Vitamin D tablets', day: 'fri' }, true],
    ['Gym every day except Sunday at 6 am and renew the gym membership on Sunday', M('Gym', 'daily', { time: '06:00' }), 'Gym', { what: 'Renew membership', day: 'sun' }, false],
  ] as [string, Some, string, Some, boolean][]) { const t = await read(said, ...(b ? [a, day] : [day, a])); assert.equal((await t.turn()).question, undefined, said); assert.equal(t.of(exact(name)), /except/.test(said) ? '1,2,3,4,5,6' : 'daily', said); }
});
test('on the phone alone a course and "three times a day" are asked, and never cut to every day', async () => {
  for (const [a, b] of [...ALIKE, ['Folic acid', 'Methotrexate']]) for (const said of [`Take ${b} every day at 8 pm for 10 days and ${a} every day at 9 pm until 5 January`, `Take ${b} on Sundays at 9 pm and ${a} three times a day at 8 am`, `Take ${a} three times a day at 8 am and ${b} on Sundays at 9 pm`]) { const t = await alone(said, []); assert.equal(t.of(/./), 'nothing', said); assert.ok((await t.turn()).question!.options.length > 1, said); }
});
test('"every day" beside "every day except Sunday": the exception is the other one\'s', async () => {
  const t = await tell('Take Pan every day at 8 pm and Pan D every day except Sunday at 8 pm', [M('Pan', 'daily'), M('Pan D', 'daily')], [...medicine('Pan', '07:00'), ...medicine('Pan D', '07:00')]); await t.yes(); assert.equal(t.of(exact('Pan')), 'daily', t.asked.join(' / ')); assert.equal(t.of(exact('Pan D')), '1,2,3,4,5,6');
});

// #114, point 1: on the phone alone, two medicines with an end, several hours or "three times a day" of their own were one record with both names.
const names = (e: Awaited<ReturnType<typeof tell>>['e']) => e.store.things('rhythm').map((x) => x.name).sort(), last = (a: Awaited<ReturnType<typeof tell>>, name: RegExp) => a.e.store.between('2026-12-23', '2027-02-20').filter((x) => x.thing && name.test(a.e.store.find(x.thing)?.name ?? '') && x.state === 'planned').map((x) => x.when.start?.slice(0, 10)).sort().at(-1);
test('two courses in one sentence are asked by name, and each ends on its own day', async () => {
  for (const [one, other] of [['Folic acid', 'Methotrexate'], ['Vitamin D', 'Vitamin B12']]) for (const model of [false, true]) {
    const said = `Take ${one} every day at 8 pm for 10 days and ${other} every day at 9 pm until 5 January`, a = model ? await read(said, M(one, 'daily'), M(other, 'daily', { time: '21:00' })) : await alone(said, []);
    assert.equal(a.of(new RegExp(one)), 'nothing', 'unasked nothing rings for ever'); await a.yes(); assert.equal(a.asked.length, 2, said); assert.match(a.asked[0], new RegExp(`^${one}, every day, until Fri 1 Jan, at 20:00`)); assert.match(a.asked[1], new RegExp(`^${other}, every day, until Tue 5 Jan, at 21:00`));
    assert.deepEqual([names(a.e), last(a, new RegExp(one)), last(a, new RegExp(other)), a.at(new RegExp(one)), a.at(new RegExp(other))], [[one, other].sort(), '2027-01-01', '2027-01-05', '20:00', '21:00'], said);
  }
  // Neither says "every day", and both are counted from today.
  const b = await alone('Take Folic acid at 8 pm for 10 days and Methotrexate at 9 pm for 5 days', []); await b.yes(); assert.deepEqual([names(b.e), last(b, /Folic/), last(b, /Metho/)], [['Folic acid', 'Methotrexate'], '2027-01-01', '2026-12-27']);
});
test('"three times a day" beside another medicine is asked for its hours, and takes none of the other one', async () => {
  for (const [said, one, other, days] of [['Take Metformin three times a day and Methotrexate on Sundays at 8 pm', 'Metformin', 'Methotrexate', '0'], ['Take Folic acid every day at 8 pm and the BP tablet three times a day', 'BP tablet', 'Folic acid', 'daily'], ['Take Metformin twice a day and Telma every day at 9 pm', 'Metformin', 'Telma', 'daily']]) {
    const a = await alone(said, []), q = (await a.turn()).question!; assert.match(q.text, new RegExp(`At what times, for ${one}\\?`), said); await a.e.run({ do: 'choose', turn: (await a.turn()).id, key: q.options.at(-1)!.key }); await a.yes(); assert.deepEqual([a.of(new RegExp(one)), a.of(new RegExp(other))], ['nothing', days], said);
  }
});
test('two hours a day beside a weekly medicine stay every day\'s, and the weekly one is asked', async () => {
  const a = await alone('Take Metformin every day at 8 am and 8 pm and Methotrexate every Sunday at 9 pm', []); assert.equal(a.of(/Metformin/), 'daily'); assert.equal(a.of(/Methotrexate/), 'nothing'); await a.yes(); assert.equal(a.of(/Methotrexate/), '0'); assert.equal(a.at(/Methotrexate/), '21:00'); assert.match(a.at(/Metformin/), /08:00/); assert.match(a.at(/Metformin/), /20:00/);
});
test('a medicine that says no hour never gets the one beside it unasked, and an end that may be meant for both is asked about', async () => {
  const lost = await alone('Take Folic acid after breakfast and the BP tablet at 9 pm', []); assert.match((await lost.turn()).question!.text, /Folic acid/); assert.equal(lost.at(/Folic/), '');
  for (const said of ['Take Folic acid twice a day and Methotrexate every day', "Take Amma's Telma every day and Thyronorm every Sunday at 9 pm", "Take Amma's Telma every day and Methotrexate every day at 7 am and 9 pm", 'Take Metformin every day at 8 pm and Telma every day at 9 pm for 10 days', 'Take Metformin every day at 8 pm for 10 days and Telma every day at 9 pm', "Take Amma's Telma for 5 days and the BP tablet every day at 9 pm until 5 January"]) {
    const a = await alone(said, []); assert.ok((await a.turn()).question, said); assert.deepEqual(names(a.e), [], said);
  }
});
test('what an independent reader found: no end is lost, no tablet goes under another name, and none that is to be avoided rings', async () => {
  for (const said of ['Take Metformin at 8 am for 10 days and Telma at 9 pm until 5 January', 'Take Metformin at 8 am until 5 January and Telma at 9 pm for 10 days', "Amma's Metformin three times a day and my Metformin daily at 9 pm", "Amma's Metformin three times a day and Telma daily at 9 pm", 'Amma takes Metformin three times a day and Telma once a day at 9 pm', 'Give Zoya Metformin three times a day and Telma daily at 9 pm', 'Metformin three times a day and avoid Telma daily at 9 pm', 'Metformin three times a day and pause Telma daily at 9 pm', 'Metformin three times a day and boycott Telma daily at 9 pm']) {
    const a = await alone(said, []); assert.deepEqual(names(a.e), [], said); assert.ok((await a.turn()).question, said);
  }
  // One begins after the other, or both on the day that is said first: no end is counted from today.
  for (const said of ['Take Metformin at 8 am for 10 days, then Telma at 8 am for 5 days', 'From Monday take Metformin at 8 am for 10 days and Telma at 9 pm for 5 days', 'Take Metformin at 8 am for 10 days and avoid Telma at 9 pm for 5 days']) { const q = (await (await alone(said, [])).turn()).question!; assert.ok(!q.options.some((o) => o.key === 'yes' || /^Yes/.test(o.label)), said); }
  // With a reader the same: a tablet beside Amma's is not mine without a question.
  for (const who of ['Amma', 'Zoya']) { const a = await read(`Remind ${who} to take Metformin three times a day and Telma at 9 pm every day`, M('Metformin', 'daily', { time: '' }), M('Telma', 'daily', { time: '21:00' })); assert.deepEqual(names(a.e), [], who); assert.ok((await a.turn()).question, who); }
});
