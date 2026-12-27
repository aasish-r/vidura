// Where the person is. Back always works, and a page is found again where it was left.
import { batch, signal } from '@preact/signals';
import { address, type Place, parentOf, placeAt, same } from './routes.ts';
import { opens } from './screens/left.ts';

/** Kept with each step in the browser's history. */
interface Step { key: string; depth: number; from?: Place; over?: true }

export const place = signal<Place>({ to: 'today' });
/** The page this one was opened from, for the name beside the arrow. */
export const cameFrom = signal<Place | undefined>(undefined);
/** Something lies over the page, such as the open say bar. The phone's back button closes it first. */
export const over = signal(false);

let step: Step = { key: 'first', depth: 0 };
const scrolls = new Map<string, number>();
/** The link that led on from each step. In memory only. */
const links = new Map<string, string>();
/** What waits for the page that opens: where it was left, if it was ever seen, and what was opened from it. `moved`: somebody went there. */
interface Arrival { moved: boolean; y?: number; link?: string }
let arrival: Arrival | undefined;
const returning = (key: string) => ({ y: scrolls.get(key), link: links.get(key) });
/** The page has changed and the history is still on its way back to the step under it. What it writes once it is there, in order: whoever goes on in that moment, or opens and closes the bar, waits here as well. */
let follows: { how: 'replaceState' | 'pushState'; next: Step; at: string }[] = [];

const newKey = () => crypto.randomUUID();
const isStep = (x: unknown): x is Step => typeof x === 'object' && x !== null && 'key' in x && 'depth' in x;

/** A page that is not built, in an old address or a reminder, is the day. */
const built = (to: Place): Place => (opens(to) ? to : { to: 'today' });

function arrive(next: Step, to: Place) {
  step = next;
  batch(() => { place.value = to; cameFrom.value = next.from; over.value = next.over === true; });
}

/** `stay`: the page changes by itself while somebody writes in the bar, so what lies over it stays. `still`: only a part of the page changes, so it is not scrolled and the focus stays where it is. */
export function go(where: Place, how: { replace?: boolean; stay?: boolean; still?: boolean } = {}) {
  const to = built(where);
  if (same(to, place.value) && !over.value) { window.scrollTo(0, 0); return; }
  if (!over.value) scrolls.set(step.key, window.scrollY);
  arrival = how.still ? undefined : { moved: true };
  if (!how.replace) links.set(step.key, address(to));
  const stay = how.stay && over.value;
  if (follows.length) {
    const next: Step = how.replace ? { key: newKey(), depth: step.depth, from: step.from } : { key: newKey(), depth: step.depth + 1, from: place.value };
    follows.push({ how: how.replace ? 'replaceState' : 'pushState', next, at: address(to) }); arrive(stay ? { ...next, over: true } : next, to); return;
  }
  const depth = step.depth - (over.value ? 1 : 0);                 // what lies over the page is not a step of its own
  const next: Step = how.replace ? { key: newKey(), depth, from: step.from } : { key: newKey(), depth: depth + 1, from: place.value };
  if (how.replace && over.value) {
    // Two steps become one: leave the upper one, then write over the lower. The page changes now; the history follows.
    follows = [{ how: 'replaceState', next, at: address(to) }];
    arrive(stay ? { ...next, over: true } : next, to);
    history.back();
    return;
  }
  history[how.replace || over.value ? 'replaceState' : 'pushState'](next, '', address(to));
  batch(() => { arrive(next, to); if (stay) lay(); });
}

export function back() {
  if (step.depth > 0) history.back();
  else go(parentOf(place.value), { replace: true });
}

/** The way back from under it has begun and is not over: the browser answers a moment later. 'again': it was opened anew meanwhile. */
let closing: 'closing' | 'again' | undefined;
export function cover() {
  if (closing) closing = 'again';
  if (follows.length) over.value = true; else if (!over.value) lay();
}
function lay() {
  scrolls.set(step.key, window.scrollY);
  const next: Step = { ...step, depth: step.depth + 1, over: true };
  history.pushState(next, '');
  step = next;
  over.value = true;
}
/** Twice in a row is once: the second would leave the page itself. */
export function uncover() { if (follows.length) over.value = false; else if (over.value && !closing) { closing = 'closing'; history.back(); } }

/** Called when a page has its records on screen: puts it back where it was left, also if that was its top. `opening` is where a page never seen starts. */
export function settle(opening = 0): Arrival | undefined {
  const came = arrival;
  if (came) window.scrollTo(0, came.y ?? opening);
  arrival = undefined;
  return came;
}

const SAVED = 'scrolls';
export function startRouter() {
  history.scrollRestoration = 'manual';
  const known = isStep(history.state) ? history.state : undefined;
  if (known) for (const [k, y] of JSON.parse(sessionStorage.getItem(SAVED) ?? '[]') as [string, number][]) scrolls.set(k, y);
  const first = known ?? { key: newKey(), depth: 0 };
  // A reload with something over the page opens the page itself.
  const { over: _, ...plain } = first;
  if (first !== known || first.over) history.replaceState(plain, '');
  arrival = { moved: false, ...returning(plain.key) };
  arrive(plain, built(placeAt(location.hash)));

  window.addEventListener('popstate', (e) => {
    const again = closing === 'again'; closing = undefined;
    if (follows.length) {
      const all = follows; follows = []; for (const f of all) history[f.how](f.next, '', f.at);
      step = all[all.length - 1].next; if (over.value) lay(); return;
    }
    const next: Step = isStep(e.state) ? e.state : { key: newKey(), depth: step.depth + 1, from: place.value };   // no state: an address typed by hand
    if (!isStep(e.state)) history.replaceState(next, '');
    const samePage = next.key === step.key;                        // only the thing over the page went away
    if (!samePage) { scrolls.set(step.key, window.scrollY); arrival = { moved: true, ...returning(next.key) }; }
    batch(() => { arrive(next, built(placeAt(location.hash))); if (again && samePage) lay(); });
  });
  window.addEventListener('pagehide', () => {
    scrolls.set(step.key, window.scrollY);
    sessionStorage.setItem(SAVED, JSON.stringify([...scrolls].slice(-50)));
  });
}
