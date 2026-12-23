// "Cancel lunch with Divya" never cancels Asha's, "No yoga next week" never ends yoga, and a yoga that is moved is the one that was named. What the answer says is what stands afterwards (#75, 11 to 13).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

type Said = [string, Record<string, string>];
/** Monday 28 December 2026, noon in India. The reading of each sentence is given by hand, as a model would give it. */
async function person() {
  let clock = Date.parse('2026-12-28T12:00:00+05:30'), acts: object[] = []; const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  const e = createEngine({ clock: () => clock, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async ([words, ...of]: [string, ...Record<string, string>[]]) => { acts = of.map((act) => ({ ...blank, ...act })); return e.say(words); }, days = (name = 'Yoga') => e.ctx().s.between('2026-12-28', '2027-02-10').filter((h) => h.act === 'do' && h.state === 'planned' && (h.text ?? e.store.find(h.thing)?.name) === name).map((h) => h.when.day.slice(5));
  return { e, say, days, at: (t: string) => { clock = Date.parse(`${t}:00+05:30`); } };
}
const YOGA: Said = ['Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' }], ALL = ['12-30', '01-06', '01-13', '01-20', '01-27', '02-03', '02-10'];
const no = (words: string, more: Record<string, string>): Said => [words, { do: 'drop', what: 'yoga', ...more }], move = (words: string, more: Record<string, string>): Said => [words, { do: 'move', what: 'yoga', ...more }];

test('"no yoga" with a time of its own takes off those days and leaves the rest', async () => {
  for (const [s, left, line] of [
    [no('No yoga next week', { day: 'next-week' }), ALL.filter((d) => d !== '01-06'), 'Yoga is off next week.'], [no('No yoga in January', { day: '2027-01' }), ['12-30', '02-03', '02-10'], 'Yoga is off January 2027. First Wed 6 Jan, last Wed 27 Jan.'],
    [no('No yoga until 10 January', { until: '2027-01-10' }), ALL.slice(2), 'Yoga is off until Sun 10 Jan. First Wed 30, last Wed 6 Jan.'], [no('No yoga on Wednesday', { day: 'wed' }), ALL.slice(1), 'Yoga is off Wed 30.'],
    [no('No yoga from January', { day: '2027-01' }), ['12-30'], 'Yoga is off from January 2027 on. First Wed 6 Jan, and all after it.'], [no('Stop yoga', {}), [], 'Yoga is off. First Wed 30, and all after it.'],
  ] as const) { const { say, days, e } = await person(); await say(YOGA); const t = await say(s as Said); assert.deepEqual(days(), left, s[0]); assert.equal(t.line, line, s[0]); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(days(), ALL, `${s[0]}, and back`); e.stop(); }
});
test('no yoga on a day that has none: nothing changes, and the line says so', async () => {
  const { say, days } = await person(); await say(YOGA); const t = await say(no('No yoga tomorrow', { day: 'tomorrow' })); assert.equal(t.line, 'Yoga is not in your day Tue 29. I changed nothing.'); assert.equal(t.change, undefined); assert.deepEqual(days(), ALL);
  await say(['Dentist on 20 January at 4', { do: 'event', what: 'dentist', day: '2027-01-20', time: '16:00' }]); assert.match((await say(['No dentist next week', { do: 'drop', what: 'dentist', day: 'next-week' }])).line!, /not in your day next week/); assert.deepEqual(days('Dentist'), ['01-20']);
});
test('the yoga that was named is moved, and no other one', async () => {
  const one = await person(); await one.say(YOGA); await one.say(move('Move yoga on 6 January to Thursday 7 January', { day: '2027-01-07' })); assert.deepEqual(one.days(), ['12-30', '01-07', ...ALL.slice(2)]);
  const two = await person(); await two.say(YOGA); await two.say(move('Move yoga on 6 January to 8 pm', { day: '2027-01-06', time: '20:00' })); assert.deepEqual(two.days(), ALL); assert.equal(two.e.ctx().s.between('2027-01-06', '2027-01-06').find((h) => h.act === 'do')!.when.start, '2027-01-06T20:00');
  const next = await person(); await next.say(YOGA); await next.say(move('Move yoga to Thursday', { day: 'thu' })); assert.deepEqual(next.days(), ['12-31', ...ALL.slice(1)]);
  const none = await person(); await none.say(YOGA); const t = await none.say(move('Move yoga on 5 January to 7 January', { day: '2027-01-07' })); assert.match(t.line!, /not in your day Tue 5 Jan\. I changed nothing/); assert.deepEqual(none.days(), ALL);
});
test('which yoga goes to a day two weeks from now is asked, and the answer moves that one', async () => {
  for (const [key, left] of [['o1', ['01-06', '01-07', ...ALL.slice(2)]], ['o2', ['12-30', '01-07', ...ALL.slice(2)]]] as const) {
    const { e, say, days } = await person(); await say(YOGA); const t = await say(move('Move yoga to 7 January', { day: '2027-01-07' })); assert.deepEqual(t.question?.options.map((o) => o.label), ['Yoga, Wed 30', 'Yoga, Wed 6 Jan', 'Leave it']); assert.deepEqual(days(), ALL); await e.run({ do: 'choose', turn: t.id, key }); assert.deepEqual(days(), left);
  }
});
const LUNCH: Said = ['Lunch with Asha on Friday at 1', { do: 'event', what: 'lunch with Asha', who: 'Asha', day: 'fri', time: '13:00' }], CALL: Said = ['Call Kiran Rao tomorrow at 6 pm', { do: 'task', what: 'call Kiran Rao', who: 'Kiran Rao', day: 'tomorrow', time: '18:00' }];
test('somebody else was named: what was found is offered, and nothing is cancelled, ticked or moved', async () => {
  for (const [first, then, name] of [[LUNCH, ['Cancel lunch with Divya', { do: 'drop', what: 'lunch with Divya', who: 'Divya' }], 'Lunch with Asha'], [LUNCH, ['cancel lunch with divya', { do: 'drop', what: 'lunch with divya' }], 'Lunch with Asha'], [LUNCH, ['Move lunch with Divya to Saturday', { do: 'move', what: 'lunch', who: 'Divya', day: 'sat' }], 'Lunch with Asha'],
    [CALL, ['Called Kiran Shah', { do: 'done', what: 'call Kiran Shah', who: 'Kiran Shah' }], 'Call Kiran Rao']] as [Said, Said, string][]) {
    const { e, say, days } = await person(); await say(first); const was = days(name); assert.equal(was.length, 1); const t = await say(then); assert.ok(t.question, then[0]); assert.deepEqual(days(name), was, then[0]); const o = t.question!.options.find((x) => x.label.startsWith(name)); assert.ok(o, then[0]); await e.run({ do: 'choose', turn: t.id, key: o!.key }); assert.notDeepEqual(days(name), was, 'and a tap on it does it'); e.stop();
  }
});
test('the one that was meant is still found by half a name, by another ending, or by nobody\'s name', async () => {
  for (const [first, then, name] of [[LUNCH, ['Cancel lunch with Asha', { do: 'drop', what: 'lunch with Asha', who: 'Asha' }], 'Lunch with Asha'], [LUNCH, ["Cancel Asha's lunch", { do: 'drop', what: "Asha's lunch", who: 'Asha' }], 'Lunch with Asha'], [LUNCH, ['Cancel lunch', { do: 'drop', what: 'lunch' }], 'Lunch with Asha'], [CALL, ['Called Kiran', { do: 'done', what: 'call Kiran', who: 'Kiran' }], 'Call Kiran Rao'],
    [['Dinner with Asha on Friday at 8', { do: 'event', what: 'dinner', who: 'Asha', day: 'fri', time: '20:00' }], ['Cancel dinner with Asha', { do: 'drop', what: 'dinner', who: 'Asha' }], 'Dinner']] as [Said, Said, string][]) {
    const { e, say } = await person(); await say(first); const t = await say(then); assert.equal(t.question, undefined, `${then[0]}: ${t.question?.text}`); assert.ok(t.change, `${then[0]}: ${t.line}`); const left = e.ctx().s.between('2026-12-28', '2027-01-10').filter((h) => h.act === 'do' && h.state === 'planned' && (h.text ?? e.store.find(h.thing)?.name)?.startsWith(name)); assert.equal(left.length, 0, then[0]); e.stop();
  }
});

const labels = (t: { question?: { options: { label: string }[] } }) => t.question?.options.map((o) => o.label);
test('"from" is "from then on" only in front of a time, and where it may also be the day it is taken off, it is asked', async () => {
  for (const [s, left, line] of [
    [no("Remove Wednesday's yoga from my calendar", { day: 'wed' }), ALL.slice(1), 'Yoga is off Wed 30.'], [no('No yoga on Wednesday, Amma comes from Pune', { day: 'wed' }), ALL.slice(1), 'Yoga is off Wed 30.'], [no('No yoga on Wednesday, I am back late from office', { day: 'wed' }), ALL.slice(1), 'Yoga is off Wed 30.'],
    [no('No yoga from 4 to 10 January', { day: '2027-01-04' }), ALL.filter((d) => d !== '01-06'), 'Yoga is off from Mon 4 Jan, until Sun 10 Jan.'], [no('No yoga from February', {}), ALL.slice(0, 5), 'Yoga is off from February 2027 on. First Wed 3 Feb, and all after it.'], [no('Cancel yoga from next week on', { day: 'next-week' }), ['12-30'], 'Yoga is off from next week on. First Wed 6 Jan, and all after it.'],
    [no('Sin yoga desde enero', { day: '2027-01' }), ['12-30'], undefined], [no('Pas de yoga à partir de janvier', { day: '2027-01' }), ['12-30'], undefined], [no('Kein Yoga ab Januar', { day: '2027-01' }), ['12-30'], undefined], [no('जनवरी से योग नहीं', { day: '2027-01' }), ['12-30'], undefined], [no('Cancele a ioga da quarta', { day: 'wed' }), ALL.slice(1), undefined],
  ] as const) { const { say, days, e } = await person(); await say(YOGA); const t = await say(s as Said); assert.deepEqual(days(), left, `${s[0]}: ${t.line} ${t.question?.text}`); if (line) assert.equal(t.line, line); e.stop(); }
  for (const [s, options] of [[no('Remove yoga from Wednesday', { day: 'wed' }), ['Only Wed 30', 'From Wed 30 on', 'Leave it']], [no('Cancel yoga from January', { day: '2027-01' }), ['Only from Wed 6 Jan, until Wed 27 Jan', 'From Wed 6 Jan on', 'Leave it']], [no('Cancel yoga', {}), ['Only Wed 30', 'From Wed 30 on', 'Leave it']], [no('Cancel yoga at 7', { time: '19:00' }), ['Only Wed 30', 'From Wed 30 on', 'Leave it']], [no('No yoga during the fast', {}), ['Only Wed 30', 'From Wed 30 on', 'Leave it']]] as const) {
    const { e, say, days } = await person(); await say(YOGA); const t = await say(s as Said); assert.deepEqual(labels(t), options, s[0]); assert.deepEqual(days(), ALL); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.ok(days().length < ALL.length && days().length >= 3, `${s[0]}: ${days()}`); e.stop();
  }
});
test('on a Wednesday "Wednesday\'s yoga" may be tonight\'s, so it is asked, and "today" is today', async () => {
  for (const [s, first, left] of [[move("Move Wednesday's yoga to Thursday", { day: 'thu' }), 'Yoga, today', ['12-31', ...ALL.slice(1)]], [no('No yoga on Wednesday', { day: 'wed' }), 'Only today', ALL.slice(1)]] as const) {
    const { e, say, days, at } = await person(); await say(YOGA); at('2026-12-30T10:00'); const t = await say(s as Said); assert.equal(labels(t)?.[0], first); assert.match(labels(t)![1], /Wed 6 Jan$/); assert.deepEqual(days(), ALL); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.deepEqual(days(), left); e.stop();
  }
  const { say, days, at } = await person(); await say(YOGA); at('2026-12-30T10:00'); await say(no('No yoga today', { day: 'today' })); assert.deepEqual(days(), ALL.slice(1));
  const to = await person(); await to.say(['Yoga every Thursday at 7', { ...YOGA[1], day: 'thu' }]); to.at('2026-12-30T10:00'); assert.deepEqual(labels(await to.say(move("Move Thursday's yoga to Wednesday", { day: 'wed' }))), ['today', 'Wed 6 Jan', 'Leave it']);
});
test('ending it later than it ends brings no day back, and what was moved behind the end goes with it', async () => {
  const one = await person(); await one.say(['Yoga every Wednesday at 7 until 10 January', { ...YOGA[1], until: '2027-01-10' }]); assert.deepEqual(one.days(), ALL.slice(0, 2)); const t = await one.say(no('No yoga from February', { day: '2027-02' })); assert.deepEqual(one.days(), ALL.slice(0, 2)); assert.match(t.line!, /I changed nothing/);
  // One of them had been moved past the end: that one goes, and the days between stay as empty as they were.
  const more = await person(); await more.say(['Yoga every Wednesday at 7 until 10 January', { ...YOGA[1], until: '2027-01-10' }]); await more.e.run({ do: 'move', id: more.e.ctx().s.between('2027-01-06', '2027-01-06').find((h) => h.act === 'do')!.id, day: '2027-02-05' }); await more.say(no('No yoga from February', { day: '2027-02' })); assert.deepEqual(more.days(), ['12-30']);
  const two = await person(); await two.say(YOGA); for (const [a, b] of [['01-06', '02-05'], ['02-03', '01-29']]) await two.e.run({ do: 'move', id: two.e.ctx().s.between(`2027-${a}`, `2027-${a}`).find((h) => h.act === 'do')!.id, day: `2027-${b}` as `${number}-${number}-${number}` }); await two.say(no('No yoga from February', { day: '2027-02' })); assert.deepEqual(two.days(), ['12-30', '01-13', '01-20', '01-27', '01-29']);
});
test('another day that is only told is no day to move from, unless it might be, and a figure without its month counts', async () => {
  const one = await person(); await one.say(YOGA); await one.say(move('Move yoga to Thursday, on Friday I travel', { day: 'thu' })); assert.deepEqual(one.days(), ['12-31', ...ALL.slice(1)]);
  const two = await person(); await two.say(['Yoga every day at 7', { ...YOGA[1], day: 'today', repeat: 'daily' }]); assert.deepEqual(labels(await two.say(move('Move yoga to Thursday, on Friday I travel', { day: 'thu' }))), ['Yoga, today', 'Yoga, Fri 1 Jan', 'Leave it']);
  const three = await person(); await three.say(['Yoga every Monday and Wednesday at 7', YOGA[1]]); const was = three.days(); assert.ok(was.includes('01-13')); await three.say(move('Move yoga on the 13th to the 14th', { day: '2027-01-14' })); assert.deepEqual(three.days(), was.map((d) => (d === '01-13' ? '01-14' : d)));
});
test('what was named and not touched is said beside what was done, and Anila is not Anil', async () => {
  const { say, days } = await person(); await say(YOGA); await say(LUNCH); const t = await say(['No yoga tomorrow and cancel lunch with Asha', { do: 'drop', what: 'yoga', day: 'tomorrow' }, { do: 'drop', what: 'lunch with Asha', who: 'Asha' }]); assert.match(t.line!, /^Lunch with Asha is off\..*Yoga is not in your day Tue 29\.$/); assert.ok(!t.line!.includes('nothing')); assert.deepEqual([days(), days('Lunch with Asha')], [ALL, []]);
  const two = await person(); await two.say(['Lunch with Anil on Friday at 1', { ...LUNCH[1], what: 'lunch with Anil', who: 'Anil' }]); assert.ok((await two.say(['Cancel lunch with Anila', { do: 'drop', what: 'lunch with Anila', who: 'Anila' }])).question); assert.equal(two.days('Lunch with Anil').length, 1);
});
const roller = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('dice: cancelling never adds a day and never takes one that was not named, whatever the reader left out, and a tap keeps to its button', async () => {
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MO = ['January', 'February'], day = (n: number) => new Date(Date.UTC(2026, 11, 28) + n * 864e5).toISOString().slice(0, 10), two = (n: number) => String(n).padStart(2, '0'); let sure = 0, asked = 0, tapped = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const roll = roller(seed), pick = <T,>(xs: readonly T[]) => xs[Math.floor(roll() * xs.length)], { e, say, at } = await person(), daily = roll() < 0.25, wd = Math.floor(roll() * 7), last = roll() < 0.3 ? day(8 + Math.floor(roll() * 25)) : '';
    await say([`Yoga every ${daily ? 'day' : WD[wd]} at 7${last ? ' until then' : ''}`, { do: 'event', what: 'yoga', day: daily ? 'today' : WD[wd].slice(0, 3).toLowerCase(), time: '19:00', repeat: daily ? 'daily' : 'weekly', until: last }]);
    const n = Math.floor(roll() * 9), today = day(n); at(`${today}T${pick(['09:00', '21:30'])}`); const ds = () => e.ctx().s.between(today as `${number}-${number}-${number}`, '2027-03-31').filter((h) => h.act === 'do' && h.state === 'planned' && !!h.thing).map((h) => h.when.day as string), x = Math.floor(roll() * 7), ahead = (x - ((1 + n) % 7) + 7) % 7, on = day(n + (ahead || 7)), code = WD[x].slice(0, 3).toLowerCase(), m = pick(MO), mm = `2027-${two(MO.indexOf(m) + 1)}`, a = 10 + Math.floor(roll() * 8), b = a + 2 + Math.floor(roll() * 8), monday = day(n - (n % 7) + 7);
    if (roll() < 0.3 && ds().length > 2) await e.run({ do: 'move', id: e.ctx().s.between(today as never, '2027-03-31').filter((h) => h.act === 'do' && h.state === 'planned' && h.thing)[1].id, day: day(n + 3 + Math.floor(roll() * 40)) as never });
    const [words, act, named] = pick<[string, Record<string, string>, (d: string) => boolean]>([
      [`No yoga on ${WD[x]}`, { day: code }, (d) => d === on], [`Remove ${WD[x]}'s yoga from my calendar`, { day: code }, (d) => d === on], [`No yoga from ${WD[x]}`, { day: code }, (d) => d >= on], [`Remove yoga from ${WD[x]}`, { day: code }, (d) => d === on], [`No yoga next week`, { day: 'next-week' }, (d) => d >= monday && d < day(n - (n % 7) + 14)],
      [`No yoga in ${m}`, { day: mm }, (d) => d.startsWith(mm)], [`No yoga from ${m}`, { day: mm }, (d) => d >= `${mm}-01`], [`No yoga until ${b} ${m}`, { until: `${mm}-${two(b)}` }, (d) => d <= `${mm}-${two(b)}`], [`No yoga from ${a} to ${b} ${m}`, { day: `${mm}-${a}` }, (d) => d >= `${mm}-${a}` && d <= `${mm}-${two(b)}`], [`No yoga on ${a} ${m}, Amma comes from Pune`, { day: `${mm}-${a}` }, (d) => d === `${mm}-${a}`],
      [`No yoga today`, { day: 'today' }, (d) => d === today], [`Stop yoga`, {}, () => true], [`Cancel yoga`, {}, () => false],
    ]), full = roll() < 0.7, was = ds(), t = await say([words, { do: 'drop', what: 'yoga', ...(full ? act : {}) }]), now = ds(), tell = `life ${seed}, ${today}, ${daily ? 'daily' : WD[wd]}${last ? ` until ${last}` : ''}: ${words}${full ? '' : ' (time left out)'} -> ${t.line ?? t.question?.text}`, less = (xs: string[], ys: string[]) => { const r = [...xs]; for (const y of ys) { const i = r.indexOf(y); assert.ok(i >= 0, `${tell}: ${y} was not there before`); r.splice(i, 1); } return r; };
    const gone = less(was, now); assert.deepEqual(gone.filter((d) => !named(d)), [], `${tell}: taken and not named`);
    const nice = (d: string) => new RegExp(`(?<!\\d)${+d.slice(8)}(?!\\d)${d === today ? '|today|tonight' : ''}`), told = t.line ?? ''; if (!t.question && gone.length > 1) { assert.match(told, /First /, tell); assert.match(told.split('First ')[1], nice(gone[0]), `${tell}: the first is ${gone[0]}`); if (/last /.test(told)) assert.match(told.split('last ')[1], nice(gone.at(-1)!), `${tell}: the last is ${gone.at(-1)}`); else assert.match(told, /and all after it/, tell); }
    if (t.question) { asked++; assert.deepEqual(now, was, tell); const o = pick(t.question.options); await e.run({ do: 'choose', turn: t.id, key: o.key }); const off = less(was, ds()); tapped++; if (o.label === 'Leave it') assert.deepEqual(off, [], tell); else assert.ok(off.length, `${tell}: ${o.label} took nothing`); if (/^Only/.test(o.label)) { if (!o.label.includes('until')) assert.equal(off.length, 1, `${tell}: ${o.label} took ${off}`); else { assert.match(o.label.split(', until')[0], nice(off[0]), `${tell}: ${o.label} took ${off}`); assert.match(o.label.split(', until')[1], nice(off.at(-1)!), `${tell}: ${o.label} took ${off}`); } } }
    else { sure++; assert.deepEqual(gone, was.filter(named), `${tell}: named and still there`); if (!gone.length && was.length) assert.match(t.line ?? '', /not in your day/, tell); }
    e.stop();
  }
  assert.ok(sure > 150 && asked > 60 && tapped > 60, `${sure} sure, ${asked} asked`);
});
test('dice: a move takes one day away and brings one, and it is the one that was named', async () => {
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], day = (n: number) => new Date(Date.UTC(2026, 11, 28) + n * 864e5).toISOString().slice(0, 10); let sure = 0, asked = 0, stayed = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const roll = roller(seed + 9000), { e, say, at } = await person(), wd = Math.floor(roll() * 7), n = Math.floor(roll() * 9), today = day(n), dayIn = (x: number) => { const a = (x - ((1 + n) % 7) + 7) % 7; return day(n + (a || 7)); }; await say([`Yoga every ${WD[wd]} at 7`, { ...YOGA[1], day: WD[wd].slice(0, 3).toLowerCase() }]); at(`${today}T${roll() < 0.6 ? '09:00' : '21:30'}`);
    const ds = () => e.ctx().s.between(today as never, '2027-03-31').filter((h) => h.act === 'do' && h.state === 'planned' && !!h.thing).map((h) => h.when.day as string), was = ds(), from = roll() < 0.5 ? wd : Math.floor(roll() * 7), to = (from + 1 + Math.floor(roll() * 6)) % 7, named = roll() < 0.7, goal = dayIn(to), words = named ? `Move ${WD[from]}'s yoga to ${WD[to]}` : `Move yoga to ${WD[to]}${roll() < 0.5 ? `, on ${WD[from]} I travel` : ''}`;
    const t = await say(move(words, { day: WD[to].slice(0, 3).toLowerCase() })), tell = `life ${seed}, ${today}, ${WD[wd]}: ${words} -> ${t.line ?? t.question?.text} ${labels(t) ?? ''}`; if (t.question) { asked++; assert.deepEqual(ds(), was, tell); await e.run({ do: 'choose', turn: t.id, key: t.question.options[Math.floor(roll() * (t.question.options.length - 1))].key }); }
    const now = ds(), gone = was.filter((d) => !now.includes(d)), come = now.filter((d) => !was.includes(d)); assert.equal(now.length, was.length, tell);
    if (!t.question && /nothing/.test(t.line ?? '')) { stayed++; assert.deepEqual(now, was, tell); assert.ok(named && !was.includes(dayIn(from)), tell); } else { if (!t.question) sure++; assert.ok(gone.length <= 1 && come.length <= 1, tell); if (named && gone.length) assert.ok([dayIn(from), today].includes(gone[0]), `${tell}: ${gone}`); if (!t.question && come.length) assert.equal(come[0], goal, tell); }
    e.stop();
  }
  assert.ok(sure > 60 && asked > 30 && stayed > 30, `${sure} sure, ${asked} asked, ${stayed} not there`);
});
const DAILY: Said = ['Yoga every day at 7', { ...YOGA[1], day: 'today', repeat: 'daily' }];
test('a word for "from" counts in its own language and where it touches the day, and two days are joined only when nothing stands between them (the reader of step 9)', async () => {
  for (const [first, s, gone] of [
    [YOGA, no('Ab Wednesday ko yoga nahi hoga', { day: 'wed' }), ['12-30']], [YOGA, no('No, el miércoles se suspende el yoga', { day: 'wed' }), ['12-30']], [YOGA, no('Wednesday se pehle yoga nahi', { day: 'wed' }), []], [DAILY, no('Wednesday se pehle yoga nahi', { day: 'wed' }), ['12-28', '12-29']], [DAILY, no('No yoga before Wednesday', { day: 'wed' }), ['12-28', '12-29']],
    [DAILY, no('No yoga on 6 January, a dinner on 8 January', { day: '2027-01-06' }), ['01-06']], [DAILY, no('Cancel yoga on Wednesday to meet Amma Friday', { day: 'wed' }), ['12-30']], [DAILY, no('No yoga on 6 January. From the office I go home', { day: '2027-01-06' }), ['01-06']], [DAILY, no('El 6 de enero no hay yoga, a las 8 ceno, el 8 de enero sí', { day: '2027-01-06' }), ['01-06']],
    [DAILY, no('No yoga from 4 January to Wednesday 6 January', { day: '2027-01-04' }), ['01-04', '01-05', '01-06']], [DAILY, no('Sin yoga del 4 al 6 de enero', { day: '2027-01-04' }), ['01-04', '01-05', '01-06']], [DAILY, no('Kein Yoga vom 4. Januar bis zum 6. Januar', { day: '2027-01-04' }), ['01-04', '01-05', '01-06']], [DAILY, no('4 January se 6 January tak yoga nahi', { day: '2027-01-04' }), ['01-04', '01-05', '01-06']],
    [YOGA, no('Wednesday se yoga nahi', { day: 'wed' }), ALL], [YOGA, no('Kein Yoga ab Mittwoch', { day: 'wed' }), ALL], [YOGA, no('Niente yoga da gennaio', { day: '2027-01' }), ALL.slice(1)], [YOGA, no('Sem ioga a partir de janeiro', { day: '2027-01' }), ALL.slice(1)], [YOGA, no('No yoga until 10 January', {}), ['12-30', '01-06']], [YOGA, no('No yoga until 10 January', { day: '2027-01-10' }), ['12-30', '01-06']],
    [YOGA, no("I don't do yoga anymore", {}), ALL], [YOGA, no('Ya no más yoga', {}), ALL], [YOGA, no('योग बंद करो', {}), ALL], [YOGA, no('Stop yoga, my knee hurts', {}), ALL],
  ] as [Said, Said, string[]][]) { const { e, say, days } = await person(); await say(first); const was = days(), t = await say(s), now = days(), rest = [...was]; for (const d of now) rest.splice(rest.indexOf(d), 1); assert.deepEqual(rest, gone, `${s[0]} -> ${t.line ?? t.question?.text} ${labels(t) ?? ''}`); assert.equal(t.question, undefined, s[0]); e.stop(); }
  const one = await person(); await one.say(YOGA); assert.equal((await one.say(no('No yoga from 1 to 20 January', { day: '2027-01-01' }))).line, 'Yoga is off from Fri 1 Jan, until Wed 20 Jan. First Wed 6 Jan, last Wed 20 Jan.');
  const two = await person(); await two.say(YOGA); await two.say(move('Move yoga to Thursday, 6 people come', { day: 'thu' })); assert.deepEqual(two.days(), ['12-31', ...ALL.slice(1)]);
  const three = await person(); await three.say(DAILY); await three.say(LUNCH); const t = await three.say(['No yoga next week and cancel lunch with Asha', { do: 'drop', what: 'yoga', day: 'next-week' }, { do: 'drop', what: 'lunch with Asha', who: 'Asha' }]); assert.match(t.line!, /Yoga: First Mon 4 Jan, last Sun 10 Jan\./);
});
test('what turns a day into its opposite: all but that one, only what comes after it, the last one there is', async () => {
  for (const [s, gone, options] of [
    [no('Stop yoga after 13 January', { day: '2027-01-13' }), ALL.slice(3)], [no('Stop yoga after 13 January', { until: '2027-01-13' }), ALL.slice(3)], [no('13 January ke baad yoga nahi', { day: '2027-01-13' }), ALL.slice(3)], [no('Kein Yoga nach dem 13. Januar', { day: '2027-01-13' }), ALL.slice(3)],
    [no('Last yoga is on 13 January', { day: '2027-01-13' }), [], ['From Wed 20 Jan on', 'Leave it']], [no('End yoga on 13 January', { day: '2027-01-13' }), [], ['Only Wed 13 Jan', 'From Wed 20 Jan on', 'Leave it']], [no('Cancel all yoga except on 6 January', { day: '2027-01-06' }), []], [no('No yoga last night, and none on 6 January', { day: '2027-01-06' }), ['01-06']],
  ] as [Said, string[], string[]?][]) { const { e, say, days } = await person(); await say(YOGA); const t = await say(s), now = days(); assert.deepEqual(ALL.filter((d) => !now.includes(d)), gone, `${s[0]} -> ${t.line ?? t.question?.text}`); assert.deepEqual(labels(t), options, s[0]); e.stop(); }
  const one = await person(); await one.say(YOGA); await one.say(move("Move next week's yoga to Thursday", { day: 'next-thu' })); assert.deepEqual(one.days(), ['12-30', '01-07', ...ALL.slice(2)]);
});
test('"from" ends something for good only beside the thing itself, and only when nobody says for how long (the reader of 0a93774)', async () => {
  const ask = ['Only Wed 30', 'From Wed 30 on'], six = ['Only Wed 6 Jan', 'From Wed 6 Jan on'];
  for (const [s, options] of [
    [no('6 January se do hafte yoga nahi', { day: '2027-01-06' }), six], [no('Sin yoga desde el 6 de enero por dos semanas', { day: '2027-01-06' }), six], [no('Ab dem 6. Januar zwei Wochen kein Yoga', { day: '2027-01-06' }), six], [no('Pas de yoga à partir du 6 janvier pendant deux semaines', { day: '2027-01-06' }), six], [no('No yoga for two weeks from Wednesday', { day: 'wed' }), ask],
    [no('Wednesday se exam hai, yoga nahi', { day: 'wed' }), ask], [no('Wednesday se exam hai yoga nahi', { day: 'wed' }), ask], [no('Pas de yoga, dès mercredi je voyage', { day: 'wed' }), ask], [no('No yoga, exams from Wednesday', { day: 'wed' }), ask],
  ] as [Said, string[]][]) { const { e, say, days } = await person(); await say(YOGA); const t = await say(s); assert.equal(t.question?.options.length, 3, `${s[0]} -> ${t.line}`); assert.deepEqual(days(), ALL, s[0]); await e.run({ do: 'choose', turn: t.id, key: 'only0' }); assert.equal(days().length, ALL.length - 1, s[0]); assert.ok(!days().includes(options === six ? '01-06' : '12-30'), s[0]); if (/^(?:No|Wednesday)/.test(s[0])) for (const [i, o] of options.entries()) assert.ok(labels(t)![i] === o || !/^Only/.test(labels(t)![0]), `${s[0]}: ${labels(t)}`); e.stop(); }
  for (const s of [no('From January I will not do yoga', { day: '2027-01' }), no('Stop my yoga class from January', { day: '2027-01' }), no('Kein Yoga mehr ab Januar', { day: '2027-01' }), no('January se yoga band karo', { day: '2027-01' }), no('No more yoga for me from January', { day: '2027-01' })]) { const { e, say, days } = await person(); await say(YOGA); const t = await say(s); assert.equal(t.question, undefined, `${s[0]} ${labels(t)}`); assert.deepEqual(days(), ['12-30'], s[0]); e.stop(); }
});
test('a tap that says which of two is meant says nothing of its days: they are decided and said as if it had been named (the keeper, 7987781081)', async () => {
  const FRI: Said = ['Yoga every Friday at 7', { do: 'event', what: 'yoga', day: 'fri', time: '19:00', repeat: 'weekly' }], EARLY: Said = ['Yoga every Wednesday at 6 am', { do: 'event', what: 'yoga', day: 'wed', time: '06:00', repeat: 'weekly' }], F = ['01-01', '01-08', '01-15', '01-22', '01-29', '02-05'];
  const two = async (second: Said, s: Said) => { const p = await person(); await p.say(YOGA); await p.say(second); const was = p.days(), t = await p.say(s), tap = async (id: string, key: string) => { await p.e.run({ do: 'choose', turn: id, key }); return (await p.e.once('turn', { id }))!; }, gone = () => { const now = p.days(), rest = [...was]; for (const d of now) rest.splice(rest.indexOf(d), 1); return rest; }; return { ...p, t, tap, gone }; };
  // Two are called yoga and only one stands on that Wednesday: that one is meant, and it is said.
  const a = await two(FRI, no('No yoga on Wednesday', { day: 'wed' })); assert.equal(a.t.line, 'Yoga is off Wed 30.'); assert.deepEqual(a.gone(), ['12-30']);
  // None stands on that day: a tap takes none away.
  const b = await two(FRI, no('No yoga on Thursday', { day: 'thu' })); assert.deepEqual(b.t.question?.options.slice(0, 2).map((o) => o.label), ['Yoga, Wed 30', 'Yoga, Fri 1 Jan']); const b2 = await b.tap(b.t.id, 'o2'); assert.match(b2.line!, /not in your day Thu 31\. I changed nothing/); assert.deepEqual(b.gone(), []);
  // Nobody said which days: after the tap it is asked.
  const c = await two(FRI, no('Cancel yoga', {})), c2 = await c.tap(c.t.id, 'o2'); assert.deepEqual(labels(c2), ['Only Fri 1 Jan', 'From Fri 1 Jan on', 'Leave it']); assert.deepEqual(c.gone(), []); const c3 = await c.tap(c.t.id, 'only0'); assert.equal(c3.line, 'Yoga is off Fri 1 Jan.'); assert.deepEqual(c.gone(), ['01-01']);
  // All of it was said: the first of them is named.
  const d = await two(FRI, no('Stop yoga', {})), d2 = await d.tap(d.t.id, 'o2'); assert.equal(d2.line, 'Yoga is off. First Fri 1 Jan, and all after it.'); assert.deepEqual(d.gone(), F); await d.e.run({ do: 'undo', change: d2.change! }); assert.deepEqual(d.gone(), []);
  const m = await two(FRI, no('No yoga in January', { day: '2027-01' })), m2 = await m.tap(m.t.id, 'o2'); assert.equal(m2.line, 'Yoga is off January 2027. First Fri 1 Jan, last Fri 29 Jan.'); assert.deepEqual(m.gone(), F.slice(0, 5));
  // A move: which day of it goes is found in the words as before.
  const o = await two(EARLY, move('Move yoga on 6 January to Thursday 7 January', { day: '2027-01-07' })); assert.deepEqual(o.t.question?.options.slice(0, 2).map((x) => x.label).sort(), ['Yoga, Wed 30, 06:00', 'Yoga, Wed 30, 19:00']); await o.tap(o.t.id, 'o1'); assert.deepEqual([o.days().filter((x) => x === '01-06').length, o.days().filter((x) => x === '01-07').length, o.days().filter((x) => x === '12-30').length], [1, 1, 2]);
  for (const p of [a, b, c, d, m, o]) p.e.stop();
});
