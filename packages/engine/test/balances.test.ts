// A balance is a reading and its date. An entry of today never makes an old reading a balance of today, on any page and in any answer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { type Rec, Store } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
const reads = (...acts: Act[]): Relay => async (job) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' };
/** A life with one account: read on `day`, and paid from since on the days of `spent`. */
function life(day: string | undefined, spent: string[] = ['2026-12-17'], relay: Relay = reads(A('choice', { what: 'a coat', amount: '20000', day: 'today' }))): Host {
  const e = createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)), zone: 'Asia/Kolkata', locale: 'en-IN', relay }), base = { by: 'me', via: 'said' as const }, me = e.ctx().w.me;
  const recs: Rec[] = [{ id: 'account', role: 'line', name: 'Salary account', ...base, line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'food', role: 'line', name: 'Food', ...base, line: { unit: 'INR', shape: 'sum', kind: 'spend' } }, { id: 'reads:model', role: 'service', name: 'model', ...base, state: 'open' },
    { id: 'pay', role: 'rhythm', name: 'Salary', ...base, rule: { freq: 'month', monthDay: 31, from: '2026-12-31' }, does: [{ thing: 'outside', kind: 'moves', n: -8_500_000, unit: 'INR' }, { thing: 'account', kind: 'moves', n: 8_500_000, unit: 'INR' }] }, { id: 'outside', role: 'line', name: 'Pay', ...base, line: { unit: 'INR', shape: 'sum', kind: 'income' } },
    ...(day ? [{ id: 'read1', act: 'reading' as const, ...base, state: 'done' as const, when: { day, start: `${day}T23:59` }, effects: [{ thing: 'account', kind: 'reads' as const, n: 5_000_000, unit: 'INR' }] }] : []),
    ...spent.map((d, i): Rec => ({ id: `lunch${i}`, act: 'do', ...base, state: 'done', text: 'Lunch', when: { day: d }, effects: [{ thing: 'account', kind: 'moves', n: -40_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 40_000, unit: 'INR' }] }))];
  e.change(() => e.store.commit(me, recs)); return e;
}
const page = (e: Host) => e.once('line', { id: 'account' });

test('a balance of August with a lunch of today is counted from August', async () => {
  const e = life('2026-08-31'), p = await page(e); assert.equal(p.text, '₹49,600, counted from the balance of 31 August.'); assert.equal(p.drawing!.said, 'From ₹50,000 on Thu 1 Oct to ₹49,600, counted from the balance of 31 August.');
});
test('a balance is said with the day it was read, and not with the day of the last entry', async () => {
  assert.equal((await page(life('2026-12-14', []))).text, '₹50,000, as of 14 December.'); assert.equal((await page(life('2026-12-17'))).text, '₹50,000, as of today.');
});
test('a choice that costs money: whether it is there is said from a fresh balance only, and what is not known is said', async () => {
  const cards = async (e: Host, price = '20,000') => { const t = await e.say(`Should I buy a coat for ${price}?`); assert.equal(t.state, 'choosing'); return t; };
  const old = await cards(life('2026-08-31')); assert.equal(old.futures![0].next, 'The last balance I have is of 31 August, so I do not know whether the money is there.'); assert.equal(old.futures![1].next, undefined);
  assert.equal((await cards(life(undefined))).futures![0].next, 'I know no balance, so I do not know whether the money is there.'); assert.equal((await cards(life('2026-12-15'))).futures![0].next, undefined);
  // An old balance neither says that the account runs dry nor names the day the money is there.
  const poor = reads(A('choice', { what: 'a coat', amount: '60000', day: 'today' })), dry = await cards(life('2026-08-31', ['2026-12-17'], poor), '60,000'); assert.ok(!dry.futures![0].costs.some((x) => /short/.test(x.text)), JSON.stringify(dry.futures![0].costs)); assert.equal(dry.another, undefined);
  const known = await cards(life('2026-12-15', ['2026-12-17'], poor), '60,000'); assert.match(JSON.stringify(known.futures![0].costs), /Salary account/); assert.equal(known.another, true);
});
test('an answer names the day of a balance and of a reading, and never says "today" for either', async () => {
  const ask = reads(A('ask_records', { what: 'salary account' })), t = await life('2026-08-31', ['2026-12-17'], ask).say('How much is in the salary account?'); assert.deepEqual(t.lists![0].rows.map((r) => [r.name, r.right]), [['Salary account, counted from the balance of 31 August', '₹49,600']]);
  const w = await demoEngine({ relay: reads(A('ask_records', { what: 'weight' })) }).say('What is my weight?'); assert.deepEqual(w.lists![0].rows.map((r) => [r.name, r.right]), [['Weight, read on Mon 14', '64.1 kg']]);
});
test('an investment is not picked, and what it would cost is still shown', async () => {
  const ask = async (text: string, what: string, amount: string, acts = [A('choice', { what, amount, day: 'tomorrow' })]) => { const sent: string[] = [], e = life('2026-12-15', ['2026-12-17'], async (job) => { sent.push(job); return job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; }), t = await e.say(text); return { t, sent, e }; };
  for (const acts of [undefined, [A('cannot', { what: 'invest' })]]) {
    const { t, sent } = await ask('Should I put 60,000 in Tarang tomorrow?', 'Tarang', '60,000', acts); assert.equal(t.state, 'choosing'); assert.equal(t.line, 'I do not pick investments. I can show what an amount would do to your goals.'); assert.match(JSON.stringify(t.futures![0].costs), /short/); assert.deepEqual(sent, ['understand'], 'no model words it as a choice');
  }
  const { t } = await ask('Should I buy the headphones from Tarang tomorrow for 2,000?', 'headphones', '2,000'); assert.equal(t.state, 'choosing'); assert.ok(!/invest/.test(JSON.stringify(t.line)));
});
test('a payment that cannot be read and names the account: nobody says that the money is there', async () => {
  const e = life('2026-12-14', []), me = e.ctx().w.me, next = async () => (await e.say('Should I buy a coat for 20,000?')).futures![0].next; assert.equal(await next(), undefined, 'with everything read the balance counts');
  // As another device would hand it over: past every rule of this one.
  const odd = { act: 'do', by: 'me', via: 'read', state: 'planned', text: 'Rent', when: { day: '2026-12-20' }, effects: [{ thing: 'account', kind: 'moves', n: 'a lot', unit: 'INR' }] }, { at } = new Store('zzzz', () => Date.parse('2026-12-17T11:12:00Z')).commit(me, [{ id: 'x', role: 'note', name: 'x', by: me, via: 'said' }]);
  e.change(() => { e.store.receive({ at, by: me, ops: Object.entries(odd).map(([f, v]) => ({ id: 'odd', f, v })) }); });
  assert.ok(e.store.aside().some((r) => r.id === 'odd'), 'it is set aside'); assert.match((await next())!, /do not know whether the money is there/);
});
