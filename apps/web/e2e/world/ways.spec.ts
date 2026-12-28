// The ways into somebody's records, held to what was promised: how many taps, how long, nothing typed, and nobody who did what was asked loses a life with a device.
// The walks themselves are in ways.mjs, which also writes the table in docs/easy-in.md.
import { expect, test } from '@playwright/test';
// @ts-expect-error: plain JavaScript, which node also runs by itself
import { Walk, WAYS } from './ways.mjs';

interface Went { works: boolean; taps: number; touches: number; typed: number; words: number; every: number; ours: number; note?: string }
/** `every`: a hundred and fifty words from the first page to the records, on both devices together. */
/** One tap of the first device is the yes on the page of the invite. On the first page the way back in stands last, as the owner said yes to it (198): so `words` of b1 are those of that page. */
/** On the first device one tap more is the yes to the AI, without which nothing that is said is read (#192). */
/** The most taps and touches, together with the seconds of ours. Reading and thinking are the person's. */
const BARS: Record<string, { taps: number; touches: number; typed?: number; ours: number; words?: number; every?: number }> = {
  a1: { taps: 6, touches: 1, typed: 30, ours: 8 }, a3: { taps: 6, touches: 1, typed: 30, ours: 8 }, b1: { taps: 1, touches: 1, ours: 15, words: 90, every: 150 }, b2: { taps: 6, touches: 1, ours: 15, every: 150 }, c1: { taps: 6, touches: 1, ours: 15, every: 150 }, d1: { taps: 6, touches: 1, ours: 15, every: 150 },
  e1: { taps: 1, touches: 1, ours: 15, every: 150 }, e3: { taps: 3, touches: 0, typed: 32, ours: 15, every: 150 }, e4: { taps: 3, touches: 0, typed: 32, ours: 15, every: 150 }, g1: { taps: 2, touches: 1, ours: 15 }, h1: { taps: 1, touches: 1, ours: 15, every: 150 },
};
for (const [key, most] of Object.entries(BARS)) {
  const [name, walk] = Object.entries(WAYS as Record<string, (w: unknown, br: unknown) => Promise<Went>>).find(([n]) => n.startsWith(`${key} `))!;
  test(`${name}: ${most.taps} taps at most`, async ({ browser }) => {
    const got = await walk(new Walk(name), browser); expect(got.works, got.note).toBe(true);
    for (const k of ['taps', 'touches', 'ours'] as const) expect(got[k], k).toBeLessThanOrEqual(most[k]); expect(got.typed, 'letters typed').toBeLessThanOrEqual(most.typed ?? 0); if (most.words) expect(got.words, 'words on the way').toBeLessThanOrEqual(most.words); if (most.every) expect(got.every, 'words on the way, also those that nobody has to read').toBeLessThanOrEqual(most.every);
  });
}
