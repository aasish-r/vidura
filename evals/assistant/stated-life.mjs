// One full week of an invented person, for sentences that state something and ask nothing (stated.jsonl). Wednesday 13 January 2027, 13:10.
import { MEMORY, addDays, Store, wall } from '../../packages/core/src/index.ts';
import { at, H, pay, reads, restart, rs, T } from '../../packages/core/src/make.ts';
import { agreed, demoEngine } from '../../packages/engine/src/demo.ts';

const J = (n) => `2027-01-${String(n).padStart(2, '0')}`, TODAY = J(13);
export const MOMENT = Date.parse(`${TODAY}T13:10:00+05:30`);
function records() {
  restart(); let t = Date.parse(`${J(12)}T10:00:00+05:30`); const s = new Store('stated', () => t++), put = (...r) => s.commit('meera', r), work = { tagWords: ['Work'], state: 'open' }, days = (...on) => ({ freq: 'week', on, from: '2026-10-01' });
  put(
    T('meera', 'person', 'Meera'), T('arjun', 'person', 'Arjun', { text: 'husband' }), T('amma', 'person', 'Amma', { text: 'mother' }), T('asha', 'person', 'Asha', { text: 'a close friend' }), T('kiran', 'person', 'Kiran', { text: 'a client' }), T('divya', 'person', 'Divya', { text: 'daughter' }),
    T('family', 'group', 'The family', { members: ['meera', 'arjun', 'divya', 'amma'] }),
    // goals, and the lines that serve them
    T('goa', 'goal', 'Goa trip'), T('fit', 'goal', 'Run 10K'), T('own', 'goal', 'Work of my own'),
    T('fund', 'line', 'Goa fund', { parent: 'goa', page: 'money', takesSpare: true, line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(20_000) }, target: { value: rs(120_000), by: '2027-03-14', since: '2026-09-14', start: rs(20_000) } }),
    T('10k', 'line', '10K', { parent: 'fit', page: 'body', line: { unit: 'm', shape: 'max', kind: 'body' }, target: { value: 10_000, by: '2027-02-28', since: '2026-11-01', start: 3400 } }),
    T('deep', 'line', 'Deep work', { parent: 'own', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' }, target: { value: 180, by: '2027-02-28', since: '2026-11-01', start: 110 } }),
    T('sleep', 'line', 'Sleep', { page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }),
    T('account', 'line', 'Salary account', { line: { unit: 'INR', shape: 'level', kind: 'account', start: 0 } }), T('outside', 'line', 'Before Vidura', { line: { unit: 'INR', shape: 'level' } }), T('salary', 'line', 'Salary', { line: { unit: 'INR', shape: 'sum', kind: 'income' } }),
    T('spending', 'line', 'Spending', { page: 'money', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }), ...['Food', 'Travel', 'Bills', 'Shopping', 'Rent', 'Outings'].map((x) => T(x.toLowerCase(), 'line', x, { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } })),
    // the frame of a day, and habits
    T('nights', 'rhythm', 'Sleep', { serves: 'sleep', give: 'fixed', rule: { freq: 'day', from: '2026-10-01', at: '23:15', minutes: 450 } }),
    T('hours', 'rhythm', 'Work', { tagWords: ['Work'], give: 'hold', rule: { ...days(1, 2, 3, 4, 5), at: '09:30', minutes: 480 } }),
    T('run', 'rhythm', 'Run', { serves: '10k', give: 'skip', needs: { windows: [{ from: '18:00', to: '20:00' }] }, rule: { ...days(1, 3, 5), at: '18:00', minutes: 45 } }),
    T('guitar', 'rhythm', 'Guitar', { give: 'skip', needs: { windows: [{ from: '18:30', to: '21:30' }] }, rule: { ...days(2, 4), at: '19:00', minutes: 60 } }),
    T('dinner', 'rhythm', 'Dinner', { give: 'move', sameDay: true, needs: { windows: [{ from: '18:30', to: '21:30' }] }, rule: { freq: 'day', from: '2026-10-01', at: '20:00', minutes: 45 } }),
    T('groceries', 'rhythm', 'Groceries', { give: 'move', needs: { windows: [{ from: '10:00', to: '20:00' }] }, rule: { ...days(6), at: '11:00', minutes: 60 } }),
    // work, with how long each takes
    T('review', 'task', 'Review: Q1 plan', { ...work, minutes: 90, concentrate: true }), T('pricing', 'task', 'Pricing page', { ...work, minutes: 240, concentrate: true }), T('draft', 'task', 'Draft for Kiran', { ...work, about: 'kiran', minutes: 240, concentrate: true, due: { day: J(18) } }),
    T('invoices', 'task', 'Invoices', { ...work, minutes: 120, due: { day: J(19) } }), T('portfolio', 'task', 'Update my portfolio', { ...work, parent: 'own', minutes: 180 }),
    // home
    T('call', 'task', 'Call Amma', { about: 'amma', state: 'open', minutes: 25, needs: { windows: [{ from: '19:00', to: '22:00' }] } }), T('passport', 'task', 'Passport form', { state: 'open', minutes: 30, due: { day: J(18) } }), T('electricity', 'task', 'Pay the electricity bill', { state: 'open', minutes: 5, due: { day: J(15) } }),
    T('flights', 'task', 'Book the flights', { parent: 'goa', state: 'open', minutes: 60 }), T('gift', 'task', 'Gift for Amma', { about: 'amma', state: 'open', minutes: 45, due: { day: J(24) } }),
    T('rentday', 'rhythm', 'Rent', { serves: 'rent', rule: { freq: 'month', monthDay: 1, from: '2027-02-01' }, does: pay('account', 'rent', 22_000) }), T('pay', 'rhythm', 'Salary', { rule: { freq: 'month', monthDay: 31, from: '2027-01-31' }, does: pay('salary', 'account', 85_000) }),
    ...['I call you Meera.', 'You work Monday to Friday, 09:30 to 17:30.', 'Arjun is your husband, Divya your daughter. Amma is your mother. Asha is a close friend.', 'Your goals now: the Goa trip, the 10K, work of your own.'].map((x, i) => T(`k${i + 1}`, 'note', x, { tagWords: [MEMORY], about: 'meera', always: true, text: i ? x : 'Meera' })),
  );
  put(
    H(at(TODAY, '14:00', 90), { id: 'review1', thing: 'review' }), H(at(TODAY, '16:00', 60), { id: 'standup', text: 'Team call', give: 'fixed' }), H(at(TODAY, '21:00', 25), { id: 'call1', thing: 'call' }),
    H(at(J(14), '09:30', 240), { id: 'draft1', thing: 'draft' }), H(at(J(14), '15:00', 60), { id: 'talk', text: 'Call with Kiran', give: 'fixed' }), H({ day: J(14) }, { id: 'bill1', thing: 'electricity', from: [{ id: 'said1', as: 'said' }] }),
    H(at(J(15), '09:30', 240), { id: 'pricing1', thing: 'pricing' }), H(at(J(15), '14:00', 120), { id: 'fri', text: 'Planning with the team', give: 'fixed' }),
    H(at(J(16), '16:00', 120), { id: 'class', text: "Divya's swimming class", give: 'fixed' }), H(at(J(17), '10:00', 60), { id: 'flights1', thing: 'flights' }),
    H(at(J(18), '10:00', 120), { id: 'inv1', thing: 'invoices' }), H(at(J(18), '14:00', 180), { id: 'port1', thing: 'portfolio' }), H(at(J(19), '09:30', 480), { id: 'client', text: 'Client day', give: 'fixed' }), H(at(J(20), '11:00', 60), { id: 'wed', text: 'Team call', give: 'fixed' }),
    H({ day: J(31) }, { id: 'dep1', text: 'Goa deposit', effects: pay('account', 'fund', 15_000) }), H({ day: '2027-02-28' }, { id: 'dep2', text: 'Goa deposit', effects: pay('account', 'fund', 16_000) }),
  );
  const past = [H({ day: '2026-09-30' }, { state: 'done', text: 'Balance', effects: pay('outside', 'account', 160_000) }), { id: `balance@${J(12)}`, act: 'reading', by: 'meera', via: 'read', state: 'done', text: 'Salary account', when: { day: J(12), start: `${J(12)}T23:00` }, effects: [reads('account', rs(54_300), 'INR')] }];
  for (const [d, r] of [['2026-09-30', 14_000], ['2026-10-31', 15_000], ['2026-11-30', 20_000], ['2026-12-31', 20_000]]) past.push(H({ day: d }, { state: 'done', text: 'Goa deposit', effects: pay('account', 'fund', r) }));
  for (const [d, name, to, r] of [[13, 'Lunch', 'food', 320], [12, 'Cab', 'travel', 280], [11, 'Groceries', 'food', 1_860], [10, 'Dinner with Arjun', 'outings', 1_450], [9, 'Shoes for Divya', 'shopping', 1_799], [7, 'Internet', 'bills', 799], [5, 'Vegetables', 'food', 640], [1, 'Rent', 'rent', 22_000]]) past.push(H({ day: J(d) }, { state: 'done', text: name, effects: pay('account', to, r) }));
  for (let i = 0; i < 70; i++) { const d = addDays('2026-11-04', i), wd = new Date(d).getUTCDay(), deep = 105 + Math.round(i * 0.9) + (i % 3) * 12; past.push(H({ day: d, start: wall(addDays(d, -1), '23:15'), minutes: 415 + (i * 7) % 50 }, { state: 'done', via: 'measured', text: 'Slept', effects: [reads('sleep', 415 + (i * 7) % 50, 'min')] })); if (d < TODAY && wd && wd < 6) past.push(H(at(d, '09:30', deep), { state: 'done', via: 'measured', text: 'Deep work', effects: [reads('deep', deep, 'min')] })); if (d < TODAY && [1, 3, 5].includes(wd)) { const m = Math.min(7_200, 3_800 + i * 50); past.push(H(at(d, '18:00', 45), { state: 'done', via: 'measured', thing: 'run', slot: d, id: `run@${d}`, effects: [reads('10k', m, 'm')] })); } }
  past.push(H(at(TODAY, '08:20'), { id: 'said1', act: 'said', state: 'done', text: 'Pay the electricity bill tomorrow' }));
  put(...past); return agreed(s);
}
/** `o`: what goes to the engine besides, such as the AI. */
export const statedLife = (o = {}) => demoEngine({ names: true, records: records(), at: MOMENT, ...o });
