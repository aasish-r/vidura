// A stand-in for the engine until @vidura/engine/host is here. It answers with what the drawn screens show and keeps no
// records: choosing, undoing and ticking change a few flags. Delete this folder when the engine arrives.
import type { Engine, FutureCard, In, Out, Row, Status, Strip, Turn, ViewName } from '@vidura/engine';

const THU = '2026-12-17', FRI = '2026-12-18';
const row = (id: string, name: string, more: Partial<Row> = {}): Row => ({ id, name, ...more });
const at = (from: string, to?: string) => ({ time: { from, to } });
const strip = (spoken: string, ...parts: [Strip['parts'][number]['kind'], number][]): Strip => ({ spoken, parts: parts.map(([kind, share]) => ({ kind, share })) });
const task = (id: string) => ({ to: 'task', id }) as const;

const STRIPS = {
  fri: strip('Friday: sleep to 06:45, a run, work, guitar at 19:00, free after 20:00.', ['sleep', 405], ['free', 15], ['own', 45], ['free', 105], ['work', 480], ['free', 90], ['own', 60], ['free', 195], ['sleep', 45]),
  sat: strip('Saturday: sleep to 07:30, flats at 11:00, the rest free.', ['sleep', 450], ['free', 210], ['own', 90], ['free', 660], ['sleep', 30]),
  sun: strip('Sunday: sleep to 06:30, a long run, groceries at 17:00, lights out at 23:00.', ['sleep', 390], ['free', 30], ['own', 90], ['free', 510], ['own', 60], ['free', 300], ['sleep', 60]),
};
const evening = [row('review', 'Review: Q4 plan', { ...at('18:00', '19:30'), right: '90 min', strong: true, go: task('review') }), row('dinner', 'Dinner', at('19:30')), row('call', 'Call Amma', { ...at('21:00'), go: task('call') }), row('wind', 'Wind down', at('22:30'))];
const filmEvening = [row('dinner', 'Dinner', { ...at('18:00'), right: 'was 19:30', tone: 'attention' }), row('film', 'Film with Asha', { ...at('19:30', '22:20'), note: 'till 22:20', right: 'new', tone: 'plan', strong: true }), row('wind', 'Wind down', at('22:30'))];
const bill = row('electricity', 'Pay the electricity bill', { right: 'last day', tone: 'attention', go: task('electricity') });
const lightsOut = { text: 'Lights out 23:15', note: '7h 30m to 06:45' };

const way = (key: string, label: string, button: string, day: Row[], costs: string[], more: Partial<FutureCard> = {}): FutureCard => ({ key, label, button, fits: true, day, costs: costs.map((text) => ({ text, kind: 'moved' })), lines: [], ...more });

const undone = new Set<string>(), ticked = new Set<string>();
let hotstar: string | undefined;
const turns = new Map<string, Turn>();
const watchers = new Set<() => void>();
const tell = () => { for (const w of watchers) w(); };

export function standIn(moment = '2026-12-17T16:40'): Engine {
  const [today, clock] = moment.split('T'), friday = today === FRI;
  const went = () => [...turns.values()].some((t) => t.change === 'film' && t.state === 'done') && !undone.has('film');
  const tick = (id: string): Partial<Row> => (ticked.has(id) ? { tick: 'done', tone: 'done' } : { tick: 'open' });
  const t = (id: string, name: string, right: string, more: Partial<Row> = {}) => row(id, name, { right, go: task(id), ...more, ...tick(id) });

  const views: { [K in ViewName]?: (i: In<K>) => Out<K> } = {
    day: ({ day }) => {
      if (day === FRI) return {
        title: 'Friday 18 December', line: 'Amma at nine this evening, madam. She has waited a day already.', isToday: friday, ...(friday ? { now: clock } : {}),
        sleptBefore: { out: 'Lights out 23:20', text: 'Slept 7h 15m', up: 'Up 06:35', known: true, go: { to: 'night', day: THU } },
        above: [], today: [], below: [row('deep', 'Deep work', at('09:30')), row('call', 'Call Amma', { ...at('21:00'), strong: true, right: 'from Thursday', tone: 'attention', go: task('call') })],
      };
      if (day !== THU) return { title: day, isToday: day === today, sleptBefore: { text: 'Last night · not seen', known: false }, above: [], today: [], below: [], empty: 'Nothing is fixed today.' };
      return {
        title: 'Thursday 17 December', line: 'One review stands between you and a free evening, madam.', isToday: today === THU, ...(today === THU ? { now: clock } : {}),
        sleptBefore: { text: 'Slept 7h 20m', up: 'Up 06:30', known: true, go: { to: 'night', day: '2026-12-16' } },
        above: [row('run', 'Run', { ...at('07:00'), right: '5.2 km', tone: 'done' }), row('deep', 'Deep work', { ...at('09:30'), right: '2h 50m', tone: 'done' }), row('meet', 'Meetings', { ...at('14:00'), tone: 'done' })],
        today: ticked.has('electricity') ? [] : [bill], below: went() ? filmEvening : evening, sleepAfter: lightsOut,
        rest: { text: '3 days', rows: [
          { ...row(FRI, 'Fri 18', { note: 'Run 07:00 · Guitar 19:00', go: { to: 'day', day: FRI } }), strip: STRIPS.fri },
          { ...row('sat', 'Sat 19', { note: 'Shortlist three flats 11:00', go: { to: 'day', day: '2026-12-19' } }), strip: STRIPS.sat },
          { ...row('sun', 'Sun 20', { note: 'Long run 07:00 · Groceries 17:00', go: { to: 'day', day: '2026-12-20' } }), strip: STRIPS.sun },
        ], next: { name: 'Next week', text: '2 placed, 5 without a day', button: 'Place them', say: 'Plan my week' } },
      };
    },
    week: () => {
      type D = Out<'week'>['days'][number];
      const b = (id: string, name: string, from: number, minutes: number, kind: D['blocks'][number]['kind'], time: string, go?: Row['go']) => ({ id, name, at: from, minutes, kind, time, go });
      const day = (d: number, label: string, long: string, sleep: [string, number], isAhead: boolean, rest: D['blocks'], more: Partial<D> = {}, last = true): D => ({
        day: `2026-12-${d}`, label: `${label} ${d}`, name: `${long} ${d} December`, isToday: d === 17, past: d < 17, go: { to: 'day', day: `2026-12-${d}` }, strip: d === 19 ? STRIPS.sat : d === 20 ? STRIPS.sun : STRIPS.fri,
        blocks: [b(`s${d}`, sleep[0], 0, sleep[1], isAhead ? 'sleepAhead' : 'sleep', '05:00'), ...rest, ...(last ? [b(`e${d}`, 'Sleep', 1095, 45, d < 17 ? 'sleep' : 'sleepAhead', '23:15')] : [])], ...more });
      const run = b('run', 'Run', 120, 60, 'done', '07:00 to 08:00'), work = b('work', 'Work', 270, 480, 'done', '09:30 to 17:30');
      return {
        title: 'Week of 14 December', line: 'Tuesday night ran short, madam. The rest of the week still fits.', from: '05:00', to: '24:00', minutes: 1140, now: { day: THU, at: 697 },
        hours: [6, 9, 12, 15, 18, 21].map((h) => ({ at: (h - 5) * 60, label: String(h).padStart(2, '0') })),
        days: [
          day(14, 'M', 'Monday', ['7h 10', 90], false, [run, work]), day(15, 'T', 'Tuesday', ['7h 30', 90], false, [work, b('g', 'Guitar', 900, 60, 'done', '20:00 to 21:00')], {}, false),
          day(16, 'W', 'Wednesday', ['6h 40', 90], false, [run, work], { shortNight: 'Slept 6h 40m' }),
          day(17, 'T', 'Thursday', ['7h 20', 90], false, [run, work, b('r', 'Review', 780, 90, 'new', '18:00 to 19:30', task('review')), b('a', 'Amma', 960, 25, 'planned', '21:00 to 21:25', task('call'))]),
          day(18, 'F', 'Friday', ['7h 30', 105], true, [b('work', 'Work', 270, 480, 'planned', '09:30 to 17:30'), b('g', 'Guitar', 900, 60, 'planned', '20:00 to 21:00')]),
          day(19, 'S', 'Saturday', ['8h 15', 150], true, [b('run', 'Run', 180, 60, 'planned', '08:00 to 09:00'), b('as', 'Asha', 480, 120, 'new', '13:00 to 15:00')]),
          day(20, 'S', 'Sunday', ['7h 15', 90], true, [b('run', 'Long run', 120, 120, 'planned', '07:00 to 09:00')]),
        ],
        noDay: { count: 2, text: 'Not placed yet: Passport form, Book the dentist' },
      };
    },
    night: () => ({
      title: 'Thursday, closed', last: row('film', 'Film with Asha', { ...at('19:30'), right: 'Thu 17', tone: 'done' }), next: FRI,
      parts: [{ key: 'changed', label: 'What changed', text: 'Film with Asha. The review and Amma’s call moved.' }, { key: 'line', label: 'The line it moved', text: 'Deep work, 2h 50m. Your best this month.' }, { key: 'tomorrow', label: 'One thing for tomorrow', text: 'Call Amma at 21:00. It has moved once already.' }],
      words: { text: 'Good film. Tired, but glad I went.', go: { to: 'words', day: THU } },
    }),
    words: () => ({ title: 'Thursday 17 December', rows: [
      row('w1', 'Remind me to pay the electricity bill today.', { ...at('08:05'), note: 'Became a task', tone: 'plan', go: task('electricity') }),
      row('w2', 'Lunch with the team, 400.', { ...at('13:10'), note: 'Became an entry: ₹400, food', tone: 'plan', go: { to: 'entries' } }),
      row('w3', 'Asha wants to see a film tonight. Should I say yes?', { ...at('16:42'), note: 'A question, answered', tone: 'plan', go: { to: 'said', id: 'w3' } }),
      row('w4', 'I’m going. Re-plan my evening.', { ...at('16:43'), note: 'Changed your day: three things moved', tone: 'plan', go: { to: 'said', id: 'w4' } }),
      row('w5', 'Good film. Tired, but glad I went.', { ...at('22:31'), note: 'Your words. Kept with the film.', strong: true, go: { to: 'said', id: 'w5' } }),
    ] }),
    said: ({ id }) => ({ when: 'Thursday, 22:31', said: 'Good film. Tired, but glad I went.', editable: true, became: [], onlyWords: id === 'w5' }),
    turn: ({ id }) => turns.get(id)!,
    couldSay: ({ here }) => ({
      hint: here?.to === 'task' ? 'Comment, attach, or tell Vidura' : here?.to === 'week' ? 'Move my run to evenings on Fridays' : 'Tell Vidura, or ask',
      could: ['What now?', 'Plan my week', 'Should I say yes to a film tonight?', 'Lunch with the team, 400', 'What do you know about me?', 'What can you do?'],
    }),
    whatNow: () => ({
      line: 'The electricity bill, madam. Five minutes, and today is its last day.', left: 'That still leaves fifty minutes clear before the review at 18:00.',
      can: [row('electricity', 'Pay the electricity bill', { note: '5 minutes', go: task('electricity') }), row('passport', 'Passport form', { note: '20 minutes, due Monday' })], shut: [row('dentist', 'Book the dentist', { note: 'The clinic shut at 16:00' })],
    }),
    changed: () => ({ now: '16:43', rows: [bill, ...filmEvening], sleepAfter: lightsOut, moved: { title: 'Moved off today', rows: [row('review', 'Review: Q4 plan', { right: 'Sat 09:00', tone: 'attention' }), row('call', 'Call Amma', { right: 'Fri 21:00', tone: 'attention' })] } }),
    planned: () => ({
      title: 'Week of 21 December, new this evening', line: 'Six placed, madam. One does not fit.', undo: 'Undo all six',
      placed: ([['Mon 21', 'Ask for leave, 12 to 16 March', '09:15'], ['Mon 21', 'Passport form', '19:00'], ['Tue 22', 'Book the dentist', '13:30'], ['Wed 23', 'Book the stay', '20:00'], ['Thu 24', 'Gift for Amma', '18:30'], ['Sat 26', 'Book the flights', '10:00']]).map(([d, name, right]) => row(name, name, { right, tone: 'plan', time: { from: d } })),
      out: [{ row: row('proofs', 'Investment proofs', { right: 'due 8 Jan', note: 'Two hours. No gap that size is free this week.' }), futures: [way('tue', 'Tuesday 19:00', 'Tuesday', [], ['Guitar, this week']), way('next', 'Next week', 'Next week', [], ['Three days of slack before the 8th'])] }],
    }),
    tasks: ({ side }) => ({
      counts: { work: 4, personal: 10 }, line: side === 'work' ? 'Four at work, madam. Only the review is due today.' : 'Ten of your own, madam. Three more than a month ago.',
      groups: side === 'work' ? [
        { id: 'q4', name: 'Q4 plan', kind: 'project', rows: [t('review', 'Review: Q4 plan', 'today 18:00', { tone: 'attention' }), t('present', 'Present to the team', 'Tue 22')] },
        { id: 'own', name: 'On their own', kind: '2 tasks', rows: [t('appraisal', 'Appraisal self-review', 'Fri'), t('proofs', 'Investment proofs', 'due 8 Jan')] },
      ] : [
        { id: 'goa', name: 'Goa trip', kind: 'goal', go: { to: 'goal', id: 'goa' }, rows: [t('leave', 'Ask for leave, 12 to 16 March', 'Mon 21'), t('flights', 'Book the flights', 'no day'), t('stay', 'Book the stay', 'no day')] },
        { id: 'home', name: 'Home together', kind: 'goal', go: { to: 'goal', id: 'home' }, rows: [t('flats', 'Shortlist three flats', 'Sat')] },
        { id: 'bday', name: 'Amma’s birthday dinner', kind: '4 Jan', rows: [t('cousins', 'Tell the cousins', 'by Mon 28')] },
        { id: 'own', name: 'On their own', kind: '6 tasks', rows: [t('electricity', 'Pay the electricity bill', 'today, last day', { tone: 'attention' }), t('passport', 'Passport form', 'no day, due Mon', { tone: 'attention' }), t('gift', 'Gift for Amma', 'by 4 Jan'), t('dentist', 'Book the dentist', 'no day'), t('groceries', 'Groceries', 'Sun, weekly')] },
      ],
    }),
    task: ({ id }) => id !== 'electricity' ? { title: 'Review: Q4 plan', done: false, notes: [{ text: 'Today at 18:00, 90 minutes.' }], facts: [{ label: 'For', value: 'Q4 plan' }], thread: [], buttons: [{ key: 'done', label: 'Done' }, { key: 'not-today', label: 'Not today' }] } : {
      title: 'Pay the electricity bill', done: false, notes: [{ text: 'Today is the last day.' }], line: 'It ticks itself when the payment shows in your mail, madam.',
      facts: [{ label: 'Amount', value: '₹1,840' }, { label: 'Due', value: 'Today, 17 December' }, { label: 'For', value: 'November' }], source: { text: 'Read on this phone from the electricity board’s mail of 3 December.' },
      thread: [{ who: 'You', when: '3 Dec', text: 'Pay after the salary lands.' }], buttons: [{ key: 'done', label: 'I have paid it' }, { key: 'not-today', label: 'Not today' }],
    },
    bell: () => ({
      line: hotstar ? 'One thing left.' : 'Two things. Nothing else needs you today.', tasks: [row('passport', 'Passport form: no day yet', { right: 'due Monday', strong: true, go: task('passport') })],
      questions: [{ id: 'hotstar', when: 'Decide today', title: hotstar === 'lapse' ? 'Hotstar lapses tomorrow' : 'Hotstar renews tomorrow', guess: 'Vidura’s guess is sealed until you choose.', futures: [
        way('renew', 'Renew', 'Renew', [row('r', 'Hotstar for another year')], ['₹1,499, out of December’s Goa deposit'], { next: 'Nothing to do. It renews itself.' }),
        way('lapse', 'Let it lapse', 'Let it lapse', [row('l', 'The Goa fund stays whole')], ['Hotstar. You opened it twice since October.'], { next: 'You cancel it on their page. I will keep the reminder.' }),
      ], ...(hotstar ? { decided: { change: 'hotstar', guess: { text: 'Let it lapse', right: Array.from({ length: 20 }, (_, i) => i !== 6), note: 'Right 19 of the last 20, on renewals under ₹2,000.' }, offer: { id: 'stop', line: 'Should I stop asking about these, madam? I would still check one in twenty.', options: [{ key: 'stop', label: 'Stop asking' }, { key: 'keep', label: 'Keep asking' }] } } } : {}) }],
    }),
  };

  const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${today}T00:00Z`));
  const status = (): Status => ({ ready: true, first: false, sync: 'none', waiting: 0, forgets: true, moment: `${long}, ${clock}`, bell: friday ? 0 : hotstar ? 1 : 2, address: 'madam', initial: 'M', locale: 'en-IN', dayAt: today });

  /** What the drawn answers say, by a word in the sentence. */
  function answer(id: string, said: string): Turn {
    const t: Turn = { id, said, at: `${long}, ${clock}`, state: 'done', became: [] };
    if (/film/i.test(said)) return { ...t, at: `${long}, 16:42`, state: 'choosing', line: 'The film fits, madam, if the review moves to Saturday morning. Otherwise it comes out of tonight’s sleep.', another: true, used: { count: 15, go: { to: 'used', answer: id } }, futures: [
      way('go', 'Go', 'Go, and move the review', [row('f', 'Film with Asha', at('19:30', '22:20'))], ['Saturday morning, for the review', 'Amma’s call moves to Friday', '₹600 from the Goa fund'], { when: 'Tonight' }),
      way('stay', 'Stay in', 'Stay in', [row('r', 'Review done by 19:30. Amma at 21:00.')], ['The evening with Asha'], { when: 'Tonight' }),
    ] };
    if (/drinks/i.test(said)) return { ...t, at: 'Friday 8 January, 17:10', state: 'choosing', line: 'It fits, madam, if tonight’s guitar moves to Sunday.', quote: { intro: 'The last evening out you chose over a plan, 17 December. You said', words: 'Good film. Tired, but glad I went.', go: { to: 'words', day: THU } }, futures: [
      way('go', 'Go', 'Go, and move guitar', [row('d', 'Drinks', at('19:00', '22:30'))], ['Guitar, moved to Sunday 11:00', '₹1,200 from January’s Goa deposit']), way('stay', 'Stay in', 'Stay in', [row('g', 'Guitar as planned')], ['The team. You missed the last two.']),
    ] };
    if (/going|re-?plan/i.test(said)) return { ...t, at: `${long}, 16:43`, line: 'Done, madam. Asha has not been told; that part is yours.', change: 'film', shows: { view: 'changed', in: { change: 'film' } } };
    if (/what now/i.test(said)) return { ...t, line: 'The electricity bill, madam. Five minutes, and today is its last day.', shows: { view: 'whatNow', in: {} } };
    if (/week/i.test(said)) return { ...t, at: 'Sunday, 19:05', line: 'Six placed, madam. One does not fit.', change: 'week', shows: { view: 'planned', in: { change: 'week' } } };
    if (/\bPAN\b/.test(said)) return { ...t, said: 'My PAN is •••••• 234F', state: 'stopped', sealedKind: 'pan', line: 'That looks like a PAN, madam. I stopped it on this phone. Nothing was sent.', question: { text: 'I would use it for one job: recognising your tax papers. No model would see it.', options: [{ key: 'seal', label: 'Seal it' }, { key: 'forget', label: 'Forget it' }] } };
    if (/talk to someone/i.test(said)) return { ...t, state: 'care', line: 'I am glad you said it. I am only a program, and this needs a person.', care: { stay: 'Stay here a while', danger: 'If you are in danger right now, call 112.', calls: [{ name: 'Call 14416', tel: '14416', note: 'Tele-MANAS. Free, day and night, in many Indian languages.' }] } };
    if (/\d/.test(said)) return { ...t, line: '₹400, food, today.', change: id, became: [row('e', 'Lunch with the team', { note: 'Food', right: '₹400', go: { to: 'entries' } })] };
    return { ...t, state: 'kept', line: 'Kept.' };
  }

  return {
    watch(view, input, draw) {
      const go = () => { const out = (views[view] as ((i: typeof input) => Out<typeof view>) | undefined)?.(input); if (out) draw(out); };
      watchers.add(go);
      queueMicrotask(go);
      return () => { watchers.delete(go); };
    },
    once: async (view, input) => (views[view] as (i: typeof input) => Out<typeof view>)(input),
    async run(c) {
      let line: string | undefined, change: string | undefined;
      if (c.do === 'undo') { undone.add(c.change); if (c.change === 'hotstar') hotstar = undefined; line = 'Back as it was.'; }
      if (c.do === 'tick') { if (c.done) ticked.add(c.id); else ticked.delete(c.id); change = `tick-${c.id}`; }
      if (c.do === 'answer' && c.id === 'hotstar') { hotstar = c.key; change = 'hotstar'; }
      if (c.do === 'choose') {
        const was = turns.get(c.turn);
        if (was && c.key === 'go') turns.set(c.turn, { ...answer(c.turn, 'I’m going'), said: was.said });
        else if (was) turns.set(c.turn, { ...was, state: 'done', futures: undefined, question: undefined, line: c.key === 'stay' ? 'Then nothing moves.' : 'Done.' });
      }
      tell();
      return { ok: true, line, change };
    },
    async say(text, _here, onStep, id = crypto.randomUUID()) {
      const had = turns.get(id);
      if (had) return had;
      await new Promise((r) => setTimeout(r, 300));
      const t = answer(id, text);
      turns.set(id, t);
      onStep?.({ ...t, line: undefined });
      await new Promise((r) => setTimeout(r, 200));
      tell();
      return t;
    },
    status(draw) { const go = () => draw(status()); watchers.add(go); queueMicrotask(go); return () => { watchers.delete(go); }; },
  };
}
