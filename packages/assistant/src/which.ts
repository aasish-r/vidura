// "Which one do you mean?": a tap on an answer is the whole answer. What was said goes on with the thing that was tapped, on this device, and nothing is read again.
// The AI gives the act with everything that was said, and under `ids` the things that it could be about. So the button holds the act itself and not only a name.
import { fold, type Id } from '@vidura/core';
import type { Done } from './acting.ts';
import type { Deed } from './acts.ts';
import { whenText } from './confirm.ts';
import type { Asks, Goes, Hands, OnRoad, Option, Replying } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LEAVE = (v: Voice): Option => ({ key: 'leave', label: say('leaveIt', {}, v), stands: true });
/** What is done to a thing itself. Everywhere else a person stands beside the thing, as the one who owes or who is meant. */
const ITSELF = new Set<Done['do']>(['move', 'done', 'drop', 'forget', 'correct', 'tag']);
/** Two buttons never look the same: by the day, and where that is the same too, by a number. */
export function apartBy(all: { name: string; note?: string }[]): string[] {
  const one = all.map((x) => (x.note && all.some((y) => y !== x && fold(y.name) === fold(x.name)) ? `${x.name}, ${x.note}` : x.name));
  return one.map((x, i) => (one.filter((y) => y === x).length > 1 ? `${x} (${one.slice(0, i + 1).filter((y) => y === x).length})` : x));
}
/** When it is, as the list of what is open says it: "2026-12-18 16:00, comes again", "by 2026-12-24". */
function whenOf(sign: string, on: OnRoad, h: Hands): string | undefined {
  const note = sign[0] === 'T' ? on.on.open[+sign.slice(1) - 1]?.note : sign[0] === 'P' ? on.on.people[+sign.slice(1) - 1]?.is : on.on.screen?.rows.find((r) => r.sign === sign)?.more, m = note && /^(by )?(\d{4}-\d\d-\d\d)(?: (\d\d:\d\d))?/.exec(note);
  return m ? `${m[1] ?? ''}${whenText({ day: m[2] as never, ...(m[3] ? { at: m[3] as never } : {}) }, h)}` : note || undefined;
}
/** The words in an act that stand for a record. */
const signsIn = (acts: Done[], on: OnRoad): string[] => [...new Set(acts.flatMap((a) => [a.id, a.who, a.whose, a.shared?.asks, a.shared?.with, a.do === 'tag' ? a.what : undefined]).filter((x): x is string => !!x && on.is.has(x)))];
const withSign = (a: Done, sign: string): Done => { const { ids: _, ...x } = a; return sign[0] === 'P' && !ITSELF.has(a.do) ? { ...x, [a.medicine && a.medicine !== 'no' ? 'whose' : 'who']: sign } : { ...x, id: sign }; };
/** One question for each act that fits several things. `carry`: what else of the sentence waits for it. It goes with the first answer. */
export function whichThings(wait: Done[], carry: Done[], on: OnRoad, h: Hands, v: Voice, hard: boolean, text?: string): Asks[] {
  return wait.map((a, n) => {
    const ids = a.ids!, names = apartBy(ids.map((k) => { const note = whenOf(k, on, h); return { name: on.is.get(k)!.name, ...(note ? { note } : {}) }; })), more = n ? [] : carry;
    const goes = (k: string): Goes => { const acts = [withSign(a, k), ...more]; return { acts, of: signsIn(acts, on).map((s) => [s, on.is.get(s)!]), ...(hard ? { hard: true as const } : {}) }; };
    return { text: wait.length === 1 && text ? text : ids.length === 1 ? say('whichThis', { thing: names[0] }, v) : say('whichOf', {}, v), options: [...ids.map((k, i): Option => ({ key: `t${i + 1}`, label: names[i], goes: goes(k) })), ...(ids.length === 1 ? [LEAVE(v)] : [])] };
  });
}
/** The signs stood for the lists of that moment. Now each stands for the same record again, whatever lies between. What is on no list any more keeps its record all the same. */
export function asSaidThen(g: Goes, on: OnRoad): Done[] {
  const now = new Map(g.of.map(([was, x], i) => { const k = [...on.is].find(([s, y]) => s[0] === was[0] && y.ids[0] === x.ids[0])?.[0] ?? `${was[0]}${900 + i}`; if (!on.is.has(k)) on.is.set(k, x); return [was, k] as const; })), to = (x: string | undefined) => now.get(x ?? '') ?? x;
  return g.acts.map((a) => ({ ...a, ...(a.id ? { id: to(a.id) } : {}), ...(a.who ? { who: to(a.who) } : {}), ...(a.whose ? { whose: to(a.whose) } : {}), ...(a.do === 'tag' && a.what ? { what: to(a.what) } : {}), ...(a.shared ? { shared: { ...a.shared, ...(a.shared.asks ? { asks: to(a.shared.asks) } : {}), ...(a.shared.with ? { with: to(a.shared.with) } : {}) } } : {}) }) as Done);
}
/** Said without a sign, and it stands on a list all the same: what has that name is offered. What a mail or a calendar brought is not, because its name would go along with the next sentence. Something for others is found by the group, and a day that is left out of what this very sentence begins is no thing of its own. */
export async function lookedFor(acts: Done[], on: OnRoad, h: Hands): Promise<Done[]> {
  const begins = (w: string) => acts.some((b) => (b.do === 'task' || b.do === 'event') && fold(b.what ?? '') === fold(w));
  return Promise.all(acts.map(async (a) => {
    if (a.id || a.ids || a.shared || !a.what || (a.medicine && a.medicine !== 'no') || (a.do !== 'move' && a.do !== 'drop') || begins(a.what)) return a;
    const found = (await h.find(a.what, 'open')).filter((n) => !n.theirs && !n.outside && !n.dose).slice(0, 4); if (!found.length) return a;
    const ids = found.map((n, i) => { const k = [...on.is].find(([s, x]) => s[0] !== 'M' && x.ids.includes(n.id))?.[0] ?? `T${950 + i}`; if (!on.is.has(k)) on.is.set(k, { ids: [n.id], name: n.name }); return k; }); return { ...a, ids: [...new Set(ids)] };
  }));
}

// ---- tags
/** An AI of a version before this one says "move" for it, with the tag alone in `what`. */
const KEYS = new Set(['do', 'medicine', 'id', 'what', 'kind']);
const old = (a: Done): boolean => a.do === 'move' && !!a.id && a.id[0] !== 'M' && !!a.what?.trim() && (!a.medicine || a.medicine === 'no') && Object.keys(a).every((k) => KEYS.has(k));
export interface Tagged { deeds: Deed[]; lines: string[]; asks: Asks[]; did: Done[] }
/** "Move this to Work", "put the blood test under Health", "take Work off this". What it has already stays: a tag is one more, and never in the place of another. */
export async function tagsOf(acts: Done[], on: OnRoad, h: Hands, v: Voice): Promise<Tagged> {
  const out: Tagged = { deeds: [], lines: [], asks: [], did: [] }; if (!h.tag) return out;
  for (const a of acts) {
    const of = on.is.get(a.id ?? ''), plain = a.do === 'tag'; if ((!plain && !old(a)) || (plain && !a.id)) continue; if (!of) continue;
    const named = on.is.get(a.what!), word = (named?.name ?? a.what!).trim(), off = a.kind === 'none', id = of.ids.at(-1)!, t = h.tag(id, word, !off, named && a.what![0] === 'P' ? named.ids[0] : undefined); if (!plain && (fold(word) === fold(of.name) || ((t.fresh || t.no === 'kind') && !t.isNote))) continue;
    out.did.push(a); const thing = t.isNote ? say('thatNote', {}, v) : t.thing, tag = t.name, deed = (x?: Id, name = tag): Deed => ({ do: 'tag', id, what: thing, when: {}, tag: { name, on: !off, ...(x ? { of: x } : {}), ...(t.fresh ? { fresh: true as const } : {}), ...(t.also.length ? { also: t.also } : {}) } });
    if (t.no) { out.lines.push(t.no === 'kind' ? say('tagNotHere', { thing, tag }, v) : t.no === 'full' ? say('tagsFull', { thing, n: `${t.also.length}` }, v) : say(t.no === 'has' ? 'tagHas' : 'tagHasNot', { thing, tag }, v)); continue; }
    // A group may be called so too. To share something is more than a tag, so they say which it is.
    const group = off ? undefined : h.shelves?.all.find((g) => !g.over && [g.name, g.called].some((n) => n && fold(n) === fold(tag)));
    if (group) out.asks.push({ text: say('tagOrGroup', { tag }, v), options: [{ key: 'tag', label: say('myTag', {}, v), deeds: [deed()] }, { key: 'group', label: say('theGroup', {}, v), shares: { on: group.id, do: 'copy', own: id, name: of.name } }] });
    else if (t.which) { const names = apartBy(t.which); out.asks.push({ text: say('whichTag', { tag }, v), options: t.which.map((x, i) => ({ key: `g${i + 1}`, label: names[i], deeds: [deed(x.id, x.name)] })) }); }
    else out.deeds.push(deed());
  }
  return out;
}

// ---- the answer, said and not tapped
/** The answer that they said, by its sign or by the very words on the button. */
export const saidOne = (r: Replying | undefined, x: string, bySign: boolean): Option | undefined => { const i = bySign ? r?.options.findIndex((_, n) => `Q0${String.fromCharCode(97 + n)}` === x) : r?.options.findIndex((o) => fold(o.label) === fold(x.trim().replace(/[.!]+$/, ''))); return i === undefined || i < 0 ? undefined : r!.options[i]; };
