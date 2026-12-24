// A payment that comes again and is said again (#96, proposal 045). Counted twice, a salary makes a purchase fit that does not. Held against the records of two months, and not against the line alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, again } from '@vidura/assistant';
import { Engine as Phone } from '../../assistant/test/phone.ts';
import { createEngine } from '../src/host.ts';

// 22 December 2026 is a Tuesday.
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const rent = (amount: string, day = '2027-01-05', m: Partial<Act> = {}) => A('spend', { what: 'rent', amount, day, repeat: 'monthly', ...m }), RENT = 'Rent 20,000 every month on the 5th', FIRST: [string, Act] = [RENT, rent('20,000')];
const salary = (amount: string) => A('receive', { what: 'salary', amount, day: '2027-01-01', repeat: 'monthly' }), SALARY = 'Salary 90,000 on the 1st of every month';
function life() {
  let acts: Act[] | undefined; const t = { now: Date.parse('2026-12-22T10:00:00+05:30') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  const read = async (by?: Act[]) => { acts = by; await e.run({ do: 'connect', source: 'model', on: true }); }, turn = (id: string) => e.once('turn', { id });
  const say = async (words: string, ...by: Act[]) => { await read(by.length ? by : undefined); const r = await e.say(words); return turn(r.id); };
  const tap = async (id: string, label: string) => { const v = await turn(id), o = v.question?.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question?.options.map((x) => x.label)}: ${v.line}`); await e.run({ do: 'choose', turn: id, key: o.key }); return turn(id); };
  /** What is still to be paid or to come in, day by day. */
  const due = (from = '2026-12-22', to = '2027-02-28') => e.store.between(from, to).filter((h) => h.act === 'do' && h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')).map((h) => `${h.when.day} ${e.store.find(h.thing)?.name} ${Math.max(...h.effects.map((x) => x.n ?? 0)) / 100}`).sort();
  return { e, say, tap, due, read, turn, to: (x: string) => { t.now = Date.parse(`${x}:00+05:30`); } };
}
const ON5 = (n: number) => [`2027-01-05 Rent ${n}`, `2027-02-05 Rent ${n}`];

test('the same again writes nothing, and says what is on record', async () => {
  for (const [words, by] of [[RENT, rent('20,000')], ['The rent is 20,000 every month on the 5th', rent('20000', undefined, { what: 'the rent' })], ['Rent is 20,000 every month', rent('20000', '')]] as [string, Act][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say(words, by); assert.equal(t.line, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan.', words); assert.equal(t.question, undefined); assert.equal(t.change ?? '', ''); assert.deepEqual(l.due(), ON5(20_000), words);
  }
  const task = life(), pay = A('task', { what: 'pay rent', amount: '20000', day: '2027-01-05', repeat: 'monthly' }); for (let i = 0; i < 2; i++) await task.say('Pay rent 20000 every month on the 5th', pay); assert.deepEqual(task.due(), ['2027-01-05 Pay rent 20000', '2027-02-05 Pay rent 20000']);
  // What stands beside it in the sentence is filed all the same.
  const more = life(); await more.say(...FIRST); const m = await more.say(`${RENT}, and lunch 400`, rent('20,000'), A('spend', { what: 'lunch', amount: '400' })); assert.match(m.line!, /lunch.*Rent is on record already/i); assert.deepEqual(more.due(), ON5(20_000));
});
test('a salary that is said twice makes no sofa fit', async () => {
  const ask = async (twice: boolean) => { const l = life(); await l.say('my account has 10,000', A('log', { what: 'my account', amount: '10,000' })); await l.say(SALARY, salary('90,000')); if (twice) await l.say(SALARY, salary('90,000')); return (await l.say('Shall I buy a sofa for 1,50,000 on 3 January?', A('choice', { what: 'buy a sofa', amount: '1,50,000', day: '2027-01-03' }))).line; };
  const once = await ask(false); assert.match(once!, /runs ₹50,000 short/); assert.equal(await ask(true), once);
});
test('another sum is asked, and each button does what it says', async () => {
  for (const [label, then] of [['Instead of ₹20,000', ON5(22_000)], ['As well', [...ON5(20_000), ...ON5(22_000)].sort()], ['Leave it', ON5(20_000)]] as [string, string[]][]) {
    const l = life(); await l.say(...FIRST); const t = await l.say('Rent is now 22,000 every month on the 5th', rent('22,000'));
    assert.equal(t.question?.text, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan. Shall it be ₹22,000, every month, from Tue 5 Jan instead, or as well?', t.line); assert.deepEqual(t.question.options.map((o) => o.label), ['Instead of ₹20,000', 'As well', 'Leave it']); assert.deepEqual(l.due(), ON5(20_000), 'before the answer');
    await l.tap(t.id, label); assert.deepEqual(l.due(), then, label); await l.say('undo', A('undo')); if (label !== 'Leave it') assert.deepEqual(l.due(), ON5(20_000), `${label}, taken back`);
  }
  // One name that goes out and comes in, another currency, another person: nothing to ask.
  const l = life(); await l.say(...FIRST); for (const by of [A('receive', { ...rent('9000'), do: 'receive' }), rent('$300')]) { const t = await l.say(`Rent ${by.amount} every month on the 5th`, by); assert.equal(t.question, undefined, t.question?.text); }
  const two = life(), paid = (who: string, amount: string) => A('spend', { who, amount, day: '2027-01-03', repeat: 'monthly' }); await two.say('Paid Kiran 2000 every month on the 3rd', paid('Kiran', '2000')); assert.equal((await two.say('Paid Asha 2500 every month on the 3rd', paid('Asha', '2500'))).question, undefined); assert.match((await two.say('Paid Kiran 2500 every month on the 3rd', paid('Kiran', '2500'))).question!.text, /₹2,000.*₹2,500/);
});
test('it is asked in every language that is answered in', async () => {
  for (const [words, text, label] of [
    ['Kiraya ab har mahine 5 tareekh ko 22,000 hai', /^Rent pehle se darj hai: ₹20,000.*Uski jagah ₹22,000.*ya dono\?$/, '₹20,000 ki jagah'], ['El alquiler es ahora 22000 cada mes el día 5', /^Rent ya está anotado.*en su lugar, o también\?$/, 'En lugar de ₹20,000'], ['O aluguel agora é 22000 todo mês no dia 5', /^Rent já está anotado.*no lugar, ou também\?$/, 'No lugar de ₹20,000'],
    ['Le loyer est maintenant de 22000 chaque mois, le 5', /^Rent est déjà noté.*à la place, ou aussi \?$/, 'À la place de ₹20,000'], ['Die Miete ist jetzt 22000 jeden Monat am 5.', /^Rent steht schon da.*oder zusätzlich\?$/, 'Statt ₹20,000'], ["L'affitto adesso è 22000 ogni mese il 5", /^Rent è già annotato.*al suo posto, o anche\?$/, 'Invece di ₹20,000'],
  ] as [string, RegExp, string][]) { const l = life(); await l.say(...FIRST); const t = await l.say(words, rent('22000')); assert.match(t.question?.text ?? t.line!, text); assert.equal(t.question!.options[0].label, label); }
});
test('a day that nobody said stays as it is', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month now', rent('22,000', '')); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(l.due(), ON5(22_000));
  const milk = life(); await milk.say('Milk 300 every week on Monday', A('spend', { what: 'milk', amount: '300', day: '2026-12-28', repeat: 'weekly' })); const m = await milk.say('Milk is 350 every week', A('spend', { what: 'milk', amount: '350', repeat: 'weekly' })); await milk.tap(m.id, 'Instead of ₹300'); assert.deepEqual(milk.due('2026-12-22', '2027-01-08'), ['2026-12-28 Milk 350', '2027-01-04 Milk 350']);
  const other = life(); await other.say(...FIRST); const o = await other.say('Rent is 20,000 every month on the 10th', rent('20,000', '2027-01-10')); await other.tap(o.id, 'Instead of ₹20,000'); assert.deepEqual(other.due(), ['2027-01-10 Rent 20000', '2027-02-10 Rent 20000']);
});
test('a rise counts from its own day, and what was due before it stays as it was', async () => {
  const l = life(); await l.say(...FIRST); const t = await l.say('Rent is 22,000 every month from 5 March', rent('22,000', '2027-03-05')); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(l.due('2026-12-22', '2027-04-30'), [...ON5(20_000), '2027-03-05 Rent 22000', '2027-04-05 Rent 22000']);
  // January's was never marked. It was 20,000, and it is still open.
  const late = life(); await late.say(...FIRST); late.to('2027-01-20T10:00'); const x = await late.say('Rent is now 22,000 every month on the 5th', rent('22,000', '2027-02-05')); await late.tap(x.id, 'Instead of ₹20,000'); assert.deepEqual(late.due('2027-01-01', '2027-03-31'), ['2027-01-05 Rent 20000', '2027-02-05 Rent 22000', '2027-03-05 Rent 22000']);
});
test('two of one name are told apart, and one of them can be put right or stopped', async () => {
  const l = life(); await l.say(...FIRST); const w = await l.say('Rent 22,000 every month on the 5th', rent('22,000')); await l.tap(w.id, 'As well');
  const t = await l.say('Rent 25,000 every month on the 5th', rent('25,000')); assert.deepEqual(t.question?.options.map((o) => o.label), ['Instead of ₹20,000', 'Instead of ₹22,000', 'As well', 'Leave it']); await l.tap(t.id, 'Instead of ₹22,000'); assert.deepEqual(l.due(), [...ON5(20_000), ...ON5(25_000)].sort());
  const s = await l.say('Stop rent', A('drop', { what: 'rent' })), labels = s.question!.options.map((o) => o.label); assert.deepEqual(labels.slice(0, 2).sort(), ['Rent, Tue 5 Jan, ₹20,000', 'Rent, Tue 5 Jan, ₹25,000']); await l.tap(s.id, 'Rent, Tue 5 Jan, ₹20,000'); assert.deepEqual(l.due(), ON5(25_000));
});
test('a sentence that is read again files no payment beside the one on record: the first reading stands', async () => {
  const e = new Phone(), a = { change: '1', deeds: [{ do: 'spend' as const, what: 'rent', money: { minor: 2_000_000, currency: 'INR' }, when: { day: '2026-12-22' } }] }; e.answers = { understand: { acts: [rent('22,000')], unsure: 'none' } };
  const has = [{ id: 'r', name: 'Rent', money: { minor: 2_000_000, currency: 'INR' }, often: { months: 1, monthDay: 5 }, next: '2027-01-05' }];
  assert.equal(await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t'), pays: () => has }), null); assert.equal(e.live.length, 0);
  assert.equal((await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t2'), pays: () => [] }))?.state, 'done');
});
