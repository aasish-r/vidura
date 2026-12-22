// The ways into somebody's records, held to what was promised: how many taps, how long, nothing typed, and nobody who did what was asked loses a life with a device.
// The walks themselves are in ways.mjs, which also writes the table in docs/easy-in.md.
import { expect, test } from '@playwright/test';
// @ts-expect-error: plain JavaScript, which node also runs by itself
import { Walk, WAYS } from './ways.mjs';

interface Went { works: boolean; taps: number; touches: number; typed: number; words: number; ours: number; note?: string }
/** The most taps and touches, together with the seconds of ours. Reading and thinking are the person's. */
const BARS: Record<string, { taps: number; touches: number; typed?: number; ours: number; words?: number }> = {
  a1: { taps: 3, touches: 1, typed: 30, ours: 8 }, a3: { taps: 3, touches: 1, typed: 30, ours: 8 }, b1: { taps: 1, touches: 1, ours: 15, words: 45 }, b2: { taps: 6, touches: 1, ours: 15 }, c1: { taps: 6, touches: 1, ours: 15 }, d1: { taps: 7, touches: 2, ours: 15 },
  e1: { taps: 1, touches: 1, ours: 15 }, e3: { taps: 2, touches: 0, typed: 32, ours: 15 }, e4: { taps: 2, touches: 0, typed: 32, ours: 15 }, g1: { taps: 2, touches: 1, ours: 15 }, h1: { taps: 1, touches: 1, ours: 15 },
};
for (const [key, most] of Object.entries(BARS)) {
  const [name, walk] = Object.entries(WAYS as Record<string, (w: unknown, br: unknown) => Promise<Went>>).find(([n]) => n.startsWith(`${key} `))!;
  test(`${name}: ${most.taps} taps at most`, async ({ browser }) => {
    const got = await walk(new Walk(name), browser); expect(got.works, got.note).toBe(true);
    for (const k of ['taps', 'touches', 'ours'] as const) expect(got[k], k).toBeLessThanOrEqual(most[k]); expect(got.typed, 'letters typed').toBeLessThanOrEqual(most.typed ?? 0); if (most.words) expect(got.words, 'words on the way').toBeLessThanOrEqual(most.words);
  });
}
