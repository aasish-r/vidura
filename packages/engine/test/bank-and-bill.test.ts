// What the bank tells of and the records know already: a bill, a debt, a payment abroad (deep look, 1 January 2027). Each is counted once, and none is lost. Invented people, shops and mails.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Happening, type Rec, spending, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, cardPdf, mail, ME, playGmail, type Tx } from '@vidura/money/fixtures';
import type { Fact } from '../src/phone.ts';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12), moves = (from: string, to: string, n: number, unit = 'INR') => [{ thing: from, kind: 'moves', n: -n, unit }, { thing: to, kind: 'moves', n, unit }];
const RENT = (day: number) => ({ id: 'flat', role: 'rhythm', name: 'Flat rent', rule: { freq: 'month', monthDay: day, from: '2026-12-01' }, does: moves('account', 'bills', 2_000_000) });
/** Her life, with these records in it, and what came to her spending since. */
async function life(...more: object[]) {
  const records = meera(), ai = mind(), put = (...rs: object[]) => records.commit('meera', rs.map((r) => ({ by: 'meera', via: 'said', ...r }) as Rec)); put({ ...records.thing('account'), ends: ['1234'] }, ...more);
  const e = createEngine({ records, sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, papers: { thread: () => 'here' }, relay: ai.relay });
  await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'connect', source: 'mail', on: true }); const all = () => spending(e.store, '2026-12-01', '2026-12-31'), was = all().total ?? 0;
  return { e, ai, spent: () => ((all().total ?? 0) - was) / 100, other: () => [...all().other], got: (id: string) => e.store.get(id) as Happening, by: (text: string) => [...e.store.haps()].filter((h) => h.text === text),
    rows: async (line?: string) => (await e.once('entries', { month: '2026-12', ...(line ? { line } : {}) })).groups.flatMap((g) => g.rows),
    async paper(txs: Tx[]) { let d = await e.run({ do: 'file', name: 'a.pdf', type: 'application/pdf', bytes: accountPdf({ opening: 90_000_000, ends: '1234', from: '2026-12-15', to: '2026-12-16', txs }) }); for (let i = 0; i < 4 && d.asks; i++) d = await e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option: d.asks.options[0].key }); assert.ok(d.change, d.line); },
    async mails(...texts: string[]) { const { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: texts.map((t) => mail('hdfc', t)) }); return e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {}))!, from: NOW } }); } };
}
type Life = Awaited<ReturnType<typeof life>>;
let ref = 600_000_000_300; const debit = (n: string, who: string, day = '16-12-26') => `Rs.${n} has been debited from account **1234 to VPA rk@okbank ${who} on ${day}. Your UPI transaction reference number is ${++ref}.`;
const shop = (n: string, at: string) => `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${at} on 16 Dec, 2026 at 20:10:00.`, LANDLORD = () => debit('20000.00', 'RAMESH KUMAR');
const TURN = 'flat@2026-12-17', once = (l: Life) => { const h = l.got(TURN), [b, ...more] = l.by('Ramesh Kumar'); assert.deepEqual([h.state, h.slot ?? h.when.day, h.effects, more.length, b.when.day, b.effects.filter((x) => x.kind === 'moves').map((x) => `${x.thing} ${x.n}`)], ['done', '2026-12-17', [], 0, '2026-12-16', ['account -2000000', 'bills 2000000']]); assert.equal(l.spent(), 20_000); };

test('a bill that the bank told of under another name is one payment: ticked, said with its sum, or said without', async () => {
  for (const how of ['tick', 'sum', 'bare'] as const) {
    const l = await life(RENT(17)); await l.mails(LANDLORD()); assert.equal(l.spent(), 20_000); const act: Says = how === 'sum' ? { do: 'spend', what: 'flat rent', sum: '20000' } : { do: 'done', of: 'Flat rent' };
    const d = how === 'tick' ? await l.e.run({ do: 'tick', id: TURN, done: true }) : await l.ai.say(l.e, how === 'sum' ? 'Paid the flat rent 20000' : 'Paid the flat rent', [act]); once(l); assert.match(d.line ?? '', /The bank has it already, with ₹20,000/, how);
    const on = (await l.rows()).filter((r) => /rent|ramesh/i.test(r.name)); assert.deepEqual(on.map((r) => [r.name, r.note]), [['Ramesh Kumar', 'Bills']], how);
    await l.e.run({ do: 'undo', change: d.change! }); assert.equal(l.got(TURN)?.state ?? 'planned', 'planned'); assert.equal(l.by('Ramesh Kumar').length, 1); assert.equal(l.spent(), 20_000, 'one Undo, and both stand as they did');
  }
});
test('the tick is taken off again: the bill is open, and the bank\'s payment is there. The mail is not filed a second time', async () => {
  const l = await life(RENT(17)), m = LANDLORD(); await l.mails(m); await l.e.run({ do: 'tick', id: TURN, done: true }); await l.mails(m); await l.e.run({ do: 'tick', id: TURN, done: false });
  assert.equal(l.got(TURN).state, 'planned'); assert.deepEqual(l.got(TURN).effects.map((x) => x.n), [-2_000_000, 2_000_000]); assert.deepEqual(l.by('Ramesh Kumar').map((h) => h.from!.length), [2], 'with what the bank told since'); assert.equal(l.spent(), 20_000); await l.e.run({ do: 'tick', id: TURN, done: true }); assert.equal(l.spent(), 20_000); assert.equal(l.got(TURN).state, 'done'); await l.mails(m); assert.equal(l.spent(), 20_000); assert.equal(l.by('Ramesh Kumar').length, 1);
});
test('the button on a reminder of the bill does the same as the tick', async () => {
  const l = await life(RENT(17)); await l.mails(LANDLORD()); assert.deepEqual(await l.e.take([{ source: 'reminder', kind: 'answered', id: 'f1', at: NOW, body: { entry: 'x', about: TURN, button: 'done' } } as Fact], async () => null), ['f1']); once(l);
});
test('what is no such payment stays its own: another sum, another week, one that was sorted, and cash', async () => {
  for (const [name, text] of [['another sum', debit('19500.00', 'RAMESH KUMAR')], ['another week', debit('20000.00', 'RAMESH KUMAR', '09-12-26')], ['a shop that is known', shop('20000.00', 'SWIGGY')]] as const) { const l = await life(RENT(17)); await l.mails(text); const was = l.spent(); await l.e.run({ do: 'tick', id: TURN, done: true }); assert.equal(l.spent(), was + 20_000, name); }
  const l = await life(RENT(17)); await l.mails(LANDLORD()); const d = await l.ai.say(l.e, 'Paid the flat rent 20000 in cash', [{ do: 'spend', what: 'flat rent', sum: '20000' }]); assert.equal(l.spent(), 40_000); await l.e.run({ do: 'undo', change: d.change! }); await l.ai.say(l.e, 'Paid the flat rent in cash', [{ do: 'done', of: 'Flat rent' }]); assert.equal(l.spent(), 40_000);
});

test('a payment in another currency stands among the entries in its own, and beside the total', async () => {
  const l = await life(); await l.mails('USD 120.00 was spent on your HDFC Bank Credit Card ending 4321 at SAMPLE CLOUD on 16 Dec, 2026 at 20:10:00.'); assert.equal(l.spent(), 0); assert.deepEqual(l.other(), [['USD', 12_000]]);
  assert.match((await l.rows()).find((r) => r.name === 'Sample Cloud')?.right ?? '', /^\$120$/); assert.match((await l.rows('card')).find((r) => r.name === 'Sample Cloud')?.right ?? '', /\$120$/, 'and on the page of the card'); assert.match((await l.e.once('entries', { month: '2026-12' })).foot ?? '', /\$120/);
  await l.ai.say(l.e, 'Paid 120 for tea', [{ do: 'spend', what: 'Tea', sum: '120' }]); assert.equal(l.spent(), 120, '120 rupees are no 120 dollars'); assert.deepEqual(l.other(), [['USD', 12_000]]);
});
test('the statement then says what it cost here: the dollars go, and what it was for stays', async () => {
  for (const words of ['SAMPLE CLOUD USD 120.00', 'SAMPLE CLOUD']) {
    const l = await life(); await l.mails('USD 120.00 was spent on your HDFC Bank Credit Card ending 4321 at SAMPLE CLOUD on 16 Dec, 2026 at 20:10:00.'); const id = l.by('Sample Cloud')[0].id; await l.e.run({ do: 'edit', id, set: { into: 'outings' } });
    let d = await l.e.run({ do: 'file', name: 'card.pdf', type: 'application/pdf', bytes: cardPdf({ previous: 0, ends: '4321', from: '2026-11-18', to: '2026-12-17', by: '2027-01-05', txs: [{ day: '2026-12-17', n: -1_105_500, words }] }) }); for (let i = 0; i < 3 && d.asks; i++) d = await l.e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option: d.asks.options[0].key });
    const all = l.by('Sample Cloud'); assert.equal(all.length, 1, words); assert.deepEqual(l.other(), [], words); assert.equal(l.spent(), 11_055); assert.ok(all[0].effects.every((x) => x.unit === 'INR'));
  }
});

test('a bill that is late and still open is not free money, and an income that did not come is not there', async () => {
  const free = async (...more: object[]) => Number(/₹([\d,]+)/.exec((await (await life({ id: 'read', act: 'reading', state: 'done', when: { day: '2026-12-15', start: '2026-12-15T23:59' }, effects: [{ thing: 'account', kind: 'reads', n: 30_000_000, unit: 'INR' }] }, ...more)).e.once('haveOwe', {})).free?.text ?? '')?.[1].replaceAll(',', ''));
  const plan = (day: string, effects: object[]) => ({ id: 'plan', act: 'do', state: 'planned', text: 'Something', when: { day }, effects }), bare = await free();
  for (const day of ['2026-12-16', '2026-12-17', '2026-12-18']) assert.equal(await free(plan(day, moves('account', 'bills', 20_000_000))), bare - 200_000, day); assert.equal(await free(plan('2026-12-16', moves('money-in', 'account', 20_000_000))), bare); assert.equal(await free(plan('2026-12-14', moves('account', 'bills', 20_000_000))), bare, 'before the balance was read');
  // The bank told of a payment since under another name: it may be this bill, and it has left the balance already.
  const l = await life({ id: 'read', act: 'reading', state: 'done', when: { day: '2026-12-15', start: '2026-12-15T23:59' }, effects: [{ thing: 'account', kind: 'reads', n: 30_000_000, unit: 'INR' }] }, RENT(16)), look = async () => (await l.e.once('haveOwe', {})).free?.text;
  await l.mails(LANDLORD()); const was = await look(); assert.ok(was); await l.e.run({ do: 'tick', id: 'flat@2026-12-16', done: true }); assert.equal(await look(), was);
});

const OWED = { id: 'owed:arjun', role: 'line', name: 'Arjun owes me', about: 'arjun', line: { unit: 'INR', shape: 'level', kind: 'loan', start: 0 } } as unknown as Thing, dinner = (day = '2026-12-10') => ({ id: 'dinner', act: 'do', state: 'done', text: 'Dinner', when: { day }, effects: moves('owed:arjun', 'food', 70_000) });
test('a debt that is paid back, as the bank tells it: it is gone, and nothing is spent a second time', async () => {
  const owes = async (l: Life) => (await l.e.once('haveOwe', {})).owe.find((x) => /Arjun/.test(x.name))?.right;
  const l = await life(OWED, dinner()); assert.equal(await owes(l), '₹700'); await l.mails(debit('700.00', 'ARJUN')); assert.equal(l.spent(), 0); assert.equal(await owes(l), undefined); assert.equal((await l.rows()).find((r) => r.name === 'Arjun')?.note, 'Paid back');
  await l.ai.say(l.e, 'Paid Arjun back 700 for the dinner', [{ do: 'spend', what: 'dinner', sum: '700', who: 'Arjun', kind: 'back' }]); assert.equal(l.spent(), 0, 'and said after the mail it is the same'); assert.equal(await owes(l), undefined);
  const part = await life(OWED, dinner()); await part.mails(debit('300.00', 'ARJUN')); assert.equal(part.spent(), 0); assert.equal(await owes(part), '₹400');
  // More than was owed, before it was owed, a shop of that name, and two people who go by it: nobody knows, so it waits to be sorted like any other.
  for (const [name, text, ...more] of [['more', debit('900.00', 'ARJUN'), dinner()], ['before', debit('700.00', 'ARJUN', '08-12-26'), dinner()], ['a shop', debit('300.00', 'ARJUN STORES'), dinner()], ['two', debit('700.00', 'ARJUN'), dinner(), { id: 'other', role: 'person', name: 'Arjun Sample' }]] as const) { const x = await life(OWED, ...more); await x.mails(text); assert.equal(await owes(x), '₹700', name); assert.ok(x.spent() > 0, name); }
});

test('a card bill is no deposit and no dinner, whatever its sum: the kind that the bank names is looked at', async () => {
  const BILL = 'Rs.5000.00 has been debited from account **1234 towards HDFC Bank Credit Card ending 4321 on 16-12-26. Your UPI transaction reference number is 600000000901.', hap = (effects: object[], text: string) => ({ id: 'had', act: 'do', state: 'done', text, when: { day: '2026-12-16' }, effects, from: [{ id: 'words', as: 'said', n: 500_000, unit: 'INR' }] }), told = (l: Life) => !!l.got('had').from?.some((x) => x.as === 'bank mail');
  for (const [name, to, same] of [['Gold deposit', 'fund', false], ['Groceries', 'food', false], ['The bank thing', 'bills', true], ['Something', 'unsorted', true]] as const) { const l = await life(hap(moves('account', to, 500_000), name)); await l.mails(BILL); assert.equal(told(l), same, name); }
  const l = await life(); await l.mails(BILL); await l.ai.say(l.e, 'Paid 5000 for groceries yesterday', [{ do: 'spend', what: 'groceries', sum: '5000', day: '2026-12-16' }]); assert.equal(l.spent(), 5_000, 'nor when the bank was first'); assert.equal([...l.e.store.haps()].filter((h) => h.from?.some((x) => x.as === 'bank mail')).length, 1);
});

test('an Undo after the bank told once more, by a mail or a statement: the bill is open, and the payment stands once', async () => {
  for (const how of ['tick', 'sum', 'bare'] as const) for (const again of ['mail', 'statement'] as const) {
    const l = await life(RENT(17)), m = debit('20000.00', 'RAMESH KUMAR'); await l.mails(m); const d = how === 'tick' ? await l.e.run({ do: 'tick', id: TURN, done: true }) : await l.ai.say(l.e, `Paid the flat rent, ${how}`, [how === 'sum' ? { do: 'spend', what: 'flat rent', sum: '20000' } : { do: 'done', of: 'Flat rent' }]);
    if (again === 'mail') await l.mails(m); else await l.paper([{ day: '2026-12-16', n: -2_000_000, words: `UPI/DR/${ref}/RAMESH KUMAR/OKBK/rk` }]); assert.equal(l.spent(), 20_000); await l.e.run({ do: 'undo', change: d.change! });
    assert.equal(l.spent(), 20_000, `${how}, ${again}`); assert.equal(l.got(TURN)?.state ?? 'planned', 'planned'); assert.equal(l.by('Ramesh Kumar').length, 1); await l.e.run({ do: 'tick', id: TURN, done: true }); assert.equal(l.spent(), 20_000, 'and ticked once more');
  }
});
test('a payment that they gave a name is no other bill', async () => {
  const l = await life(RENT(17)); await l.mails(LANDLORD()); await l.e.run({ do: 'edit', id: l.by('Ramesh Kumar')[0].id, set: { text: 'Deposit for the new flat' } }); await l.e.run({ do: 'tick', id: TURN, done: true }); assert.equal(l.by('Deposit for the new flat').length, 1); assert.equal(l.spent(), 40_000);
});
test('dollars that the bank told of and that are then said stand once, and dollars in cash beside them', async () => {
  for (const [words, all] of [['Paid 20 dollars for the cloud', 2_000], ['Paid 20 dollars in cash for a taxi', 4_000]] as const) { const l = await life(); await l.mails('USD 20.00 was spent on your HDFC Bank Credit Card ending 4321 at SAMPLE CLOUD on 16 Dec, 2026 at 20:10:00.'); await l.ai.say(l.e, words, [{ do: 'spend', what: 'something', sum: '20', currency: 'USD' }]); assert.deepEqual(l.other(), [['USD', all]], words); }
});

// Two bills of one sum, Rent and Room, two landlords and a dinner. What should stand is counted beside the engine: everything that the bank told, once, and each bill or sentence that no payment of the bank's stands for.
test('after any order of mail, statement, tick, sentence, Undo and untick the month is what the bank told and what only was said', async () => {
  const ROOM = { id: 'room', role: 'rhythm', name: 'Room rent', rule: { freq: 'month', monthDay: 17, from: '2026-12-01' }, does: moves('account', 'bills', 2_000_000) }, turns = { flat: TURN, room: 'room@2026-12-17' } as const, title = { flat: 'Flat rent', room: 'Room rent' } as const;
  const step = fc.oneof({ weight: 2, arbitrary: fc.record({ do: fc.constantFrom('mail', 'statement'), which: fc.constantFrom(0, 1) }) }, { weight: 3, arbitrary: fc.record({ do: fc.constantFrom('tick', 'untick', 'sum', 'bare'), which: fc.constantFrom('flat', 'room') }) }, { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('undo', 'dinner') }) });
  const play = async (steps: { do: string; which?: 0 | 1 | 'flat' | 'room' }[]): Promise<void> => {
    const l = await life(RENT(17), ROOM), refs = [700_000_000_001, 700_000_000_002], who = ['RAMESH KUMAR', 'SAMPLE HOUSING'], changes: { at: string; of: string }[] = [], bank = new Set<number>(); let paperNo = 0, meals = 0;
    const open = (x: 'flat' | 'room') => l.got(turns[x])?.state !== 'done', done = (at?: string, of = '') => { if (at) changes.push({ at, of }); };
    for (const s of steps) {
      if (s.do === 'mail') { const i = s.which as 0 | 1; await l.mails(`Rs.20000.00 has been debited from account **1234 to VPA a@okbank ${who[i]} on 16-12-26. Your UPI transaction reference number is ${refs[i]}.`); bank.add(i); }
      else if (s.do === 'statement') { const i = s.which as 0 | 1; paperNo++; await l.paper([{ day: '2026-12-16', n: -2_000_000, words: `UPI/DR/${refs[i]}/${who[i]}/OKBK/a` }, { day: '2026-12-15', n: -100 * paperNo, words: 'SMS CHRG' }]); bank.add(i); }
      else if (s.do === 'undo') { const c = changes.pop(); if (!c) continue; await l.e.run({ do: 'undo', change: c.at }); if (c.of === 'dinner') meals--; }
      else if (s.do === 'dinner') { const t = await l.ai.say(l.e, `Paid 600 for dinner ${meals}`, [{ do: 'spend', what: 'dinner', sum: '600' }]); done(t.change, 'dinner'); meals++; }
      else { const x = s.which as 'flat' | 'room'; if (s.do === 'untick') { if (!open(x)) await l.e.run({ do: 'tick', id: turns[x], done: false }); changes.length = 0; continue; } if (!open(x)) continue;
        done(s.do === 'tick' ? (await l.e.run({ do: 'tick', id: turns[x], done: true })).change : (await l.ai.say(l.e, `Paid the ${title[x]} ${s.do}`, [s.do === 'sum' ? { do: 'spend', what: title[x], sum: '20000' } : { do: 'done', of: title[x] }])).change); }
      // A bill that no payment of the bank's stands for moves the money itself.
      const bills = (['flat', 'room'] as const).filter((x) => !open(x)), own = bills.filter((x) => !l.got(turns[x]).from?.some((f) => f.at !== undefined) && l.got(turns[x]).effects.length), fees = paperNo * (paperNo + 1) / 2, all = l.spent() - fees - meals * 600;
      assert.ok(all >= Math.max(bank.size, bills.length) * 20_000, `two bills need two payments: ${JSON.stringify(steps)} at ${s.do}`);
      assert.equal(all, (bank.size + own.length) * 20_000, `${JSON.stringify(steps)} at ${s.do}`);
    }
  };
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 2, maxLength: 9 }), play), { numRuns: 60 });
});
