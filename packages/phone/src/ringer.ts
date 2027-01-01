// Plays the tone of a reminder in a page that is open (docs/decisions/253). Nothing is asked for it: a browser lets a page make a sound once somebody has touched it, and before that it stays silent and the notice alone stands there.
// Fetched when something rings for the first time.
import { LASTS, round, swell, TONE } from './tone.ts';

export interface Ringer { /** This one rings. Two at one minute are one sound. */ start(tag: string): Promise<boolean>; /** It was answered, here or elsewhere. One that did not ring stops nothing. */ stop(tag: string): void }
/** As long as another one may come and only join in. After that the minute begins anew, or the second would have hardly any of it. */
const JOINS = 5;

export function ringer(make: () => AudioContext = () => new AudioContext({ sampleRate: 32_000 })): Ringer {
  let tags = new Set<string>(), plays: { since: number; anew(): void; end(): void } | undefined, begins: Promise<boolean> | undefined;
  /** One window of this browser plays, and the others leave it to that one. A moment is waited, because one that has just ended lets go a little later. */
  const alone = (work: () => Promise<void>): Promise<unknown> => (globalThis.navigator?.locks ? navigator.locks.request('tone', { signal: AbortSignal.timeout(300) }, work) : work());
  const play = async (): Promise<boolean> => {
    const c = make(); if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise((go) => { setTimeout(go, 500); })]);
    // Nobody has touched this page yet, so the browser keeps it silent. Left open, it would begin in the middle at the first touch.
    if ((c.state as string) !== 'running' || !tags.size) { void c.close().catch(() => {}); return false; }
    return new Promise<boolean>((heard) => {
      void alone(() => new Promise<void>((over) => {
        if (!tags.size) { over(); return; }      // answered in the moment before it began
        const one = round(TONE, c.sampleRate), b = c.createBuffer(1, one.length, c.sampleRate); b.copyToChannel(one, 0); let last: AudioBufferSourceNode | undefined;
        const end = () => { plays = undefined; tags = new Set(); void c.close().catch(() => {}); over(); };
        /** From its soft beginning, for a whole minute. The one before it goes, and its end is not the end of this one. */
        const anew = () => {
          const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; s.loop = true; g.gain.setValueCurveAtTime(Float32Array.from({ length: LASTS * 4 + 1 }, (_, i) => swell(i / 4)), t, LASTS);
          s.connect(g).connect(c.destination); s.start(t); s.stop(t + LASTS); s.onended = () => { if (last === s) end(); }; const was = last; last = s; was?.stop(); plays = { since: Date.now(), anew, end };
        };
        anew(); heard(true);
      })).catch(() => {}).then(() => { heard(false); if (c.state !== 'closed') void c.close().catch(() => {}); });
    });
  };
  return {
    async start(tag) { tags.add(tag); if (!plays) { begins ??= play().catch(() => false).finally(() => { begins = undefined; if (!plays) tags = new Set(); }); return begins; } if (Date.now() - plays.since >= JOINS * 1000) plays.anew(); return true; },
    stop(tag) { if (!tags.has(tag)) return; tags = new Set(); plays?.end(); },
  };
}
