// The gentle tone of a reminder, made here by arithmetic: no recording, and nobody else's sound (docs/decisions/253). One short phrase goes round for a minute, softly at first and then louder.
// The phone plays it from a file that `apps/android/tone.ts` makes of this; an open page makes it while it rings.

/** So long it rings at most. The file ends there by itself, so nothing has to be awake to stop it. */
export const LASTS = 58;
/** Softly from the first second on, full after about half a minute, and no click at the end. Between 0 and 1, `t` in seconds. */
const SOFT = 0.1, FULL = 35, ENDS = 2;
export const swell = (t: number): number => (t < 0 || t >= LASTS ? 0 : SOFT * (1 / SOFT) ** Math.min(1, t / FULL) * Math.min(1, t / 0.05, (LASTS - t) / ENDS));

/** One phrase: how long it is, and its strokes. `at` and `long` in seconds, `hz` the note, `parts`: [times the note, how loud, how much sooner it is gone]. */
export interface Phrase { seconds: number; rises: number; notes: { at: number; hz: number; loud: number; long: number }[]; parts: [times: number, loud: number, gone: number][] }
/** A singing bowl, struck softly every two seconds. The owner chose it out of three on 1 January 2027. */
export const TONE: Phrase = { seconds: 8, rises: 0.012, parts: [[1, 1, 1], [1.004, 0.5, 1], [2.71, 0.45, 1.8], [5.15, 0.16, 3.5]], notes: [[0, 523.25, 1], [2, 659.26, 0.8], [4, 523.25, 1], [6, 783.99, 0.8]].map(([at, hz, loud]) => ({ at, hz, loud, long: 1.3 })) };

/** The phrase as sound, as loud as it may be. What sounds on after its end is laid over its beginning, so that it goes round without a seam. */
export function round(p: Phrase, rate: number): Float32Array<ArrayBuffer> {
  const n = Math.round(p.seconds * rate), out = new Float32Array(n);
  for (const { at, hz, loud, long } of p.notes) for (const [times, part, gone] of p.parts) {
    const from = Math.round(at * rate), w = 2 * Math.PI * hz * times / rate, fades = long / gone, last = Math.round((p.rises + fades * 7) * rate);
    for (let i = 0; i < last; i++) { const t = i / rate; out[(from + i) % n] += loud * part * Math.sin(w * i) * Math.min(1, t / p.rises) * Math.exp(-Math.max(0, t - p.rises) / fades); }
  }
  let most = 0; for (const x of out) most = Math.max(most, Math.abs(x)); for (let i = 0; i < n; i++) out[i] *= 0.9 / most; return out;
}
