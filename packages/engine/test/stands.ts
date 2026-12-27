// Everything that stands in the records now, as text: for the tests that look whether a word is in there, or is not.
import type { Host } from '../src/host.ts';

export const stands = (e: Pick<Host, 'store'>): string => JSON.stringify([...e.store.recs.values()].filter((r) => !r.gone));
