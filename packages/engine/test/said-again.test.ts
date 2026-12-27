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
  /** The rent of 20,000 on the 5th, as it was written down before money rested (#142). */
  const old = () => { const by = e.ctx().w.me, own = { by, via: 'said' as const, made: '2026-12-01T09:00' }, unit = 'INR'; e.change(() => e.store.commit(by, [{ id: 'account', role: 'line', name: 'Account', ...own, line: { unit, shape: 'level', kind: 'account' } }, { id: 'rents', role: 'line', name: 'Rent', ...own, line: { unit, shape: 'sum', kind: 'spend' } }, { id: 'rent', role: 'rhythm', name: 'Rent', ...own, rule: { freq: 'month', monthDay: 5, from: '2027-01-05' }, does: [{ thing: 'account', kind: 'moves', n: -2_000_000, unit }, { thing: 'rents', kind: 'moves', n: 2_000_000, unit }] }])); };
  return { e, old, say, tap, due, read, turn, to: (x: string) => { t.now = Date.parse(`${x}:00+05:30`); } };
}
const ON5 = (n: number) => [`2027-01-05 Rent ${n}`, `2027-02-05 Rent ${n}`];

test('the same again writes nothing, and says what is on record', async () => {
  for (const [words, by] of [[RENT, rent('20,000')], ['The rent is 20,000 every month on the 5th', rent('20000', undefined, { what: 'the rent' })], ['Rent is 20,000 every month', rent('20000', '')]] as [string, Act][]) {
    const l = life(); l.old(); const t = await l.say(words, by); assert.equal(t.line, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan.', words); assert.equal(t.question, undefined); assert.equal(t.change ?? '', ''); assert.deepEqual(l.due(), ON5(20_000), words);
  }
  // What stands beside it in the sentence is filed all the same.
  const more = life(); more.old(); await more.say('Call the bank', A('task', { what: 'call the bank' })); const m = await more.say(`${RENT}, and lunch 400`, rent('20,000'), A('spend', { what: 'lunch', amount: '400' })); assert.match(m.line!, /^Kept as a note: .*lunch 400.*Rent is on record already/i); assert.deepEqual(more.due(), ON5(20_000));
});
test('another sum is asked, and each button does what it says', async () => {
  for (const [label, then] of [['Instead of ₹20,000', ON5(22_000)], ['As well', ON5(20_000)], ['Leave it', ON5(20_000)]] as [string, string[]][]) {
    const l = life(); l.old(); const t = await l.say('Rent is now 22,000 every month on the 5th', rent('22,000'));
    assert.equal(t.question?.text, 'Rent is on record already: ₹20,000, every month, from Tue 5 Jan. Shall it be ₹22,000, every month, from Tue 5 Jan instead, or as well?', t.line); assert.deepEqual(t.question.options.map((o) => o.label), ['Instead of ₹20,000', 'As well', 'Leave it']); assert.deepEqual(l.due(), ON5(20_000), 'before the answer');
    await l.tap(t.id, label); assert.deepEqual(l.due(), then, label); assert.equal(l.e.store.things('rhythm').some((r) => r.name === 'Rent, ₹22,000' && !r.does && r.state !== 'dropped'), label === 'As well', 'a second one is something to do, with the sum in its words'); await l.say('undo', A('undo')); if (label !== 'Leave it') assert.deepEqual(l.due(), ON5(20_000), `${label}, taken back`);
  }
  // One name that goes out and comes in, another currency, another person: nothing to ask.
  const l = life(); l.old(); for (const by of [A('receive', { ...rent('9000'), do: 'receive' }), rent('€300')]) { const t = await l.say(`Rent ${by.amount} every month on the 5th`, by); assert.equal(t.question, undefined, t.question?.text); }
});
test('it is asked in every language that is answered in', async () => {
  for (const [words, text, label] of [
    ['Kiraya ab har mahine 5 tareekh ko 22,000 hai', /^Rent pehle se darj hai: ₹20,000.*Uski jagah ₹22,000.*ya dono\?$/, '₹20,000 ki jagah'], ['El alquiler es ahora 22000 cada mes el día 5', /^Rent ya está anotado.*en su lugar, o también\?$/, 'En lugar de ₹20,000'], ['O aluguel agora é 22000 todo mês no dia 5', /^Rent já está anotado.*no lugar, ou também\?$/, 'No lugar de ₹20,000'],
    ['Le loyer est maintenant de 22000 chaque mois, le 5', /^Rent est déjà noté.*à la place, ou aussi \?$/, 'À la place de ₹20,000'], ['Die Miete ist jetzt 22000 jeden Monat am 5.', /^Rent steht schon da.*oder zusätzlich\?$/, 'Statt ₹20,000'], ["L'affitto adesso è 22000 ogni mese il 5", /^Rent è già annotato.*al suo posto, o anche\?$/, 'Invece di ₹20,000'],
  ] as [string, RegExp, string][]) { const l = life(); l.old(); const t = await l.say(words, rent('22000')); assert.match(t.question?.text ?? t.line!, text); assert.equal(t.question!.options[0].label, label); }
});
test('a rise counts from its own day, and what was due before it stays as it was', async () => {
  const l = life(); l.old(); const t = await l.say('Rent is 22,000 every month from 5 March', rent('22,000', '2027-03-05')); await l.tap(t.id, 'Instead of ₹20,000'); assert.deepEqual(l.due('2026-12-22', '2027-04-30'), [...ON5(20_000), '2027-03-05 Rent 22000', '2027-04-05 Rent 22000']);
  // January's was never marked. It was 20,000, and it is still open.
  const late = life(); late.old(); late.to('2027-01-20T10:00'); const x = await late.say('Rent is now 22,000 every month on the 5th', rent('22,000', '2027-02-05')); await late.tap(x.id, 'Instead of ₹20,000'); assert.deepEqual(late.due('2027-01-01', '2027-03-31'), ['2027-01-05 Rent 20000', '2027-02-05 Rent 22000', '2027-03-05 Rent 22000']);
});
test('a sentence that is read again files no payment beside the one on record: the first reading stands', async () => {
  const e = new Phone(), a = { change: '1', deeds: [{ do: 'spend' as const, what: 'rent', money: { minor: 2_000_000, currency: 'INR' }, when: { day: '2026-12-22' } }] }; e.answers = { understand: { acts: [rent('22,000')], unsure: 'none' } };
  const has = [{ id: 'r', name: 'Rent', money: { minor: 2_000_000, currency: 'INR' }, often: { months: 1, monthDay: 5 }, next: '2027-01-05', first: '2027-01-05' }];
  assert.equal(await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t'), pays: () => has }), null); assert.equal(e.live.length, 0);
  assert.equal((await again('Rent 22,000 every month on the 5th', a, { ...e.hands('t2'), pays: () => [] }))?.state, 'done');
});
// ---- What an independent reader found
const every = (what: string, amount: string, day: string, repeat: string) => A('spend', { what, amount, day, repeat: repeat as Act['repeat'] }), INS = 'Insurance 12,000 every year on 15 February', only = (l: ReturnType<typeof life>, name: string, from = '2026-12-22', to = '2028-02-28') => l.due(from, to).filter((x) => x.includes(name));
