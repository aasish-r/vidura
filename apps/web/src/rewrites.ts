// Words that are being rewritten, a note or a line Vidura knows: kept in the drawer from the first letter until they are saved or left.
// They go with what they are a rewrite of, wherever that is forgotten: here, by saying so, or on another device. And they never save themselves.
import { effect, signal } from '@preact/signals';
import { emptied, engine, status } from './engine.ts';
import { keep, readAll } from './keep.ts';
import { DAY } from './say/draft.ts';

/** note:id or fact:id. Also its place in the drawer. */
export type Of = `${'note' | 'fact'}:${string}`;
/** `was`: the words it began from. Where they are no longer what stands there, somebody has changed them since. */
export interface Rewrite { of: Of; text: string; was: string; at: number }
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
    if (there) seen = true; else if (seen || !cleared) leave(of);
    if (words.trim() === rewrites.value.get(of)?.text.trim()) leave(of);   // it is what stands there now
  };
  stop = of.startsWith('note:') ? e.watch('note', { id }, (v) => look(v.title, v.words)) : e.watch('fact', { id }, (v) => look(v.text, v.words));
}
const put = (r: Rewrite) => { rewrites.value = new Map(rewrites.value).set(r.of, r); void watch(r.of); };

export function rewrite(of: Of, text: string, was: string) {
  if (text === was) { leave(of); return; }                         // the same words again: nothing to keep
  const r = { of, text, was, at: Date.now() };
  put(r); void keep(of, r);
}
/** Saved, left, or forgotten. */
export function leave(of: Of) {
  const rest = new Map(rewrites.value); rest.delete(of); rewrites.value = rest;
  watched.get(of)?.(); watched.delete(of);
  void keep(of, undefined);
}
/** At the start. A rewrite waits a day, as a half-written sentence does. */
export async function putBackRewrites() {
  for (const r of (await Promise.all([readAll<Rewrite>('note:'), readAll<Rewrite>('fact:')])).flat()) {
    if (rewrites.value.has(r.of)) continue;                        // begun afresh in the meantime
    if (Date.now() - r.at > DAY) void keep(r.of, undefined); else put(r);
  }
}
