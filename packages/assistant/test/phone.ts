// A small engine for tests: it keeps records in a list, and one change for each turn, under the turn's id.
import { CHOICE, CHOICE_FIVE, COSTS } from '../src/choice-lines.ts';
import { setCosts } from '../src/costs.ts';
import { LINES as CORE, setChoice } from '../src/lines.ts';
import type { Deed, Reading } from '../src/acts.ts';
import { act, type Act, type Verb } from '../src/acts.ts';
import type { Hands, Me, Named, Reply } from '../src/hands.ts';
import type { JobName } from '../src/jobs.ts';

// What is said about a choice comes with what weighs one. The tests that weigh without a turn have it from here.
setChoice(CHOICE, CHOICE_FIVE); setCosts(COSTS);
/** Every line, wherever it is kept. */
export const LINES = { ...CORE, ...CHOICE };

export const reading = (...acts: [Verb, Partial<Act>?][]): Reading => ({ acts: acts.map(([v, more]) => act(v, more)), unsure: 'none' });
export const me: Me = {
  now: '2026-12-17T16:40', today: '2026-12-17', zone: 'Asia/Kolkata', currency: 'INR', country: 'IN', address: 'madam', name: 'Meera', hours: 'Mon-Fri 09:30-18:00', rules: [],
  people: [{ id: 'p1', name: 'Asha', is: 'close friend' }, { id: 'p2', name: 'Kiran', is: 'brother' }], places: ['Indiranagar'],
  open: [{ id: 't1', name: 'Review: Q4 plan' }, { id: 't2', name: 'Passport form' }, { id: 't3', name: 'Call Amma' }, { id: 't4', name: 'Call the plumber', note: 'Saturday' }],
};
export class Engine {
  changes: { id: string; deeds: Deed[]; gone?: boolean }[] = [];
  sent: { job: JobName; input: Record<string, string | undefined> }[] = [];
  steps: unknown[] = [];
  answers: Partial<Record<JobName, unknown>>;
  down?: Exclude<Reply, { ok: true }>['why'];
  crash?: 'before' | 'after';
  more: Partial<Hands> = {};
  constructor(answers: Partial<Record<JobName, unknown>> = {}) { this.answers = { ...('weigh' in answers ? { sort: { kind: 'everyday' } } : {}), ...answers }; }
  get live() { return this.changes.filter((c) => !c.gone); }
  hands(id = 'turn-1', who: Partial<Me> = {}): Hands {
    const m = { ...me, ...who };
    return {
      me: m,
      f: { money: (n, c) => `${c === 'INR' ? '₹' : `${c} `}${(n / 100).toLocaleString('en-IN')}`, minutes: (n) => `${n} minutes`, amount: (n, u) => `${n} ${u}`, day: (d) => ({ '2026-12-17': 'today', '2026-12-18': 'tomorrow', '2026-12-16': 'yesterday', '2026-12-19': 'Saturday' })[d] ?? d, clock: (c) => c.slice(-5) },
      send: async (job, input) => { this.sent.push({ job, input }); if (this.down) return { ok: false, why: this.down }; return job in this.answers ? { ok: true, out: structuredClone(this.answers[job]) } : { ok: false, why: 'broken' }; },
      find: async (words) => { const w = words.toLowerCase().split(/\s+/); return m.open.filter((o: Named) => w.some((x) => x.length > 3 && o.name.toLowerCase().includes(x))); },
      commit: async (deeds, instead) => {
        if (this.crash === 'before') { this.crash = undefined; throw new Error('the app was closed'); }
        const had = this.changes.find((c) => c.id === id); if (!had) { for (const c of this.changes) if (c.id === instead) c.gone = true; this.changes.push({ id, deeds }); }   // the same turn twice is one change
        if (this.crash === 'after') { this.crash = undefined; throw new Error('the app was closed'); }
        return { change: id, placed: 3, left: 1 };
      },
      undo: async () => { const last = this.live.at(-1); if (last) last.gone = true; return { is: last ? 'done' : 'nothing' }; },
      futures: async () => null, givesWay: async () => '', look: async () => ({ found: [], sums: [], missing: [] }), step: (a) => { this.steps.push(a); }, ...this.more,
    };
  }
}
