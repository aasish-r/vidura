// By itself, because the first page asks for this one word, and must not fetch the sorting of payments for it.
import type { LineId } from './pack.ts';

/** The line for a payment that nobody could sort yet. */
export const UNSORTED: LineId = 'unsorted';
