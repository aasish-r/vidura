// Answers sentences until the engine reads them itself. Everything else in the demo is the engine's own: the day, the week,
// tasks, the bell, "What now?" and planning. When `say` is real, this folder goes and the demo is `demoEngine` alone.
import { demoEngine } from '@vidura/engine/demo';
import type { Engine, FutureCard, Out, Row, Turn, ViewName } from '@vidura/engine';

const THU = '2026-12-17';
const row = (id: string, name: string, more: Partial<Row> = {}): Row => ({ id, name, ...more });
const at = (from: string, to?: string) => ({ time: { from, to } });
const task = (id: string) => ({ to: 'task', id }) as const;
const way = (key: string, label: string, button: string, day: Row[], costs: string[], more: Partial<FutureCard> = {}): FutureCard => ({ key, label, button, fits: true, day, costs: costs.map((text) => ({ text, kind: 'moved' })), lines: [], ...more });

/** The evening after "I am going", as it is drawn. */
const EVENING: Out<'changed'> = {
  now: '16:43', sleepAfter: { text: 'Lights out 23:15', note: '7h 30m to 06:45' },
  rows: [
    row('electricity', 'Pay the electricity bill', { right: 'last day', tone: 'attention', go: task('electricity') }),
    row('dinner', 'Dinner', { ...at('18:00'), right: 'was 19:30', tone: 'attention' }),
    row('film', 'Film with Asha', { ...at('19:30', '22:20'), note: 'till 22:20', right: 'new', tone: 'plan', strong: true }),
    row('wind', 'Wind down', at('22:30')),
  ],
  moved: { title: 'Moved off today', rows: [row('review', 'Review: Q4 plan', { right: 'Sat 09:00', tone: 'attention' }), row('call', 'Call Amma', { right: 'Fri 21:00', tone: 'attention' })] },
};
/** The night that followed. The example life stops on Thursday afternoon, so its evening is told here. */
const NIGHT: Out<'night'> = {
  title: 'Thursday, closed', last: row('film', 'Film with Asha', { ...at('19:30'), right: 'Thu 17', tone: 'done' }), next: '2026-12-18',
  parts: [{ key: 'changed', label: 'What changed', text: 'Film with Asha. The review and Amma’s call moved.' }, { key: 'line', label: 'The line it moved', text: 'Deep work, 2h 50m. Your best this month.' }, { key: 'tomorrow', label: 'One thing for tomorrow', text: 'Call Amma at 21:00. It has moved once already.' }],
  words: { text: 'Good film. Tired, but glad I went.', go: { to: 'words', day: THU } },
};
const EVENING_WORDS: Row[] = [
  row('w3', 'Asha wants to see a film tonight. Should I say yes?', { ...at('16:42'), note: 'A question, answered', tone: 'plan' }),
  row('w4', 'I’m going. Re-plan my evening.', { ...at('16:43'), note: 'Changed your day: three things moved', tone: 'plan' }),
  row('w5', 'Good film. Tired, but glad I went.', { ...at('22:31'), note: 'Your words. Kept with the film.', strong: true }),
];
const FILM = 'film';                                               // the one change that only exists here

export function standIn(moment = '2026-12-17T16:42'): Engine {
  const real = demoEngine({ at: Date.parse(`${moment}:00+05:30`) }), clock = moment.split('T')[1], after = moment > '2026-12-18';
  const turns = new Map<string, Turn>(), watchers = new Map<string, Set<(t: Turn) => void>>();
  const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${moment}Z`));
  const keep = (t: Turn) => { turns.set(t.id, t); for (const w of watchers.get(t.id) ?? []) w(t); return t; };

  /** What the drawn answers say, by a word in the sentence. */
  async function answer(id: string, said: string): Promise<Turn> {
    const t: Turn = { id, said, at: `${long}, ${clock}`, state: 'done', became: [] };
    if (/film/i.test(said)) return { ...t, at: `${long}, 16:42`, state: 'choosing', line: 'The film fits, madam, if the review moves to Saturday morning. Otherwise it comes out of tonight’s sleep.', another: true, used: { count: 15, go: { to: 'used', answer: id } }, futures: [
      way('go', 'Go', 'Go, and move the review', [row('f', 'Film with Asha', at('19:30', '22:20'))], ['Saturday morning, for the review', 'Amma’s call moves to Friday', '₹600 from the Goa fund'], { when: 'Tonight' }),
      way('stay', 'Stay in', 'Stay in', [row('r', 'Review done by 19:30. Amma at 21:00.')], ['The evening with Asha'], { when: 'Tonight' }),
    ] };
    if (/drinks/i.test(said)) return { ...t, at: 'Friday 8 January, 17:10', state: 'choosing', line: 'It fits, madam, if tonight’s guitar moves to Sunday.', quote: { intro: 'The last evening out you chose over a plan, 17 December. You said', words: 'Good film. Tired, but glad I went.', go: { to: 'words', day: THU } }, futures: [
      way('go', 'Go', 'Go, and move guitar', [row('d', 'Drinks', at('19:00', '22:30'))], ['Guitar, moved to Sunday 11:00', '₹1,200 from January’s Goa deposit']), way('stay', 'Stay in', 'Stay in', [row('g', 'Guitar as planned')], ['The team. You missed the last two.']),
    ] };
    if (/going|re-?plan/i.test(said)) return { ...t, at: `${long}, 16:43`, line: 'Done, madam. Asha has not been told; that part is yours.', change: 'film', shows: { view: 'changed', in: { change: 'film' } } };
    if (/what now/i.test(said)) return { ...t, line: (await real.once('whatNow', {})).line, shows: { view: 'whatNow', in: {} } };
    if (/week/i.test(said)) {
      const { change } = await real.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' });
      if (change) return { ...t, line: (await real.once('planned', { change })).line, change, shows: { view: 'planned', in: { change } } };
    }
    if (/\bPAN\b/.test(said)) return { ...t, said: 'My PAN is •••••• 234F', state: 'stopped', sealedKind: 'pan', line: 'That looks like a PAN, madam. I stopped it on this phone. Nothing was sent.', question: { text: 'I would use it for one job: recognising your tax papers. No model would see it.', options: [{ key: 'seal', label: 'Seal it' }, { key: 'forget', label: 'Forget it' }] } };
    if (/talk to someone/i.test(said)) return { ...t, state: 'care', line: 'I am glad you said it. I am only a program, and this needs a person.', care: { stay: 'Stay here a while', danger: 'If you are in danger right now, call 112.', calls: [{ name: 'Call 14416', tel: '14416', note: 'Tele-MANAS. Free, day and night, in many Indian languages.' }] } };
    if (/\d/.test(said)) return { ...t, line: '₹400, food, today.', change: 'lunch', became: [row('e', 'Lunch with the team', { note: 'Food', right: '₹400', go: { to: 'entries' } })] };
    return { ...t, state: 'kept', line: 'Kept.' };
  }

  /** What the engine's own answer becomes where the evening is told here. */
  const told = <K extends ViewName>(view: K, input: unknown, out: Out<K>): Out<K> => {
    const day = (input as { day?: string }).day;
    if (view === 'changed' && (input as { change: string }).change === FILM) return EVENING as Out<K>;
    if (after && view === 'night' && day === THU) return NIGHT as Out<K>;
    if (after && view === 'words' && day === THU) { const w = out as Out<'words'>; return { ...w, rows: [...w.rows, ...EVENING_WORDS] } as Out<K>; }
    return out;
  };
  return {
    status: (draw) => real.status(draw),
    watch(view, input, draw) {
      const id = view === 'turn' ? (input as { id: string }).id : '', mine = turns.get(id);
      if (!mine) return real.watch(view, input, (out) => draw(told(view, input, out)));
      const all = watchers.get(id) ?? new Set(), hear = draw as (t: Turn) => void;
      watchers.set(id, all.add(hear));
      queueMicrotask(() => hear(turns.get(id)!));
      return () => { all.delete(hear); };
    },
    once: async (view, input) => told(view, input, await real.once(view, input)),
    async run(c) {
      if (c.do === 'undo' && c.change === FILM) return { ok: true, line: 'Back as it was.' };
      const was = c.do === 'choose' ? turns.get(c.turn) : undefined;
      if (c.do !== 'choose' || !was) return real.run(c);
      if (c.key === 'go') keep({ ...(await answer(was.id, 'I’m going')), said: was.said });
      else keep({ ...was, state: 'done', futures: undefined, question: undefined, line: c.key === 'stay' ? 'Then nothing moves.' : 'Done.' });
      return { ok: true };
    },
    async say(text, _here, onStep, id = crypto.randomUUID()) {
      const had = turns.get(id);
      if (had) return had;
      await new Promise((r) => setTimeout(r, 300));
      const t = keep(await answer(id, text));
      onStep?.({ ...t, line: undefined });
      await new Promise((r) => setTimeout(r, 200));
      return t;
    },
  };
}
