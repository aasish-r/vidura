// What six invented people found with the real reader (#182): a detail that was dropped without a word (A1), and last night filed as tonight (A3).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { leftOutOf, putBack } from '../../assistant/src/left-out.ts'; import { createEngine } from '../src/host.ts';

type A = Record<string, string>; const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
/** The very first sentence of somebody, or one after others. */
async function say(said: string, acts: A[], at = '2026-12-28T10:00', before: string[] = []) {
  let now = Date.parse(`${at}:00+05:30`); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job) => (job === 'understand' ? { ok: true as const, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false as const, why: 'late' as const }) });
  await e.run({ do: 'connect', source: 'model', on: false }); for (const x of before) { await e.say(x); now += 60_000; } await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say(said); await e.idle();
  return { e, line: t.line ?? '', haps: [...e.store.haps()].filter((h) => h.act !== 'said' && !before.length) };
}
const BEFORE = ['Call the plumber tomorrow at 5 pm', 'Paid 100 for tea', 'Dentist on Friday at 4 pm'];

test('a number, an hour, a sum or a share that stands in no entry is said back, in the first sentence of all as well', async () => {
  for (const [said, acts, left] of [
    ['Sleeping till noon', [{ do: 'log', what: 'Sleeping' }], 'till noon'], ['Buy 6 eggs and 2 breads', [{ do: 'task', what: 'Buy eggs' }, { do: 'task', what: 'Buy breads' }], '6 eggs'], ['Meeting from 3 to 5 pm on Friday', [{ do: 'event', what: 'Meeting', day: 'fri', time: '15:00' }], '5 pm'],
    ['Lunch with Asha and 3 others on 5 January at half past one', [{ do: 'event', what: 'Lunch', who: 'Asha', day: '2027-01-05', time: '13:30' }], '3 others'], ['Kamau 60k, half paid', [{ do: 'receive', what: '', who: 'Kamau', amount: '60k' }], 'half paid'], ['Ran 5 km in 32 minutes', [{ do: 'log', what: 'Ran', amount: '5 km' }], '32 minutes'],
    ['I owe Kiran 500, will pay 200 on Friday', [{ do: 'borrow', who: 'Kiran', amount: '500' }, { do: 'task', what: 'Pay Kiran', day: 'fri' }], '200'],
  ] as [string, A[], string][]) for (const before of [[], BEFORE]) assert.ok((await say(said, acts, undefined, before)).line.includes(`I left out “${left}”`), `${said}: ${(await say(said, acts, undefined, before)).line}`);
  assert.match((await say('tanvi ne 200 liye the, aaj 150 wapas diye', [{ do: 'receive', what: 'wapas', who: 'Tanvi', amount: '150', day: 'today' }], undefined, BEFORE)).line, /“200” chhoot gaya/);
});
test('what is there, worked out or part of a longer number is not called left out', async () => {
  for (const [said, acts] of [
    ['I walk Tass at half past six every morning', [{ do: 'task', what: 'Walk Tass', time: '06:30', repeat: 'daily' }]], ['Pay rent 22,000 on the 5th', [{ do: 'task', what: 'Pay rent', amount: '22000', day: '2027-01-05' }]], ['Call the bank in two days at 3 pm', [{ do: 'task', what: 'Call the bank', day: '+2d', time: '15:00' }]],
    ['Dentist at quarter to 4 tomorrow', [{ do: 'event', what: 'Dentist', day: 'tomorrow', time: '15:45' }]], ['Finish the report, 3 hours, by Thursday', [{ do: 'task', what: 'Finish the report', until: 'thu' }]], ['aaj doodh 38 litre gaya, 62 ke bhaav se', [{ do: 'receive', what: 'doodh 38 litre', amount: '38 x 62', day: 'today' }]],
    ['char sau ki dawai li medical se', [{ do: 'spend', what: 'dawai', amount: 'char sau', day: 'today' }]], ['sadhe char sau ki dawai li medical se', [{ do: 'spend', what: 'dawai', amount: 'sadhe char sau', day: 'today' }]], ['Omkar paid the wifi 799, split 3 ways', [{ do: 'borrow', what: 'wifi', who: 'Omkar', amount: '799/3', day: 'today' }]], ['Lunch at half past one', [{ do: 'event', what: 'Lunch', day: 'today', time: '13:30' }]],
  ] as [string, A[]][]) assert.doesNotMatch((await say(said, acts, undefined, BEFORE)).line, /left out|chhoot/, said);
});
test('a count goes back into its entry, and an end without a beginning is named', async () => {
  for (const [said, what, amount] of [['Up six times in the night', 'Up in the night', ''], ['Up six times in the night', 'Up in the night', '1'], ['Me levanté 6 veces', 'Me levanté', '']] as const) { const { haps, line } = await say(said, [{ do: 'log', what, amount }]); assert.ok(haps.some((h) => h.text?.endsWith(', 6')), `${said}: ${haps.map((h) => h.text).join()}`); assert.doesNotMatch(line, /left out|dejado fuera/); }
assert.match((await say('Sleeping till noon', [{ do: 'event', what: 'Sleeping', day: 'today', until: '12:00' }])).line, /I left out “till noon”/);
});
test('Last night is the evening before, in seven languages, and never among what is still to come', async () => {
  for (const [said, act] of [
    ['anoche cené con Julio', { do: 'event', what: 'cena con Julio', day: 'today' }], ['anoche cené con Julio', { do: 'log', what: 'cené con Julio' }], ['had dinner with Julio last night', { do: 'event', what: 'Dinner with Julio', day: 'today' }], ['ontem à noite jantei com Ana', { do: 'log', what: 'jantei com Ana', day: 'today' }], ['gestern Abend mit Anna gegessen', { do: 'log', what: 'mit Anna gegessen', day: 'today' }],
    ["hier soir j'ai dîné avec Paul", { do: 'log', what: 'dîné avec Paul', day: 'today' }], ['ieri sera ho cenato con Ana', { do: 'log', what: 'cenato con Ana', day: 'today' }], ['kal raat Asha ke saath khana khaya', { do: 'log', what: 'Asha ke saath khana khaya', day: 'today' }], ['paid 400 for dinner last night', { do: 'spend', what: 'dinner', amount: '400', day: 'today' }],
  ] as [string, A][]) for (const at of ['2026-12-28T05:19', '2026-12-28T10:00']) assert.deepEqual((await say(said, [act], at)).haps.map((h) => [h.when.day, h.state]), [['2026-12-27', 'done']], `${said} at ${at}`);
});
test('what is still to be done about last night, sleep, and an hour after midnight stay where they are', async () => {
  const on = async (said: string, act: A) => (await say(said, [act])).haps.map((h) => h.when.day);
  assert.deepEqual(await on('Call Asha about last night', { do: 'event', what: 'Call Asha', day: 'today', time: '15:00' }), ['2026-12-28']); assert.deepEqual(await on('Wash the dishes from last night', { do: 'task', what: 'Wash the dishes', day: 'today' }), ['2026-12-28']); assert.deepEqual(await on('Finish what I began last night', { do: 'task', what: 'Finish what I began', day: 'today' }), ['2026-12-28']);
  assert.deepEqual(await on('anoche dormí 4 horas', { do: 'log', what: 'dormí', amount: '4 h', day: 'today' }), ['2026-12-28']); assert.deepEqual(await on('anoche trabajé hasta las 2', { do: 'log', what: 'trabajé', day: 'today', time: '02:00' }), ['2026-12-28']); assert.deepEqual(await on('kal raat Asha ke saath khana hai', { do: 'event', what: 'khana', who: 'Asha', day: 'tomorrow' }), ['2026-12-29']);
});
test('what was held back as a secret is neither quoted nor written by this, and what puts a figure right is not told of the old one', async () => {
for (const said of ['Wattle!77 for the club site', 'the blue sofa zero zero zero dos', 'my locker is 4 7 1 1']) { const { line } = await say(said, [{ do: 'remember', what: 'x' }]); assert.doesNotMatch(line, /Wattle|zero zero|4 7 1 1|left out/, `${said}: ${line}`); }
  assert.deepEqual(leftOutOf('for the club site it is ••• and 77', [{ do: 'remember', what: 'club site', when: {} }]), []); assert.deepEqual(leftOutOf('the number is 98765432', [{ do: 'remember', what: 'the number', when: {} }]), []);
  for (const do_ of ['remember', 'note'] as const) assert.deepEqual(putBack('the locker is 77', [{ do: do_, what: 'the locker', when: {} }]), [{ do: do_, what: 'the locker', when: {} }], 'no words go into a record');
  const { line } = await say('no, it was 250 and not 200', [{ do: 'correct', what: '', amount: '250' }], undefined, ['Paid 200 for the cab']); assert.doesNotMatch(line, /left out/);
});
