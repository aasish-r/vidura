// The words in the say bar, whoever put them there: typed, heard, shared from another app, or an example that was tapped.
// One rule: what somebody gave stays until they send it or take it out. New words go under it, and only an example that nobody has touched gives way.
import { signal } from '@preact/signals';
import { holds, keep, mine } from '../keep.ts';
import { listen as hear, type Trouble } from './speech.ts';
import { spoke } from './spoken.ts';

export const draft = signal('');

/** A sentence left half-written. Each window keeps its own. It comes back when the app is opened again, however late: nothing typed is thrown away without a word. `own`: `text` ends in an example that nobody has touched, and these are the words before it. */
export interface Half { text: string; at: number; own?: string }
export const DRAFT = 'draft', HERE = mine(DRAFT);

const under = (before: string, words: string) => (!before.trim() ? words : words ? `${before}\n${words}` : before);
/** What stands before an example that nobody has touched. undefined: the bar holds nothing but their own words. */
let example: string | undefined;
/** Whether any of the words in the bar were spoken. */
let heard = false;
function set(text: string, from?: string, before?: string): Promise<void> {
  example = before;
  draft.value = text;
  return keep(HERE, text ? { text, at: Date.now(), ...(before === undefined ? {} : { own: before }) } satisfies Half : undefined, from);
}

/** What the person typed. It ends the listening, so that nothing heard later is written over it. */
export function write(text: string) {
  deaf();
  if (!text) heard = false;
  if (gone && !draft.value && Date.now() - gone.at < LATE && rest(text, gone.text) !== undefined) again = gone.text; else if (!text) again = undefined;
  gone = undefined;
  void set(text);
}

// ---- words that come after the send ----

/** What was sent a moment ago. A keyboard that is still listening may hand it over once more, whole and in one piece, sometimes with its end. */
let gone: { text: string; at: number } | undefined, again: string | undefined;
/** Nobody says the same sentence a second time as quickly as this. */
const LATE = 2000;
/** What `text` holds beyond the words that were sent. undefined: it does not begin with them, and "400" does not begin with "40". */
function rest(text: string, sent: string): string | undefined {
  const plain = (w: string) => w.toLowerCase().replace(/[.,!?।]+$/, ''), words = text.trim().split(/\s+/), first = sent.trim().split(/\s+/);
  return first.every((w, i) => words[i] !== undefined && plain(w) === plain(words[i])) ? words.slice(first.length).join(' ') : undefined;
}
/** Once the keyboard has let go of its words: takes out what was sent already, and leaves what is new. Not before, or the keyboard writes it all again. `byHand`: somebody has pressed Send on it, and who sends the same sentence again means it. */
export function settle(byHand = false) {
  if (again === undefined) return;
  const left = rest(draft.value, again); again = undefined;
  if (left !== undefined && (left || !byHand)) void set(left);
}

/** Words from elsewhere, under what stands there. Answers once they are in the drawer. */
export function add(words: string, isExample: boolean): Promise<void> {
  settle();
  const before = example ?? draft.value;
  deaf();
  return set(under(before, words), undefined, isExample ? before : undefined);
}

/** The sentence is on its way. The drawer is emptied after `away`, and what is typed next is written after it too, so at every moment one of the two holds it. */
export function sent(away: Promise<void>) {
  holds(HERE, away);
  deaf(); example = undefined;
  gone = { text: draft.value, at: Date.now() }; again = undefined;
  if (heard) spoke();
  heard = false;
  draft.value = '';
  void away.then(() => { if (!draft.value) void keep(HERE, undefined); });
}

/** What came back so far. It stands above whatever was typed or heard since the app opened. */
let returned = '';
/** At the start, once for each window that left something, the oldest first: so the newest stands last, where the caret is. Answers once it is in this window's own place. */
export function putBack(half: Half, from: string): Promise<void> {
  // An example that nobody touched is no half sentence. It is not brought back.
  const own = half.own ?? half.text, all = under(returned, own), was = example;
  /** Words that no longer stand under what came back, because somebody has changed that already, are left whole. */
  const join = (t: string) => (returned && `${t}\n`.startsWith(`${returned}\n`) ? under(all, t.slice(returned.length + 1)) : under(own, t));
  if (ear) ear.before = join(ear.before);
  const kept = set(join(draft.value), from, was === undefined ? undefined : join(was));
  returned = all;
  return kept;
}
/** From here on what came back is the person's own, to change as they like. */
export const allBack = () => { returned = ''; };

// ---- hearing ----

/** `before`: what stood in the bar when it began. `out`: somebody waits for the last words. */
interface Ear { before: string; stop: () => void; out?: (all: boolean) => void }
let ear: Ear | undefined;
export const hearing = signal(false);
/** A phone does not always say at once that it has stopped. Longer than this nobody waits. */
const LAST_WORDS = 1000;

export function listen(ended: (why?: Trouble) => void) {
  if (ear) return;
  const mine: Ear = { before: draft.value, stop: () => {} };
  ear = mine; hearing.value = true;
  mine.stop = hear((h) => { if (ear !== mine) return; if (h.words) heard = true; void set(under(mine.before, h.words)); }, (why) => { if (ear !== mine) return; over(true); ended(why); });
}
function over(all: boolean) { const was = ear; ear = undefined; hearing.value = false; was?.out?.(all); }
/** Stops, and what still comes is not written any more. */
function deaf() { const was = ear; if (was) { over(false); was.stop(); } }
/** The last words may still come after this. */
export const stop = () => ear?.stop();
/** Stops, and answers when the last words are there. false: the bar was changed while waiting, or somebody waits already. Then nothing is to be sent. */
export function heardOut(): Promise<boolean> {
  const mine = ear;
  if (!mine) return Promise.resolve(true);
  if (mine.out) return Promise.resolve(false);
  return new Promise((yes) => {
    mine.out = yes;
    setTimeout(() => { if (ear === mine) over(true); }, LAST_WORDS);
    mine.stop();
  });
}
