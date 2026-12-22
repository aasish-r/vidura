// Meera's Thursday, from the screens. Every number here is one a screen shows, or is marked ASSUMED.
import type { Happening, Rec } from './schema.ts';
import { Store } from './store.ts';
import { addDays, instant, wall } from './time.ts';
import type { World } from './futures.ts';
import { at, H, pay, restart, rs, T } from './make.ts';
import { autumn, EMI, OPENING } from './meera-autumn.ts';
export { at, H, pay, reads, rs, T } from './make.ts';

export const IST = 'Asia/Kolkata', TODAY = '2026-12-17';

export interface Opts { dinner?: number }
export function meera(o: Opts = {}): Store {
  restart(); let t = Date.UTC(2026, 11, 17, 10, 0); const s = new Store('meera-phone', () => t++), put = (...r: Rec[]) => s.commit('meera', r);
  const evening = [{ from: '19:00', to: '22:00' }];
  put(
    T('meera', 'person', 'Meera'), T('arjun', 'person', 'Arjun', { text: 'husband' }), T('kiran', 'person', 'Kiran'), T('divya', 'person', 'Divya'), T('asha', 'person', 'Asha', { text: 'a close friend' }), T('amma', 'person', 'Amma', { text: 'mother' }),
    T('family', 'group', 'The family', { members: ['meera', 'arjun', 'kiran', 'divya'] }), T('claude', 'helper', 'Claude'),
    T('work', 'side', 'Work'), T('personal', 'side', 'Personal'),
    // goals and the lines that serve them
    T('proud', 'goal', 'Proud of myself', { parent: 'personal' }), T('goa', 'goal', 'Goa trip', { parent: 'personal' }), T('home', 'goal', 'Home together', { parent: 'personal', with: 'arjun' }),
    T('deep', 'line', 'Deep work', { parent: 'proud', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' }, target: { value: 180, by: '2027-01-31', since: '2026-11-01', start: 110 } }),
    T('10k', 'line', '10K', { parent: 'proud', page: 'body', line: { unit: 'm', shape: 'max', kind: 'body' }, target: { value: 10_000, by: '2027-02-28', since: '2026-11-01', start: 3400 } }),
    T('fund', 'line', 'Goa fund', { parent: 'goa', page: 'money', takesSpare: true, line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(20_000) }, target: { value: rs(120_000), by: '2027-03-14', since: '2026-09-14', start: rs(20_000) } }),
    T('homefund', 'line', 'Home together', { parent: 'home', with: 'arjun', line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(800_000) }, target: { value: rs(2_500_000), by: '2028-06-30', since: '2026-01-01', start: rs(800_000) } }),
    // only watched: no target, so no path
    T('sleep', 'line', 'Sleep', { page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }), T('weight', 'line', 'Weight', { page: 'body', line: { unit: 'g', shape: 'level', kind: 'body' } }), T('steps', 'line', 'Steps', { page: 'body', line: { unit: 'count', shape: 'mean', kind: 'body' } }),
    T('account', 'line', 'Salary account', { ends: ['1234'], line: { unit: 'INR', shape: 'level', kind: 'account', start: 0 } }), T('card', 'line', 'Credit card', { ends: ['4321'], line: { unit: 'INR', shape: 'level', kind: 'loan', start: 0 } }), T('loan', 'line', 'Car loan', { page: 'money', line: { unit: 'INR', shape: 'level', kind: 'loan', start: -rs(210_000 + 3 * EMI) } }), T('mf', 'line', 'Mutual funds', { line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(327_000) } }),
    ...['Food', 'Travel', 'Bills', 'Shopping', 'Rent', 'Outings', 'Insurance'].map((x) => T(x.toLowerCase(), 'line', x, { parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } })), T('spending', 'line', 'Spending', { page: 'money', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }),
    T('outside', 'line', 'Before Vidura', { line: { unit: 'INR', shape: 'level' } }), T('salary', 'line', 'Salary', { line: { unit: 'INR', shape: 'sum', kind: 'income' } }),
    // the frame of a day and its rhythms
    T('nights', 'rhythm', 'Sleep', { serves: 'sleep', give: 'fixed', rule: { freq: 'day', from: '2026-01-01', at: '23:15', minutes: 450 } }),
    T('winddown', 'rhythm', 'Wind down', { give: 'squeeze', leastMinutes: 20, rule: { freq: 'day', from: '2026-01-01', at: '22:30', minutes: 45 } }),
    T('dinner', 'rhythm', 'Dinner', { give: 'move', sameDay: true, needs: { windows: [{ from: '18:00', to: '21:30' }] }, rule: { freq: 'week', on: [0, 1, 3, 4, 6], from: '2026-01-01', at: '19:30', minutes: o.dinner ?? 60 } }),   // 60 ASSUMED
    T('dinner2', 'rhythm', 'Dinner', { give: 'move', sameDay: true, needs: { windows: [{ from: '18:00', to: '21:30' }] }, rule: { freq: 'week', on: [2, 5], from: '2026-01-01', at: '20:00', minutes: o.dinner ?? 60 } }),   // after guitar, or the two overlap
    T('hours', 'rhythm', 'Work', { parent: 'work', give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-01-05', at: '09:30', minutes: 510 } }),
    T('run', 'rhythm', 'Run', { give: 'skip', needs: { windows: [{ from: '06:30', to: '09:00' }] }, rule: { freq: 'week', on: [1, 3, 5], from: '2026-10-01', at: '07:00', minutes: 45 } }),
    T('longrun', 'rhythm', 'Long run', { give: 'move', needs: { windows: [{ from: '06:30', to: '10:00' }] }, rule: { freq: 'week', on: [0], from: '2026-10-01', at: '07:00', minutes: 90 } }),
    T('guitar', 'rhythm', 'Guitar', { give: 'skip', needs: { windows: [{ on: [6, 0], from: '11:00', to: '18:00' }, { from: '18:30', to: '21:00' }] }, rule: { freq: 'week', on: [2, 5], from: '2026-10-01', at: '19:00', minutes: 60 } }),
    // tasks
    T('q4', 'project', 'Q4 plan', { parent: 'work' }),
    T('review', 'task', 'Review: Q4 plan', { parent: 'q4', state: 'open', minutes: 90, needs: { energy: 'deep' }, due: { day: '2026-12-22', at: '09:30' } }),   // due: it must be ready to present
    T('present', 'task', 'Present to the team', { parent: 'q4', state: 'open', minutes: 60, give: 'fixed' }), T('appraisal', 'task', 'Appraisal self-review', { parent: 'work', state: 'open', minutes: 45 }),
    T('proofs', 'task', 'Investment proofs', { parent: 'work', state: 'open', minutes: 120, due: { day: '2027-01-08' }, needs: { windows: [{ on: [1, 2, 3, 4, 5], from: '18:00', to: '21:00' }] } }),
    T('leave', 'task', 'Ask for leave, 12 to 16 March', { parent: 'goa', state: 'open', minutes: 15, needs: { windows: [{ on: [1, 2, 3, 4, 5], from: '09:00', to: '09:30' }] } }),
    T('flights', 'task', 'Book the flights', { parent: 'goa', state: 'open', minutes: 60 }), T('stay', 'task', 'Book the stay', { parent: 'goa', state: 'open', minutes: 60 }), T('dates', 'task', 'Pick the dates with Asha', { parent: 'goa', state: 'done' }),
    T('flats', 'task', 'Shortlist three flats', { parent: 'home', state: 'open', minutes: 60, with: 'arjun', holder: 'meera', give: 'move' }), T('papers', 'task', 'Loan papers', { parent: 'home', state: 'open', with: 'arjun', holder: 'arjun' }),
    T('bday', 'project', "Amma's birthday dinner", { parent: 'personal', with: 'family' }), T('cousins', 'task', 'Tell the cousins', { parent: 'bday', state: 'open', with: 'family', holder: 'meera', minutes: 20, due: { day: '2026-12-28' } }), T('restaurant', 'task', 'Book the restaurant', { parent: 'bday', state: 'open', with: 'family', holder: 'kiran' }), T('cake', 'task', 'Order the cake', { parent: 'bday', state: 'open', with: 'family', holder: null, minutes: 20, due: { day: '2027-01-04' } }),
    T('electricity', 'task', 'Pay the electricity bill', { parent: 'personal', state: 'open', minutes: 5, due: { day: TODAY }, needs: { windows: [{ from: '07:00', to: '23:00' }] } }), T('passport', 'task', 'Passport form', { parent: 'personal', state: 'open', minutes: 20, due: { day: '2026-12-21' } }),
    T('gift', 'task', 'Gift for Amma', { parent: 'personal', about: 'amma', state: 'open', minutes: 45, due: { day: '2027-01-04' } }), T('dentist', 'task', 'Book the dentist', { parent: 'personal', state: 'open', minutes: 10, needs: { windows: [{ on: [1, 2, 3, 4, 5, 6], from: '09:00', to: '16:00' }] } }),
    T('groceries', 'rhythm', 'Groceries', { parent: 'personal', with: 'arjun', holder: 'meera', give: 'move', needs: { windows: [{ from: '10:00', to: '20:00' }] }, rule: { freq: 'week', on: [0], from: '2026-10-01', at: '17:00', minutes: 60 } }), T('clean', 'rhythm', 'Clean the house', { parent: 'personal', with: 'arjun', holder: 'arjun', rule: { freq: 'week', on: [6], from: '2026-10-01' } }),
    T('call', 'task', 'Call Amma', { about: 'amma', needs: { windows: [{ from: '19:00', to: '22:00' }] }, minutes: 25 }),
    // what repeats in money
    T('rentday', 'rhythm', 'Rent', { serves: 'rent', rule: { freq: 'month', monthDay: 1, from: '2027-01-01' }, does: pay('account', 'rent', 22_000) }),                                       // amount ASSUMED
    T('emi', 'rhythm', 'Car loan', { rule: { freq: 'month', monthDay: 5, from: '2027-01-05' }, does: pay('account', 'loan', EMI) }), T('pay', 'rhythm', 'Salary', { rule: { freq: 'month', monthDay: 31, from: '2026-12-31' }, does: pay('salary', 'account', 85_000) }), T('sip', 'rhythm', 'Mutual fund, monthly', { rule: { freq: 'month', monthDay: 15, from: '2026-12-15' }, does: pay('account', 'mf', 5_000) }),  // salary ASSUMED
    // known lines, the card, a kept card, a note, a question
    T('address', 'known', 'I call you madam.', { about: 'meera', always: true, text: 'madam' }),
    ...['You live in Bengaluru, on India time.', 'You work Monday to Friday, 09:30 to 18:00.', 'Arjun is your husband. Amma is your mother. Asha is a close friend.', 'Your goals now: deep work, the 10K, the Goa fund, a home with Arjun.', 'Sleep comes first. I plan nothing past 23:15 unasked.', 'I do not ask about renewals under ₹2,000. I check one in twenty.', 'I ask before any spending that cuts a shared goal.', 'An evening out is usually worth it to you.', 'You write in English and mix in Hindi.'].map((x, i) => T(`k${i + 1}`, 'known', x, { about: 'meera', always: true })),
    T('garden0', 'known', 'She has a small garden.', { about: 'amma', state: 'dropped' }), T('garden', 'known', 'She gardens in pots on her balcony.', { about: 'amma', replaces: 'garden0', from: [{ id: 'balcony', as: 'note' }] }), T('balcony', 'note', "Amma's balcony", { about: 'amma', text: 'Pots all along the balcony now.' }),
    T('places', 'note', 'Goa: places Asha mentioned', { parent: 'goa', text: 'Palolem at sunrise, before the crowds.' }),
    T('hotstar', 'service', 'Hotstar'),
  );
  // planned
  put(
    H(at(TODAY, '18:00', 90), { id: 'review1', thing: 'review' }), H(at(TODAY, '21:00', 25), { id: 'call1', thing: 'call' }), H({ day: TODAY }, { id: 'bill1', thing: 'electricity' }),
    H(at('2026-12-19', '08:00', 60), { id: 'satrun', text: 'Run', give: 'skip' }), H(at('2026-12-19', '11:00', 60), { id: 'flats1', thing: 'flats', with: 'arjun' }), H(at('2026-12-19', '13:00', 120), { id: 'satasha', text: 'Asha', give: 'fixed' }),
    // Friday's work hours are full. ASSUMED: no screen says so, and the drawn answer (Saturday) is only right if they are.
    H(at('2026-12-18', '09:30', 210), { id: 'frideep', text: 'Deep work', via: 'read' }), H(at('2026-12-18', '14:00', 240), { id: 'frimeet', text: 'Meetings', via: 'read' }),
    H({ day: '2026-12-18' }, { id: 'app1', thing: 'appraisal' }), H({ day: '2026-12-21' }, { id: 'leave1', thing: 'leave' }), H(at('2026-12-22', '11:00', 60), { id: 'present1', thing: 'present' }),
    H({ day: '2026-12-31' }, { id: 'dep1', text: 'Goa deposit', effects: pay('account', 'fund', 15_000) }), H({ day: '2027-01-31' }, { id: 'dep2', text: 'Goa deposit', effects: pay('account', 'fund', 15_000) }), H({ day: '2027-02-28' }, { id: 'dep3', text: 'Goa deposit', effects: pay('account', 'fund', 16_000) }),
    H({ day: '2027-01-05' }, { id: 'cardbill', text: 'Card bill', effects: pay('account', 'card', 12_300) }), H({ day: '2026-12-18' }, { id: 'renew', thing: 'hotstar', text: 'Hotstar renews', via: 'read', effects: pay('account', 'bills', 1_499) }),
    T('q-hotstar', 'question', 'Hotstar renews tomorrow', { by: 'vidura', via: 'read', state: 'open', question: { kind: 'renewal<2000', of: 'renew', expires: '2026-12-18T00:00', guess: 'sealed:let-it-lapse', ways: [{ label: 'Renew', add: [{ name: 'Hotstar for another year', spend: rs(1_499), into: 'bills', when: { day: '2026-12-18' } }], drop: ['renew'] }, { label: 'Let it lapse', drop: ['renew'] }] } }),
  );
  // done
  const past: Rec[] = [H({ day: '2026-09-30' }, { state: 'done', text: 'Balance', effects: [{ thing: 'outside', kind: 'moves', n: -rs(48_200 + 54_000 + 5_000 + 31_600 - 12_300 + OPENING), unit: 'INR' }, { thing: 'account', kind: 'moves', n: rs(48_200 + 54_000 + 5_000 + 31_600 - 12_300 + OPENING), unit: 'INR' }] })];
  for (const [d, r] of [['2026-09-30', 14_000], ['2026-10-31', 14_000], ['2026-11-15', 14_000], ['2026-11-30', 12_000]] as const) past.push(H({ day: d }, { state: 'done', text: 'Goa deposit', effects: pay('account', 'fund', r) }));
  const spent: [string, string, string, number, Partial<Happening>?][] = [['17', 'Lunch with the team', 'food', 400, { id: 'lunch', via: 'said', from: [{ id: 'said2', as: 'said', n: rs(400) }] }], ['17', 'Swiggy', 'food', 420], ['17', 'Uber', 'travel', 310], ['16', 'Zara', 'shopping', 3499], ['16', 'BigBasket', 'food', 1260], ['15', 'Airtel', 'bills', 799], ['14', 'Blue Tokai', 'food', 360], ['14', 'Metro card', 'travel', 500], ['08', 'Food, earlier', 'food', 9400 - 2440], ['08', 'Travel, earlier', 'travel', 3100 - 810], ['05', 'Bills, earlier', 'bills', 12_300 - 799], ['06', 'Shopping, earlier', 'shopping', 6800 - 3499]];
  // What her bank said on the fifteenth, with the mail about the mutual fund. Without a figure that was read, no page may say what is free.
  past.push({ id: 'balance@2026-12-15', act: 'reading', by: 'meera', via: 'read', state: 'done', text: 'Salary account', when: { day: '2026-12-15', start: '2026-12-15T23:59' }, effects: [{ thing: 'account', kind: 'reads', n: rs(48_200), unit: 'INR' }] });
  let onCard = 12_300; for (const [d, name, to, r, more] of spent) { const c = Math.min(onCard, r); onCard -= c; past.push(H({ day: `2026-12-${d}` }, { state: 'done', via: 'read', text: name, ...more, effects: [...(c ? pay('card', to, c) : []), ...(r - c ? pay('account', to, r - c) : [])] })); }
  past.push(H({ day: '2026-12-15' }, { state: 'done', via: 'read', text: 'Mutual fund, monthly', id: 'sip@2026-12-15', thing: 'sip', slot: '2026-12-15', effects: pay('account', 'mf', 5_000) }));
  for (let i = 0; i < 46; i++) { const d = addDays('2026-11-01', i), wd = new Date(d).getUTCDay(); if (wd && wd < 6) past.push(H(at(d, '09:30', Math.min(170, 110 + Math.round(i * 1.7))), { state: 'done', via: 'measured', text: 'Deep work', effects: [{ thing: 'deep', kind: 'reads', n: Math.min(170, 110 + Math.round(i * 1.7)), unit: 'min' }] })); }
  past.push(H(at(TODAY, '09:30', 170), { state: 'done', via: 'measured', text: 'Deep work', effects: [{ thing: 'deep', kind: 'reads', n: 170, unit: 'min' }] }), H(at(TODAY, '07:00', 40), { state: 'done', via: 'measured', id: 'run@2026-12-17', text: 'Run', effects: [{ thing: '10k', kind: 'reads', n: 5200, unit: 'm' }] }), H(at('2026-12-13', '07:00', 50), { state: 'done', via: 'measured', id: 'longrun@2026-12-13', thing: 'longrun', slot: '2026-12-13', effects: [{ thing: '10k', kind: 'reads', n: 6200, unit: 'm' }] }));
  for (const [d, m] of [['2026-12-14', 430], ['2026-12-15', 450], ['2026-12-16', 400], ['2026-12-17', 440]] as const) past.push(H({ day: d, start: wall(addDays(d, -1), '23:10'), minutes: m }, { state: 'done', via: 'measured', text: 'Slept', effects: [{ thing: 'sleep', kind: 'reads', n: m, unit: 'min' }] }));
  for (const d of ['2026-12-14', '2026-12-15', '2026-12-16']) past.push(H({ day: d }, { state: 'skipped', id: `nights@${addDays(d, -1)}`, thing: 'nights', slot: addDays(d, -1) }));
  for (const [d, w] of [['2026-10-05', 65_800], ['2026-10-20', 64_900], ['2026-12-01', 64_300], ['2026-12-14', 64_100]] as const) past.push(H({ day: d }, { state: 'done', via: 'measured', effects: [{ thing: 'weight', kind: 'reads', n: w, unit: 'g' }] }));
  past.push(H({ day: '2026-12-12' }, { state: 'done', text: 'Dinner with Asha about Goa', when: at('2026-12-12', '19:00', 110), effects: [{ thing: 'goa', kind: 'serves', n: 110, unit: 'min' }] }), H(at('2026-11-30', '19:00', 90), { state: 'done', text: 'Dates with Asha', effects: [{ thing: 'goa', kind: 'serves', n: 90, unit: 'min' }] }));
  past.push(H(at('2026-12-15', '10:00'), { act: 'comment', state: 'done', by: 'divya', via: 'sent', with: 'family', thing: 'cake', text: 'Eggless, please. The bakery near Amma\'s does a good one.' }), H(at('2026-12-16', '10:00'), { act: 'comment', state: 'done', by: 'kiran', via: 'sent', with: 'family', thing: 'cake', text: 'I have the restaurant. Can someone else take this?' }));
  past.push(H(at(TODAY, '08:05'), { id: 'said1', act: 'said', state: 'done', text: 'Remind me to pay the electricity bill today.' }), H(at(TODAY, '13:10'), { id: 'said2', act: 'said', state: 'done', text: 'Lunch with the team, 400.' }));
  put(...past); put(...autumn(s));
  put(...s.things('task').filter((t) => t.minutes).map((t) => ({ ...t, guessed: ['minutes'] })));     // nobody says how long a task takes
  return s;
}
export const NOW = instant('2026-12-17T16:42', IST);
export const world = (s = meera(), now = NOW): World => ({ s, now, zone: IST, me: 'meera' });
