// Words that are being rewritten, a note or a line Vidura knows: kept in the drawer from the first letter until they are saved or left.
// They go with what they are a rewrite of, wherever that is forgotten: here, by saying so, or on another device. And they never save themselves.
import { effect, signal } from '@preact/signals';
import { emptied, engine, status } from './engine.ts';
import { keep, leftBehind, mine } from './keep.ts';

/** note:id or fact:id. Its place in the drawer is that, and this window's own. */
export type Of = `${'note' | 'fact'}:${string}`;
/** `was`: the words it began from. Where they are no longer what stands there, somebody has changed them since. */
/** `behind`: others of the same thing, begun in windows that are gone. Each is offered once the one before it is saved or left. */
export interface Rewrite { of: Of; text: string; was: string; at: number; behind?: Rewrite[] }
export const rewrites = signal<ReadonlyMap<Of, Rewrite>>(new Map());

/** The browser had cleared the records in this visit. They may come back from the locked copy, one box after the other, so what is not there yet is not forgotten. */
let cleared = false;
effect(() => { if (status.value?.trouble === 'lost' || status.value?.trouble === 'unreadable') cleared = true; });
effect(() => { if (emptied.value !== undefined) rewrites.value = new Map(); });

/** One watch for each rewrite, while there is one: does the thing still exist? */
const watched = new Map<Of, () => void>();
async function watch(of: Of) {
  if (watched.has(of)) return;
  let stop = () => {}, over = false, seen = false;
  watched.set(of, () => { over = true; stop(); });
  const e = await engine, id = of.slice(5);
  if (over) return;
  const look = (there: string, words = '') => {
    if (there) seen = true; else if (seen || !cleared) leave(of, true);
    if (words.trim() === rewrites.value.get(of)?.text.trim()) leave(of);   // it is what stands there now
  };
  stop = of.startsWith('note:') ? e.watch('note', { id }, (v) => look(v.title, v.words)) : e.watch('fact', { id }, (v) => look(v.text, v.words));
}
const put = (r: Rewrite) => { rewrites.value = new Map(rewrites.value).set(r.of, r); void watch(r.of); };

export function rewrite(of: Of, text: string, was: string) {
  const { behind } = rewrites.value.get(of) ?? {};
  if (text === was && !behind) { leave(of); return; }              // the same words again: nothing to keep
  const r = { of, text, was, at: Date.now(), ...(behind ? { behind } : {}) };
  put(r); void keep(mine(of), r);
}
/** How many wait behind it. When one of them comes to the front, this is another number, and the form is another form. */
export const waiting = (of: Of) => rewrites.value.get(of)?.behind?.length ?? 0;
/** Saved or left. The one behind it is there now, if there is one. `all`: the thing itself was forgotten. */
export function leave(of: Of, all = false) {
  const [first, ...more] = all ? [] : rewrites.value.get(of)?.behind ?? [];
  if (first) { const r = { ...first, ...(more.length ? { behind: more } : {}) }; put(r); void keep(mine(of), r); return; }
  const rest = new Map(rewrites.value); rest.delete(of); rewrites.value = rest;
  watched.get(of)?.(); watched.delete(of);
  void keep(mine(of), undefined);
}
/** At the start: what windows that are gone have left. Of two for the same thing the newer one opens, and the other waits behind it. */
export const putBackRewrites = () => Promise.all(['note:', 'fact:'].map((start) => leftBehind<Rewrite>(start, ({ behind = [], ...left }, from) => {
  const now = rewrites.value.get(left.of), others = [...behind, ...(now?.behind ?? [])];
  // One that was begun here since the app opened stays open. The rest comes the oldest first, so each one goes before the last.
  const alone = ({ of, text, was, at }: Rewrite): Rewrite => ({ of, text, was, at }), [top, next] = now && now.at > left.at ? [now, left] : [left, now];
  const all = [...(next ? [alone(next)] : []), ...others].filter((r) => r.text !== top.text), r: Rewrite = { ...alone(top), ...(all.length ? { behind: all } : {}) };
  put(r); return keep(mine(r.of), r, from);
})));
