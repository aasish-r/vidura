// Meera's autumn: what stands above "now" on her lines, and the quieter parts of her life (papers, notes, words, steps).
// The screens fix the sums: 51 hours asleep and 44 at work last week, ₹4,000 over the usual, 1h 20m of screen a day. The single entries are ASSUMED.
import { MEMORY, type Effect, type Happening, type Id, type Rec, type Thing } from './schema.ts';
import type { Store } from './store.ts';
import { addDays, dow, wall } from './time.ts';
import { at, H, pay, reads, rs, T } from './make.ts';

/** October and November by kind. The third column is what served the Goa trip. */
const EARLIER: [string, string, string, number, true?][] = [
  ['2026-10-03', 'Groceries and eating out', 'food', 4_200], ['2026-10-07', 'Trains and cabs', 'travel', 3_400], ['2026-10-09', 'Bills', 'bills', 12_000], ['2026-10-14', 'Clothes', 'shopping', 2_900], ['2026-10-16', 'Groceries', 'food', 4_500], ['2026-10-22', 'Groceries', 'food', 2_650], ['2026-10-27', 'Goa guide and maps', 'travel', 1_150, true],
  ['2026-11-04', 'Groceries and eating out', 'food', 4_600], ['2026-11-06', 'Trains and cabs', 'travel', 3_000], ['2026-11-09', 'Bills', 'bills', 12_300], ['2026-11-13', 'Shoes', 'shopping', 3_100], ['2026-11-17', 'Groceries', 'food', 5_200], ['2026-11-24', 'Groceries', 'food', 3_000], ['2026-11-28', 'Hold on the Goa stay', 'travel', 1_200, true],
];
/** Rupees a month for the car. ₹2,10,000 is left in December, so it clears in August 2027, as drawn. */
export const EMI = 26_250;
const PAID = ['2026-10-05', '2026-11-05', '2026-12-05'];
/** The mutual fund's months before December. */
const PUT = ['2026-10-15', '2026-11-15'];
/** Rupees the account must have held at the end of September for these to be paid from it. */
export const OPENING = EARLIER.reduce((n, x) => n + x[3], 0) + PAID.length * EMI + PUT.length * 5_000;

/** Five nights in November nobody measured: the phone was not on her. A gap, never a zero. */
const dark = (d: string) => d >= '2026-11-09' && d <= '2026-11-13';
const WOBBLE = [-12, 8, 0, 14, -6, -9, 5];

export function autumn(s: Store): Rec[] {
  const out: Rec[] = [], did = (h: Happening) => out.push({ ...h, state: 'done' });
  const change = (id: Id, more: Partial<Thing>) => out.push({ ...s.thing(id), ...more });
  const min = (line: Id, n: number): Effect => reads(line, n, 'min');
  const measured = { via: 'measured' as const };

  // Where time goes. A line under "Work" is part of it.
  const time = (id: Id, name: string, more: Partial<Thing> = {}) => T(id, 'line', name, { page: 'time', via: 'measured', line: { unit: 'min', shape: 'mean', kind: 'time' }, ...more });
  out.push(time('worktime', 'Work'), time('meetings', 'Meetings', { parent: 'worktime' }), time('mailchat', 'Mail and chat', { parent: 'worktime' }), time('otherwork', 'Other', { parent: 'worktime' }),
    time('people', 'People'), time('screen', 'Screens'), time('exercise', 'Exercise'), T('breaks', 'line', 'What broke in', { serves: 'deep', line: { unit: 'min', shape: 'sum', kind: 'time' } }));
  for (let i = 0; i < 7; i++) {
    const d = addDays('2026-12-07', i), day = dow(d);
    did(H(at(d, '21:30', 80), { ...measured, text: 'Screens', effects: [min('screen', 80)] }));
    if (day === 0 || day === 6) continue;
    did(H(at(d, '12:24', 84), { ...measured, text: 'Other work', effects: [min('otherwork', 84), min('worktime', 84)] }));
    did(H(at(d, '14:00', 168), { via: 'read', text: 'Meetings', effects: [min('meetings', 168), min('worktime', 168)] }));
    did(H(at(d, '16:50', 108), { ...measured, text: 'Mail and chat', effects: [min('mailchat', 108), min('worktime', 108)] }));
  }
  for (const [d, c, n, text] of [['2026-12-10', '21:00', 25, 'Call Amma'], ['2026-12-12', '13:00', 240, 'Lunch at home, everyone'], ['2026-12-13', '15:00', 165, 'Asha']] as const) did(H(at(d, c, n), { text, ...(text === 'Call Amma' ? { about: 'amma' } : {}), effects: [min('people', n)] }));
  // Most Thursdays she calls her mother: eleven of the last thirteen, the one above among them.
  for (const d of ['2026-09-17', '2026-09-24', '2026-10-01', '2026-10-08', '2026-10-22', '2026-10-29', '2026-11-05', '2026-11-12', '2026-11-26', '2026-12-03']) did(H(at(d, '21:00', 25), { text: 'Call Amma', about: 'amma' }));
  for (const h of s.haps()) {
    if (h.effects.some((e) => e.thing === 'deep')) out.push({ ...h, effects: [...h.effects, min('worktime', h.when.minutes!)] });
    if (h.text === 'Dinner with Asha about Goa') out.push({ ...h, effects: [...h.effects, min('people', 110)] });
    if (h.id === 'run@2026-12-17' || h.id === 'longrun@2026-12-13') out.push({ ...h, effects: [...h.effects, min('exercise', h.when.minutes!)] });
  }
  did(H(at('2026-12-17', '14:00', 150), { via: 'read', text: 'Meetings', effects: [min('meetings', 150), min('worktime', 150)] }));
  for (const [d, name, n] of [['2026-12-14', 'Slack', 16], ['2026-12-14', 'Instagram', 9], ['2026-12-15', 'Slack', 12], ['2026-12-15', 'Mail', 14], ['2026-12-16', 'Slack', 10], ['2026-12-16', 'Instagram', 12]] as const) did(H(at(d, '10:40', n), { ...measured, text: name, effects: [min('breaks', n)] }));

  // Moving. The long run carries the distance; the short ones only their time.
  const occ = (rhythm: Id, d: string, c: string, n: number, effects: Effect[] = []) => did(H(at(d, c, n), { ...measured, id: `${rhythm}@${d}`, thing: rhythm, slot: d, effects: [...effects, min('exercise', n)] }));
  [3_000, 3_100, 3_200, 3_300, 3_400, 3_900, 4_400, 4_900, 5_400, 5_800].forEach((m, i) => { occ('longrun', addDays('2026-10-04', 7 * i), '07:00', 45, [reads('10k', m, 'm')]); });
  for (const d of ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16']) occ('run', d, '07:00', 45);
  did(H(at('2026-12-12', '08:00', 60), { ...measured, text: 'Run', effects: [min('exercise', 60)] }));
  did(H(at('2026-12-15', '19:00', 60), { id: 'guitar@2026-12-15', thing: 'guitar', slot: '2026-12-15' }));

  // The body, only watched.
  for (let d = '2026-10-01', i = 0; d <= '2026-12-16'; d = addDays(d, 1), i++) {
    if (dark(d)) continue;
    const night = (d < '2026-11-01' ? 405 : d < '2026-12-07' ? 422 : 437) + WOBBLE[i % 7];
    if (d < '2026-12-14') did(H({ day: d, start: wall(addDays(d, -1), '23:10'), minutes: night }, { ...measured, text: 'Slept', effects: [min('sleep', night)] }));
    did(H({ day: d }, { ...measured, text: 'Steps', effects: [reads('steps', (d < '2026-11-14' ? 7_400 : 8_100) + 40 * WOBBLE[(i * 3) % 7], 'count')] }));
  }
  out.push(T('cycle', 'line', 'Cycle', { page: 'body', line: { unit: 'cycle', shape: 'level', kind: 'body' } }));
  for (const d of ['2026-09-14', '2026-10-12', '2026-11-09', '2026-12-07']) did(H({ day: d }, { text: 'Day one', effects: [reads('cycle', 1, 'cycle')] }));

  // Health that is written down: what is going on, what is taken, what is coming, and papers.
  const body = { about: 'meera', page: 'body' as const };
  out.push(T('asthma', 'note', 'Asthma, mild', { ...body, tagWords: [MEMORY, 'Health'], text: 'since 2019' }), T('inhaler', 'line', 'Inhaler', { ...body, text: 'when needed', line: { unit: 'dose', shape: 'sum', kind: 'body' } }), T('vitamin', 'line', 'Vitamin D', { ...body, line: { unit: 'dose', shape: 'sum', kind: 'body' } }),
    T('vitaminday', 'rhythm', 'Vitamin D', { serves: 'vitamin', give: 'skip', rule: { freq: 'week', on: [0], from: '2026-10-04', at: '09:00' }, does: [reads('vitamin', 1, 'dose')] }),
    T('bloodtest', 'rhythm', 'Blood test', { ...body, rule: { freq: 'month', every: 12, monthDay: 12, from: '2027-08-12' } }),
    T('bloodreport', 'file', 'Blood report', { ...body, made: '2026-08-12T10:00', file: { type: 'application/pdf', size: 184_000 } }), T('prescription', 'file', 'Prescription, Dr Rao', { ...body, made: '2026-08-12T10:05', file: { type: 'image/jpeg', size: 910_000 } }));
  change('dentist', { page: 'body' });

  // The coach's two steps. The first failed two stretches running, so the second is smaller.
  const step = (id: Id, name: string, from: string, more: Partial<Thing>) => out.push(T(id, 'rhythm', name, { by: 'vidura', via: 'worked', serves: 'deep', ...more, rule: { freq: 'day', from, ...(more.closed ? { until: more.closed.slice(0, 10) } : {}) } }));
  step('step1', 'No phone before lunch', '2026-11-17', { state: 'dropped', closed: '2026-12-07T20:00' }); step('step2', 'Phone stays in the hall till 11:00', '2026-12-08', { state: 'open', replaces: 'step1' });
  const kept = (id: Id, from: string, days: string) => { [...days].forEach((c, i) => { const d = addDays(from, i); out.push(H({ day: d }, { id: `${id}@${d}`, thing: id, slot: d, state: c === 'y' ? 'done' : 'skipped' })); }); };
  kept('step1', '2026-11-17', 'ynnynnynnynynnynnynn'); kept('step2', '2026-12-08', 'yyyynyyyyy');

  // The apps of her phone, day by day: what takes her time, when that was, and what is useful (#185).
  const APPS: [Id, string, string][] = [['app:com.instagram.android', 'Instagram', 'apps:takes'], ['app:com.google.android.youtube', 'YouTube', 'apps:takes'], ['app:com.whatsapp', 'WhatsApp', 'apps:useful'], ['app:com.slack', 'Slack', 'apps:useful'], ['app:com.google.android.apps.maps', 'Maps', 'apps:none']];
  for (const [id, name, parent] of APPS) out.push(T(id, 'service', name, { parent, ...measured }));
  for (const [i, [free, work, late]] of ([[45, 15, 0], [60, 0, 20], [50, 0, 0], [55, 15, 25], [90, 0, 0], [70, 0, 35], [65, 20, 25]] as const).entries()) {
    const d = addDays('2026-12-10', i), part = (p: string, all: [number, number, string][]) => out.push({ id: `apps:${d}:${p}`, act: 'reading', by: 'meera', state: 'done', ...measured, when: { day: d }, effects: all.filter((x) => x[1]).map(([a, n]) => min(APPS[a][0], n)), spells: all.filter((x) => x[1]).map(([a, n, c]) => ({ thing: APPS[a][0], at: c, minutes: n })) } as Happening), a = Math.round(free * 0.12) * 5;
    part('free', [[0, a, '20:10'], [1, free - a, '21:20'], [2, 30, '08:15'], [4, 10, '09:00']]); if (dow(d) % 6) part('work', [[0, work, '13:05'], [3, 35, '11:10']]); part('late', [[0, late, '23:20']]);
  }
  // Money before December.
  for (const [day, text, kind, r, goa] of EARLIER) did(H({ day }, { via: 'read', text, effects: pay('account', kind, r, ...(goa ? [{ thing: 'goa', kind: 'serves' as const, n: rs(r), unit: 'INR' }] : [])) }));

  for (const day of PUT) did(H({ day }, { via: 'read', text: 'Mutual fund, monthly', effects: pay('account', 'mf', 5_000) }));
  for (const day of PAID) did(H({ day }, { via: 'read', text: 'Car loan', effects: pay('account', 'loan', EMI) }));
  // Screens in the evenings before last week: only how long, since nobody kept the hours.
  for (let d = '2026-10-19', i = 0; d < '2026-12-07'; d = addDays(d, 1), i++) if (!dark(d)) did(H({ day: d }, { ...measured, text: 'Screens', effects: [min('screen', (d < '2026-11-01' ? 104 : d < '2026-11-16' ? 97 : d < '2026-11-23' ? 86 : 80) + WOBBLE[i % 7])] }));

  // When each task was written down, which is how the pile a month ago can be counted.
  const made: Record<string, string> = { leave: '10-12', flights: '10-12', stay: '10-12', groceries: '10-01', gift: '11-10', flats: '11-14', cousins: '12-02', electricity: '12-17', passport: '12-09', dentist: '12-09', review: '12-07', present: '12-07', appraisal: '12-01', proofs: '12-01', restaurant: '12-02', cake: '12-02', papers: '11-14', clean: '10-01', call: '11-12' };
  for (const [id, d] of Object.entries(made)) change(id, { ...(out.findLast((r) => r.id === id) as Thing | undefined), made: `2026-${d}T10:00` });
  for (const [id, d] of Object.entries({ proud: '09-10', goa: '09-14', home: '11-14', q4: '12-01', bday: '12-02' })) change(id, { made: `2026-${d}T09:00` });
  change('dates', { made: '2026-10-12T10:00', closed: '2026-11-30T21:00' });
  change('electricity', { made: '2026-12-17T08:05', text: 'For November', from: [{ id: 'said1', as: 'said' }], does: pay('account', 'bills', 1_840) });
  did(H(at('2026-12-17', '08:06'), { act: 'comment', thing: 'electricity', text: 'Pay after the salary lands.' }));

  // The home they save for together. Both see what it stands at, on the first of each month; the bonus came in April.
  change('homefund', { made: '2026-01-01T09:00' });
  for (let m = 2, v = 800_000; m <= 12; m++) { v += m === 5 ? 170_000 : 45_000; did(H({ day: `2026-${String(m).padStart(2, '0')}-01` }, { act: 'reading', with: 'arjun', text: 'Home together', effects: [reads('homefund', rs(v), 'INR')] })); }

  // Notes, papers and her own words.
  const note = (id: Id, name: string, day: string, text: string, more: Partial<Thing> = {}) => out.push(T(id, 'note', name, { text, made: `${day}T20:00`, ...more }));
  change('places', { made: '2026-12-15T20:00', text: 'Palolem at sunrise, before the crowds.\n\nThe spice farm near Ponda. Book a day ahead.\n\nThat café in Assagao with the long table.' }); change('balcony', { made: '2026-05-03T20:00' });
  out.push(T('beachmap', 'file', 'beach-map.pdf', { parent: 'places', made: '2026-12-15T20:01', file: { type: 'application/pdf', size: 420_000 } }), T('recipes', 'project', 'Recipes'));
  note('rasam', "Amma's rasam", '2026-12-12', 'Tamarind the size of a lime, two tomatoes, a fistful of dal.', { parent: 'recipes' });
  note('sensitive', 'Questions for the dentist', '2026-12-09', 'Sensitivity on the left side. Is a night guard worth it?', { parent: 'dentist' });
  note('goaplan', 'Goa plan: flights, stay, budget', '2026-09-15', 'Flights in December, the stay by January. Budget 1.2 lakh.', { parent: 'goa' });
  const said = (id: Id, day: string, c: string, text: string) => did(H(at(day, c), { id, act: 'said', text }));
  said('lakh1', '2026-05-02', '19:00', 'Goa should not cost more than a lakh.'); said('lakh2', '2026-09-14', '19:00', 'Make it 1.2 lakh. The stay is dearer in March.');
  said('skipped', '2026-12-06', '09:10', 'Skipped the run. Slept in. No regrets.'); said('regret', '2026-12-12', '21:00', 'I never regret an evening with Asha.'); said('easy', '2026-12-13', '08:20', 'The long run felt easy for the first time.');

  // What is known, by subject.
  const known = (id: Id, about: Id, name: string, day: string, more: Partial<Thing> = {}) => out.push(T(id, 'note', name, { about, tagWords: [MEMORY], made: `${day}T19:00`, ...more }));
  known('amma1', 'amma', 'Her birthday is 4 January.', '2026-10-12'); known('amma2', 'amma', 'She would rather be called than messaged.', '2026-11-02'); known('amma3', 'amma', 'She is up by five and asleep by ten.', '2026-11-09');
  known('goa1', 'goa', 'The Goa fund is ₹1,00,000.', '2026-05-02', { state: 'dropped', from: [{ id: 'lakh1', as: 'said' }] }); known('goa2', 'goa', 'The Goa fund is ₹1,20,000 by 14 March.', '2026-09-14', { replaces: 'goa1', from: [{ id: 'lakh2', as: 'said' }] });
  known('hotstar1', 'hotstar', 'You opened it twice since October.', '2026-12-17', { via: 'worked' });
  for (const id of ['garden', 'garden0']) change(id, { made: id === 'garden' ? '2026-05-03T20:00' : '2026-01-10T20:00' });

  // What Vidura may read, and what is sealed. The values are not here: a record only says that a fact is kept.
  for (const [k, name, on] of [['calendar', 'Calendar', true], ['health', 'Health hub', true], ['mail', 'Mail', false], ['screen', 'Screen time', true]] as const) out.push(T(`reads:${k}`, 'service', name, { state: on ? 'open' : 'dropped' }));
  for (const [k, name] of [['born', 'Date of birth'], ['pan', 'PAN'], ['card', 'Card ending'], ['customer', 'Bank customer number']] as const) out.push(T(`sealed:${k}`, 'known', name, { about: 'meera', sealed: true }));
  return out;
}
