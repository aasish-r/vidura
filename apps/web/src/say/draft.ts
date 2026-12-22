// The words in the say bar, whoever put them there: typed, heard, shared from another app, or an example that was tapped.
// One rule: what somebody gave stays until they send it or take it out. New words go under it, and only an example that nobody has touched gives way.
import { signal } from '@preact/signals';
import { keep } from '../keep.ts';
import { listen as hear, type Trouble } from './speech.ts';

export const draft = signal('');

/** A sentence left half-written is put back for a day. After that it is more likely to surprise than to help. */
export interface Half { text: string; at: number }
export const DRAFT = 'draft', DAY = 864e5;

const under = (before: string, words: string) => (!before.trim() ? words : words ? `${before}\n${words}` : before);
/** What stands before an example that nobody has touched. undefined: the bar holds nothing but their own words. */
let example: string | undefined;
/** Whether the bar was used since the app opened. Then the drawer no longer holds what it held. */
let used = false;
function set(text: string): Promise<void> {
  used = true; example = undefined;
  draft.value = text;
  return keep(DRAFT, text ? { text, at: Date.now() } satisfies Half : undefined);
}

/** What the person typed. It ends the listening, so that nothing heard later is written over it. */
export function write(text: string) {
  deaf();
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
/** Once the keyboard has let go of its words: takes out what was sent already, and leaves what is new. Not before, or the keyboard writes it all again. */
export function settle() {
  if (again === undefined) return;
  const left = rest(draft.value, again); again = undefined;
  if (left !== undefined) void set(left);
}

/** Words from elsewhere, under what stands there. Answers once they are in the drawer. */
export function add(words: string, isExample: boolean): Promise<void> {
  settle();
  const before = example ?? draft.value;
  deaf();
  const kept = set(under(before, words));
  if (isExample) example = before;
  return kept;
}

/** The sentence is on its way. The drawer is emptied after `away`, so at every moment one of the two holds it. */
export function sent(away: Promise<void>) {
  deaf(); used = true; example = undefined;
  gone = { text: draft.value, at: Date.now() }; again = undefined;
  draft.value = '';
  void away.then(() => { if (!draft.value) void keep(DRAFT, undefined); });
}

/** At the start: what was left half-written comes back, before whatever was typed or heard in the meantime. `gone`: it is on its way already. */
export function putBack(half: Half, gone: boolean) {
  if (gone || Date.now() - half.at > DAY) { if (!used) void keep(DRAFT, undefined); return; }
  if (!used) { draft.value = half.text; return; }                    // its hour stays, so that opening the app does not keep it for ever
  const was = example;
  if (ear) ear.before = under(half.text, ear.before);
  void set(under(half.text, draft.value));
  if (was !== undefined) example = under(half.text, was);
}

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
  mine.stop = hear((h) => { if (ear === mine) void set(under(mine.before, h.words)); }, (why) => { if (ear !== mine) return; over(true); ended(why); });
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
