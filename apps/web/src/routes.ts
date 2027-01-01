// Places as addresses, and back. Pure, so it is tested without a browser.
// Everything sits after the `#`, which a browser never sends: no server sees which record was open.
import type { Go } from '@vidura/engine';

/** The addresses of the ways in from before Google. Whoever still has one, in a bookmark or as the code of another device, reads what to do (decision 270). */
const BEFORE = new Set(['recovery', 'link', 'enter']);
/** Somewhere in the app. `today` is the day as it is now, so it follows midnight; a `day` stays where it is. */
export type Place = Go | { to: 'today' } | { to: 'older' };
export type PlaceName = Place['to'];
type FieldsOf<P> = Exclude<keyof P, 'to'>;

/** The parts of each address, in order. The type makes sure that no field of a place is forgotten or misspelt. */
const SHAPES: { [K in PlaceName]: readonly FieldsOf<Extract<Place, { to: K }>>[] } = {
  today: [], day: ['day'], week: ['day'], night: ['day'], words: ['day'], said: ['id'], turn: ['id'], care: [],
  tasks: ['filter'], task: ['id', 'turn'],
  track: ['page', 'add'], goal: ['id'], line: ['id'], entries: ['line', 'month'], haveOwe: [], health: [], medicines: ['about'],
  notes: ['filter'], note: ['id'], bell: [],
  you: [], person: ['id'], card: [], used: ['answer'], sealed: [], reads: [], leaves: [], devices: [], device: ['id'], older: [],
  groups: [], group: ['id'], groupInvite: ['id', 'turn'], groupOut: ['id', 'who'], join: ['on'],
};
/** `care` says where a sentence was spoken. It is an answer's page, so it has no address of its own.
 *  Fields that a place cannot do without. An address that lacks one leads to today. */
const NEEDED = new Set(['day', 'id', 'answer', 'who']);
const LEFT_OUT = '-';

/** Pages that there were until January 2027, in an address somebody kept and in an answer of then: where what stood on them is now. */
function moved(to: string, of: string | undefined): Place | undefined {
  if (to === 'fact' && of) return { to: 'note', id: of }; if (to !== 'known') return undefined;
  return of && !['people', 'goals', 'money', 'body', 'work', 'you', 'other', 'before', 'places', 'unnamed'].includes(of) ? { to: 'person', id: of } : { to: 'notes', filter: 'tag:memory' };
}
export function address(place: Place): string {
  const old = place as unknown as Record<string, string | undefined>, now = moved(place.to, old.id ?? old.about); if (now) return address(now);
  if (place.to === 'today') return '#/';
  const fields = place as unknown as Record<string, string | undefined>;
  const parts = (SHAPES[place.to] as readonly string[]).map((f) => {
    const value = fields[f];
    return value === undefined ? LEFT_OUT : value === LEFT_OUT ? '%2D' : encodeURIComponent(value);
  });
  while (parts.at(-1) === LEFT_OUT) parts.pop();
  return `#/${[place.to, ...parts].join('/')}`;
}

export function placeAt(hash: string): Place {
  const [to, ...parts] = hash.replace(/^#?\/?/, '').split('/');
  if (BEFORE.has(to)) return { to: 'older' };
  if (to === 'known' || to === 'fact') { try { return moved(to, parts[0] && decodeURIComponent(parts[0])) ?? { to: 'today' }; } catch { return { to: 'today' }; } }
  if (!Object.hasOwn(SHAPES, to) || to === 'care') return { to: 'today' };
  const place: Record<string, string> = { to };
  for (const [i, field] of (SHAPES[to as PlaceName] as readonly string[]).entries()) {
    const part = parts[i];
    if (part && part !== LEFT_OUT) {
      try { place[field] = decodeURIComponent(part); } catch { return { to: 'today' }; }
    } else if (NEEDED.has(field)) return { to: 'today' };
  }
  return place as unknown as Place;
}

export type Word = 'day' | 'tasks' | 'track' | 'notes';
/** Which of the four words a place belongs to. The bell and the initial have places of their own. */
export function wordOf(place: Place): Word | undefined {
  switch (place.to) {
    case 'today': case 'day': case 'week': case 'night': case 'words': case 'said': case 'turn': case 'care': return 'day';
    case 'tasks': case 'task': return 'tasks';
    case 'track': case 'goal': case 'line': case 'entries': case 'haveOwe': case 'health': case 'medicines': return 'track';
    case 'notes': case 'note': case 'person': return 'notes';
    default: return undefined;
  }
}

/** Where "back" leads when there is nothing behind, as after opening a link. */
export function parentOf(place: Place): Place {
  if (place.to === 'person') return { to: 'notes', filter: 'tag:memory' };
  const word = wordOf(place);
  if (place.to === 'entries' || place.to === 'haveOwe') return { to: 'track', page: 'money' };
  if (place.to === 'track' && place.add) return { to: 'track', ...(place.page ? { page: place.page } : {}) };
  if (place.to === 'medicines') return place.about ? { to: 'medicines' } : { to: 'health' };
  if (place.to === 'health') return { to: 'track', page: 'body' };
  if (word === 'tasks' || word === 'track' || word === 'notes') return place.to === word ? { to: 'today' } : { to: word };
  if (['card', 'sealed', 'reads', 'leaves', 'devices'].includes(place.to)) return { to: 'you' };
  if (place.to === 'device' || place.to === 'older') return { to: 'devices' };
  if (place.to === 'groups') return { to: 'you' }; if (place.to === 'group' || place.to === 'join') return { to: 'groups' }; if (place.to === 'groupInvite' || place.to === 'groupOut') return { to: 'group', id: place.id };
  return { to: 'today' };
}
export const same = (a: Place, b: Place) => address(a) === address(b);
