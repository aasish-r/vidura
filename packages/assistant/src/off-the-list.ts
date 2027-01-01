// "Delete the note about the tiles": what the bin can delete goes the bin's way, at once and with Undo (docs/decisions/243). Fetched when somebody says it.
// The act does not say whether the word was "delete" or "forget", so the engine's line says when it is gone for good.
import type { Day, Id } from '@vidura/core';
import type { Deed } from './acts.ts';
import type { Answer, Asks, Hands, Named, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LEAVE: Option = { key: 'leave', label: 'Leave it', stands: true }, off = (id: Id, day?: Day, what = ''): Deed => ({ do: 'delete', id, what, when: day ? { day } : {} });
/** `one`: what could be meant. Of several it is asked which. What cannot go this way does not come back, so it is asked first, and then it is forgotten for good. */
export async function offTheList(one: Named[], day: Day | undefined, called: (x: Named) => string, h: Hands, v: Voice, a: Answer): Promise<Answer> {
  const ways = one.length === 1 ? await h.bin?.(one[0].id, day) : undefined; return ways ? byWays(ways, one[0].name, h, v, a) : { ...a, state: 'asking', question: await askOff(one, day, called, h, v) };
}
/** The question alone: of several which one, and of one whether. Nothing goes before the tap. */
export async function askOff(one: Named[], day: Day | undefined, called: (x: Named) => string, h: Hands, v: Voice): Promise<Asks> {
  const all = await Promise.all(one.slice(0, 4).map(async (x) => ({ x, ways: await h.bin?.(x.id, day) }))), alone = one.length === 1;
  return { text: alone ? `Shall I forget “${called(one[0])}”?` : say('whichMeant', {}, v), options: [...all.map((y, i): Option => ({ key: `f${i + 1}`, label: alone ? 'Forget it' : called(y.x), deeds: [y.ways ? off(y.x.id, day, alone ? y.x.name : '') : { do: 'forget', id: y.x.id, what: '', when: {} }] })), LEAVE] };
}
/** A tap on one of those. What repeats is asked about once more: which turn of it. What is no longer there, or may not go by now, stays as it is. */
export async function tappedOff(o: Option, h: Hands, v: Voice, a: Answer): Promise<Answer> {
  const ids = o.deeds!.map((d) => d.id!); if (['too', 'one', 'all'].includes(o.key)) return taken(ids, h, v, a, o.key === 'too');
  const ways = await h.bin?.(ids[0], o.deeds![0].when.day); return ways ? byWays(ways, o.deeds![0].what || o.label, h, v, a) : { ...a, line: say('notChanged', {}, v) };
}
/** As the bin does it: at once, and only of what repeats it is asked which, this one or all of them. */
async function byWays(ways: { id: Id; label: string }[], thing: string, h: Hands, v: Voice, a: Answer): Promise<Answer> {
  return ways.length === 1 ? taken([ways[0].id], h, v, a) : { ...a, state: 'asking', question: { text: `“${thing}” repeats. Which shall go?`, options: [...ways.map((w, i): Option => ({ key: i ? 'all' : 'one', label: w.label, deeds: [off(w.id)] })), LEAVE] } };
}
/** It is gone, and the line says so. What came from it still stands, is named there, and goes with one button. */
async function taken(ids: Id[], h: Hands, v: Voice, a: Answer, also = false): Promise<Answer> {
  const d = await h.remove!(ids, also), line = [a.line, d.line ?? (d.ok ? '' : say('notChanged', {}, v))].filter(Boolean).join(' '); if (!d.ok || !d.change) return { ...a, line };
  return { ...a, state: d.too ? 'asking' : 'done', deeds: [...a.deeds, ...ids.map((id) => off(id))], change: d.change, line, ...(a.line ? { whole: true as const } : {}), ...(d.too ? { question: { text: line, options: [{ key: 'too', label: d.too.label, deeds: d.too.ids.map((id) => off(id)) }] } } : {}) };
}
