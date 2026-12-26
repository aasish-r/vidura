// What counts as a piece of work, in one place: money that is said for it hangs on it (#142), and so may hours that were given to it (#144).
import type { Thing } from '@vidura/core';

/** A task whose length the person said, and that takes an hour or more: "Take on the Meridian website, 14 hours". A length that was only guessed is none, and "Pay the rent" is an errand. */
export const isWork = (t: Thing): boolean => t.role === 'task' && !t.rule && (t.minutes ?? 0) >= 60 && !t.guessed?.includes('minutes');
