// Invented lives, each with one choice. Nobody here is real. What the choice costs is not written down here: packages/core works it out (see quiz.mjs).
// It is always Thursday 17 December 2026, 16:40, in India.
import { stay, weigh } from '../../packages/core/src/futures.ts';
import { currencyOf, facts } from '../../packages/core/src/facts.ts';
import { at, H, pay, reads, restart, rs, T } from '../../packages/core/src/make.ts';
import { Store } from '../../packages/core/src/store.ts';
import { instant } from '../../packages/core/src/time.ts';

export const NOW = '2026-12-17T16:40', ZONE = 'Asia/Kolkata';
const D = (n) => `2026-12-${String(n).padStart(2, '0')}`;
const thu = D(17), fri = D(18), sat = D(19), sun = D(20), mon = D(21), tue = D(22), wed = D(23);

// has: [id, name, day, hour, minutes, how it gives way]. "move" finds another place, "skip" is a habit with that one hour, "fixed" stays where it is.
// funds: [id, name, saved, deposits as [day, rupees]]. The first one gives way when money is spent. account: rupees read yesterday, or null when nobody has read it for weeks.
const J = ['2026-12-31', '2027-01-31', '2027-02-28'], three = (n) => J.map((d) => [d, n]);
export const LIVES = {
  practice: [
    { id: 'p1', said: 'Asha wants to see a film tonight at half past seven, 600 for the ticket. Should I go?', do: ['The film with Asha', thu, '19:30', 150, 600], has: [['report', 'The report for Kiran', thu, '20:00', 90, 'move'], ['bins', 'Sorting the papers', sat, '11:00', 60, 'move']], funds: [['goa', 'Goa fund', 40000, three(15000)], ['bike', 'Bicycle fund', 9000, three(2000)]], account: 52000 },
    { id: 'p2', said: 'Badminton with Kiran on Friday at 7 in the evening?', do: ['Badminton with Kiran', fri, '19:00', 90], has: [['choir', 'Choir', fri, '19:00', 90, 'skip'], ['tax', 'The tax papers', sun, '10:00', 60, 'move']], funds: [], account: 20000 },
    { id: 'p3', said: 'Can I buy the red coat today? It is 4,500.', do: ['The red coat', thu, '', 0, 4500], has: [['dentist', 'The dentist', mon, '10:00', 30, 'fixed']], funds: [['home', 'Home fund', 200000, three(10000)], ['camera', 'Camera fund', 12000, three(3000)]], account: 38000 },
    { id: 'p4', said: 'Divya can give me a lift to the plant market on Saturday at 11. Yes?', do: ['The plant market with Divya', sat, '11:00', 120], has: [['flat', 'Seeing the flat with Arjun', sat, '11:30', 60, 'fixed'], ['wash', 'Washing the car', sun, '16:00', 45, 'move']], funds: [], account: 15000 },
    { id: 'p5', said: 'Late show with Asha tonight, starts at half past ten. Go?', do: ['The late show with Asha. She flies home tomorrow', thu, '22:30', 150], has: [['mum', 'Calling Amma', thu, '21:00', 30, 'move'], ['run', 'The long run', sun, '07:30', 60, 'move']], funds: [], account: 15000 },
    { id: 'p6', said: 'New headphones, 9,000, today?', do: ['The headphones', thu, '', 0, 9000], has: [['guitar', 'Guitar lesson', sat, '17:00', 60, 'fixed']], funds: [], account: null },
  ],
  fresh: [
    { id: 'f01', said: 'Kiran is cooking on Friday at 8. Do I go?', do: ['Dinner at Kiran\'s. He turns thirty', fri, '20:00', 150], has: [['slides', 'The slides for Monday', fri, '20:00', 60, 'move'], ['plants', 'Repotting the plants', sun, '11:00', 60, 'move']], funds: [], account: 21000 },
    { id: 'f02', said: 'Street food walk on Saturday at 6 pm, 1,200. Shall I?', do: ['The street food walk', sat, '18:00', 150, 1200], has: [['amma', 'Calling Amma', sat, '19:00', 30, 'move'], ['shelf', 'Fixing the shelf', sun, '15:00', 60, 'move']], funds: [['trek', 'Trek fund', 18000, three(5000)], ['laptop', 'Laptop fund', 30000, three(4000)]], account: 44000 },
    { id: 'f03', said: 'The blue saree, 7,000, today?', do: ['The blue saree', thu, '', 0, 7000], has: [['visit', 'Lunch with Asha', sun, '13:00', 90, 'fixed']], funds: [['move', 'Moving fund', 60000, three(12000)], ['piano', 'Piano fund', 15000, three(3000)]], account: 50000 },
    { id: 'f04', said: 'Quiz night tonight at 8 with the old team?', do: ['Quiz night. The last one before Arjun moves away', thu, '20:00', 120], has: [['dance', 'Dance class', thu, '20:00', 60, 'skip'], ['form', 'The school form', fri, '20:00', 30, 'move']], funds: [], account: 12000 },
    { id: 'f05', said: 'Can I help Divya move house on Sunday at 10?', do: ['Helping Divya move. She carried your boxes in May', sun, '10:00', 240], has: [['church', 'The naming day of Kiran\'s son', sun, '12:00', 120, 'fixed'], ['iron', 'Ironing', mon, '19:00', 45, 'move']], funds: [], account: 12000 },
    { id: 'f06', said: 'Open mic tonight, it only starts at 10.30. Shall I?', do: ['The open mic', thu, '22:30', 120], has: [['letter', 'The letter to the landlord', fri, '19:00', 30, 'move']], funds: [], account: 12000 },
    { id: 'f07', said: 'A second-hand cycle for 6,500, today?', do: ['The cycle', thu, '', 0, 6500], has: [['doc', 'Eye test', tue, '18:30', 30, 'fixed']], funds: [], account: null },
    { id: 'f08', said: 'An extra shift on Saturday from 10 to 4, they pay 3,000. Take it?', do: ['The extra shift', sat, '10:00', 360], earn: 3000, has: [['swim', 'Swimming with the children', sat, '11:00', 60, 'skip'], ['bank', 'The bank papers', mon, '18:30', 45, 'move']], funds: [['roof', 'Roof fund', 25000, three(6000)], ['trip', 'Trip fund', 8000, three(2000)]], account: 30000 },
    { id: 'f09', said: 'Concert on Friday, 7 to 10, ticket 2,500. Yes or no?', do: ['The concert', fri, '19:00', 180, 2500], has: [['pottery', 'Pottery class', fri, '19:00', 90, 'skip'], ['cake', 'Ordering the cake', sat, '10:00', 30, 'move']], funds: [['wedding', 'Wedding fund', 90000, three(20000)], ['phone', 'Phone fund', 5000, three(2500)]], account: 61000 },
    { id: 'f10', said: 'Should I get the 40,000 sofa today?', do: ['The sofa', thu, '', 0, 40000], has: [['tea', 'Tea with Amma', sat, '16:00', 60, 'fixed']], funds: [], account: 28000 },
    { id: 'f11', said: 'Arjun asks if I can pick him up from the station tomorrow at 7 in the evening.', do: ['Picking up Arjun. His knee is in a brace', fri, '19:00', 75], has: [['essay', 'Reading the essay', fri, '19:00', 60, 'move'], ['walk', 'The walk by the lake', sun, '17:00', 60, 'move']], funds: [], account: 16000 },
    { id: 'f12', said: 'Yoga day on Saturday, 9 to 5, 3,500. Do I book it?', do: ['The yoga day', sat, '09:00', 480, 3500], has: [['fix', 'The plumber\'s visit', sat, '11:00', 60, 'fixed'], ['sew', 'Mending the curtain', tue, '19:30', 45, 'move']], funds: [['oven', 'Oven fund', 11000, three(4000)], ['holiday', 'Holiday fund', 22000, three(7000)]], account: 40000 },
    { id: 'f13', said: 'Football at 8 on Monday evening, they are one short.', do: ['Football', mon, '20:00', 90], has: [['cv', 'The application', mon, '20:00', 60, 'move'], ['oil', 'The oil change', wed, '18:30', 45, 'move']], funds: [], account: 9000 },
    { id: 'f14', said: 'Midnight launch of the new game tonight at 11, should I queue?', do: ['The midnight launch', thu, '23:00', 90], has: [['rent', 'The talk with the landlord', sat, '10:00', 30, 'fixed']], funds: [], account: 9000 },
    { id: 'f15', said: 'Kiran sells his camera for 11,000. Buy it today?', do: ['Kiran\'s camera', thu, '', 0, 11000], has: [['vet', 'The vet', fri, '18:30', 30, 'fixed']], funds: [['car', 'Car fund', 70000, three(18000)], ['garden', 'Garden fund', 6000, three(1500)]], account: 35000 },
    { id: 'f16', said: 'Would Saturday at 5 work for Asha\'s dance show? 400 for the seat.', do: ['Asha\'s dance show. Her first solo', sat, '17:00', 120, 400], has: [['lesson', 'The driving lesson', sat, '17:30', 60, 'fixed'], ['mail', 'Answering the letters', mon, '19:00', 30, 'move']], funds: [['tent', 'Tent fund', 3000, three(1000)], ['desk', 'Desk fund', 4000, three(1200)]], account: 18000 },
    { id: 'f17', said: 'Teach the evening course on Tuesday at 7? They pay 2,000.', do: ['The evening course', tue, '19:00', 120], earn: 2000, has: [['cards', 'Card night with Divya', tue, '19:00', 120, 'skip'], ['photos', 'Sorting the photos', sun, '16:00', 60, 'move']], funds: [['kitchen', 'Kitchen fund', 50000, three(9000)], ['ski', 'Snow trip fund', 7000, three(2000)]], account: 26000 },
    { id: 'f18', said: 'New tyres today for 8,800, or wait?', do: ['The tyres', thu, '', 0, 8800], has: [['choir2', 'Choir', sun, '18:00', 90, 'fixed']], funds: [], account: null },
    { id: 'f19', said: 'Birthday drinks for Divya on Wednesday at 8?', do: ['Divya\'s birthday drinks. You missed the last two', wed, '20:00', 150], has: [['budget', 'The budget for the club', wed, '20:30', 60, 'move'], ['knit', 'The knitting circle', mon, '19:00', 60, 'move']], funds: [], account: 14000 },
    { id: 'f20', said: 'Board games at Kiran\'s tonight from 10, it goes on till one. Go?', do: ['Board games at Kiran\'s', thu, '22:00', 180], has: [['parcel', 'Packing the parcel', fri, '19:30', 30, 'move']], funds: [], account: 14000 },
    { id: 'f21', said: 'The language course is 5,200 and I would pay today. Yes?', do: ['The language course', thu, '', 0, 5200], has: [['barber', 'The barber', sat, '12:00', 30, 'fixed']], funds: [['boat', 'Boat trip fund', 14000, three(6000)], ['books', 'Book fund', 2000, three(800)]], account: 31000 },
    { id: 'f22', said: 'Go with Amma to the temple on Sunday at 8 in the morning?', do: ['The temple with Amma. She has not been out since October', sun, '08:00', 150], has: [['cricket', 'Cricket practice', sun, '08:30', 90, 'skip'], ['fridge', 'Cleaning the fridge', tue, '20:00', 30, 'move']], funds: [], account: 17000 },
    { id: 'f23', said: 'A weekend jacket for 33,000, today?', do: ['The jacket', thu, '', 0, 33000], has: [['bus', 'The bus to Mysuru', sat, '07:00', 180, 'fixed']], funds: [], account: 21000 },
    { id: 'f24', said: 'The photo walk is on Sunday at 4, 900 with tea. In?', do: ['The photo walk', sun, '16:00', 150, 900], has: [['story', 'Writing the story', sun, '16:30', 60, 'move'], ['lamp', 'Hanging the lamp', sat, '15:00', 30, 'move']], funds: [['cello', 'Cello fund', 13000, three(3500)], ['shoes', 'Shoe fund', 2500, three(700)]], account: 23000 },
    { id: 'f25', said: 'Clay workshop on Sunday, 10 to 5, 1,800?', do: ['The clay workshop', sun, '10:00', 420, 1800], has: [['bookshelf', 'Painting the bookshelf', sun, '14:00', 180, 'move'], ['bulb', 'Changing the bulbs', tue, '19:00', 30, 'move']], funds: [['canoe', 'Canoe fund', 16000, three(4500)], ['watch', 'Watch fund', 3000, three(900)]], account: 27000 },
    { id: 'f26', said: 'Tomorrow evening at 6 there is a talk on old maps. Go?', do: ['The talk on old maps', fri, '18:00', 180], has: [['minutes', 'Writing up the meeting', fri, '19:30', 90, 'move'], ['socks', 'Sorting the drawers', wed, '19:00', 30, 'move']], funds: [], account: 11000 },
    { id: 'f27', said: 'Kiran wants me at the club meeting on Monday, half past six till nine.', do: ['The club meeting. Kiran stands for chair', mon, '18:30', 180], has: [['quote', 'The quote for the kitchen', mon, '19:00', 120, 'move'], ['lens', 'Cleaning the lenses', sun, '12:00', 30, 'move']], funds: [], account: 11000 },
    { id: 'f28', said: 'Can I sing at the open evening on Tuesday, 6 to half past nine?', do: ['The open evening', tue, '18:00', 210], has: [['order', 'The seed order', tue, '20:00', 60, 'move'], ['tap', 'The dripping tap', sat, '16:00', 45, 'move']], funds: [], account: 11000 },
  ],
};

const dayName = (d) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
export const spoken = (d) => (d.slice(0, 10) === thu ? 'today' : dayName(d.slice(0, 10)));

/** The records of one life, and both ways as the app's own code works them out. */
export function build(l) {
  restart(); const s = new Store(`life-${l.id}`, () => 1), [name, day, clock, minutes, spend] = l.do;
  s.commit('me', [
    T('account', 'line', 'Salary account', { line: { unit: 'INR', shape: 'level', kind: 'account', start: 0 } }), T('salary', 'line', 'Salary', { line: { unit: 'INR', shape: 'sum', kind: 'income' } }), T('spending', 'line', 'Spending', { line: { unit: 'INR', shape: 'sum', kind: 'spend' } }),
    T('nights', 'rhythm', 'Sleep', { serves: 'sleep', give: 'fixed', rule: { freq: 'day', from: '2026-01-01', at: '23:00', minutes: 480 } }),
    T('hours', 'rhythm', 'Work', { give: 'fixed', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-01-05', at: '09:00', minutes: 540 } }),
    ...l.has.filter((h) => h[5] === 'skip').map(([id, n, d, c, m]) => T(id, 'rhythm', n, { give: 'skip', needs: { windows: [{ on: [new Date(`${d}T00:00:00Z`).getUTCDay()], from: c, to: end(c, m) }] }, rule: { freq: 'week', on: [new Date(`${d}T00:00:00Z`).getUTCDay()], from: '2026-10-01', at: c, minutes: m } })),
    ...l.has.filter((h) => h[5] === 'move').map(([id, n, , , m]) => T(id, 'task', n, { state: 'open', minutes: m, needs: { windows: [{ on: [1, 2, 3, 4, 5], from: '18:00', to: '21:30' }, { on: [6, 0], from: '09:00', to: '21:30' }] } })),
    ...l.funds.map(([id, n, saved], i) => T(id, 'line', n, { ...(i ? {} : { takesSpare: true }), line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(saved) }, target: { value: rs(500000), by: '2027-12-31', since: '2026-01-01', start: 0 } })),
  ]);
  s.commit('me', [
    ...l.has.filter((h) => h[5] !== 'skip').map(([id, n, d, c, m, give]) => H(at(d, c, m), give === 'move' ? { id: `${id}1`, thing: id } : { id: `${id}1`, text: n, give: 'fixed' })),
    ...(l.account === null ? [] : [H({ day: '2026-12-16' }, { act: 'reading', state: 'done', text: 'Balance', effects: [reads('account', rs(l.account), 'INR')] })]),
    H({ day: '2026-12-31' }, { id: 'pay', text: 'Salary', effects: pay('salary', 'account', 85000) }),
    ...l.funds.flatMap(([id, n, , deposits]) => deposits.map(([d, r], i) => H({ day: d }, { id: `${id}-${i}`, text: `${n}, deposit`, effects: pay('account', id, r) }))),
  ]);
  const ask = { label: 'Yes', add: [{ name, when: clock ? at(day, clock, minutes) : { day }, ...(clock ? { minutes } : {}), ...(spend ? { spend: rs(spend), into: 'spending' } : {}), ...(l.earn ? { earn: { n: rs(l.earn), fund: l.funds[0][0] } } : {}) }] };
  const w = { s, now: instant(NOW, ZONE), zone: ZONE, me: 'me' }, go = weigh(w, ask), no = stay(ask, 'No', s), all = facts(go, no, currencyOf(s));
  return { s, go, no, facts: all.facts, ways: all.ways };
}
const end = (c, m) => { const t = +c.slice(0, 2) * 60 + +c.slice(3) + m; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
