// The rules for every number that leaves the server: which groups are too small to show, and how the coin is taken out again.
// Kept here and not on the owner's page, so that a mistake on the page cannot undo them. docs/measuring/how.md has the reasons.

/** The month as people write it, 2026-12. All of our days and months are UTC, as the limits are. */
export const monthOf = (now: number): string => new Date(now).toISOString().slice(0, 7);

// ---- What a person costs, in steps

/** What one ticket costs that was GIVEN, in hundredths of a cent, on average. A device takes tickets in handfuls and throws the rest away at midnight, so
 *  this is less than the price of a call. Reckoned from docs/research/r4.md, 3.9; the relay's sums will say how far off it is. */
export const WEIGHT = { read: 2, words: 60, paper: 2 } as const;
/** A person's month, in hundredths of a cent: below 25 cents is step 0, then below 50, 1, 2, 4 and 8 dollars, and above. */
export const COST_STEPS = [2_500, 5_000, 10_000, 20_000, 40_000, 80_000] as const;
export const stepOf = (weight: number): number => { const i = COST_STEPS.findIndex((x) => weight < x); return i < 0 ? COST_STEPS.length : i; };

// ---- Time taken, as counts in steps, so that the middle can be read without keeping a single call

export const TIME_STEPS = [250, 500, 1000, 1500, 2000, 3000, 4500, 7000, 12_000, 20_000] as const;   // milliseconds; the eleventh step is everything above
export const timeStep = (ms: number): number => { const i = TIME_STEPS.findIndex((x) => ms < x); return i < 0 ? TIME_STEPS.length : i; };

// ---- Small groups

/** A split of people shows no group smaller than this. */
export const GROUP = 20;
/** A question shows nothing below this many answers. There it is right to within 20 in 100. */
export const ANSWERS = 100;
/** Rounded down to tens, or 'few'. 'few' may be nobody: that is not said either. */
export const group = (n: number): number | 'few' => (n < GROUP ? 'few' : Math.floor(n / 10) * 10);

export interface Share { answers: number; share: number; margin: number }
/** The true share of yes in per cent, after the coin that turns one answer in four round. `margin`: right to within this, 95 times in 100. */
export function share(yes: number, no: number): Share | 'few' {
  const n = yes + no; if (n < ANSWERS) return 'few';
  const seen = yes / n, clamp = (x: number) => Math.min(100, Math.max(0, x));
  return { answers: Math.floor(n / 10) * 10, share: Math.round(clamp((seen - 1 / 4) / (1 / 2) * 100)), margin: Math.ceil(1.96 * Math.sqrt(seen * (1 - seen) / n) / (1 / 2) * 100) };
}
