// The rules for every number that leaves the server: which groups are too small to show, and how the coin is taken out again.
// Kept here and not on the owner's page, so that a mistake on the page cannot undo them. docs/measuring/how.md has the reasons.

/** The month as people write it, 2026-12. All of our days and months are UTC, as the limits are. */
export const monthOf = (now: number): string => new Date(now).toISOString().slice(0, 7);
/** The quarter, 2026-4. Answers are added up by quarters only. */
export const quarterOf = (now: number): string => { const d = new Date(now); return `${d.getUTCFullYear()}-${Math.floor(d.getUTCMonth() / 3) + 1}`; };

// ---- How much a person uses, in steps

/** What a ticket of each kind weighs, and where each step of a month begins. The figures are the owner's and not public: they come as the secret USE_STEPS.
 *  Step 0 is always "no ticket". Without the secret there is one more step, for everybody who took one. */
export interface Steps { read: number; words: number; paper: number; at: number[] }
const PLAIN: Steps = { read: 1, words: 1, paper: 1, at: [1] };
export function stepsFrom(secret: string | undefined): Steps {
  if (!secret) return PLAIN; const s = JSON.parse(secret) as Steps, whole = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
  if (![s.read, s.words, s.paper].every(whole) || !Array.isArray(s.at) || s.at[0] !== 1 || !s.at.every((x, i) => whole(x) && (!i || x > s.at[i - 1]))) throw new Error('USE_STEPS is not right');
  return s;
}
export const stepOf = (at: readonly number[], weight: number): number => { const i = at.findIndex((x) => weight < x); return i < 0 ? at.length : i; };

// ---- Time taken, as counts in steps, so that the middle can be read without keeping a single call

export const TIME_STEPS = [250, 500, 1000, 1500, 2000, 3000, 4500, 7000, 12_000, 20_000] as const;   // milliseconds; the eleventh step is everything above
export const timeStep = (ms: number): number => { const i = TIME_STEPS.findIndex((x) => ms < x); return i < 0 ? TIME_STEPS.length : i; };

// ---- Small groups

/** A split of people shows no group smaller than this. */
export const GROUP = 20;
/** On neither side of a split may stand fewer than this. */
export const SIDE = 10;
/** A plain question shows nothing below 50 answers, one with the coin nothing below 100. There both are right to within 15 and 20 in 100. */
export const ANSWERS = { product: 50, life: 100 } as const;
/** Rounded down to tens, or 'few'. 'few' may be nobody: that is not said either. */
export const group = (n: number): number | 'few' => (n < GROUP ? 'few' : Math.floor(n / 10) * 10);

/** What the door says of a month that is over: how many used Vidura in it, and how many came in it. Totals, and nothing about anyone. */
export interface People { month: string; people: number; came: number }
/** At least so many people were there between two quarters, both counted: the most of any one month. A month nobody told us of has none, so then nothing is shown. */
export const peopleIn = (months: readonly People[], from: string, to = from): number => Math.max(0, ...months.filter((m) => { const q = quarterOf(Date.parse(`${m.month}-01`)); return q >= from && q <= to; }).map((m) => m.people));

/** `share`: of 100, how many yes. `margin`: right to within this, 95 times in 100. Where fewer than ten stand on one side, only which side that is. */
export type Share = { answers: number; share: number; margin: number } | { answers: number; share: 'few yes' | 'few no' };
/** `people`: how many can have answered. Anybody can send an answer, so whoever reads the sums could send 49 of their own and see what the fiftieth was. Where there
 *  are more answers than people, somebody did, and there is nothing to see. One device answers for a person, and a question comes round after 91 days, so one answer for each person is the most. */
export function share(yes: number, no: number, about: keyof typeof ANSWERS, people: number): Share | 'few' {
  const n = yes + no; if (n < ANSWERS[about] || n > people) return 'few';
  const seen = yes / n, answers = Math.floor(n / 10) * 10, off = 196 * Math.sqrt(seen * (1 - seen) / n);
  if (about === 'product') return yes < SIDE ? { answers, share: 'few yes' } : no < SIDE ? { answers, share: 'few no' } : { answers, share: Math.round(seen * 100), margin: Math.ceil(off) };
  // One answer in four was turned round. Of many, that can be taken out again.
  return { answers, share: Math.round(Math.min(100, Math.max(0, (seen - 1 / 4) * 200))), margin: Math.ceil(off * 2) };
}
