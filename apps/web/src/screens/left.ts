// Pages that are designed and not built yet. Nobody can reach one: no link leads there, its word is not in the bar, and an address
// that names one opens the day. When a page is ready, take its name out. app.tsx then does not compile until it has its screen.
import type { Place, PlaceName } from '../routes.ts';

export const LEFT = [
  'track', 'goal', 'line', 'entries', 'haveOwe', 'health',
  'notes', 'note',
  'you', 'known', 'card', 'fact', 'used', 'sealed', 'reads', 'leaves', 'recovery',
] as const satisfies readonly PlaceName[];
export type Left = (typeof LEFT)[number];

/** Whether there is a page to open. Ask it before drawing an arrow or a link that would lead nowhere. */
export const opens = <P extends Place>(place: P | undefined): place is Exclude<P, { to: Left }> => !!place && !(LEFT as readonly PlaceName[]).includes(place.to);
