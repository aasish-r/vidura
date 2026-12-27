// When a site was in front and somebody was there. No browser in here: what was seen at one moment goes in, and a stretch comes out.

/** What was seen just now. site: in the tab in front of the window that has the focus. there: somebody touched the computer in the last two minutes. sound: that tab plays. shut: the computer is locked, so nobody is there, whatever plays. */
export interface Look { site?: string; there: boolean; sound: boolean; shut?: boolean }
/** One that goes on. seen: the last time anybody looked. sure: until then it counts though nobody touches anything, because it played. */
export interface Open { site: string; from: number; seen: number; sound: boolean; sure: number }
export type Stretch = [site: string, from: number, to: number];

/** Nobody has touched anything for so long: then nobody is there. The two minutes themselves are not counted, because nobody saw them. */
export const AWAY = 120_000;
/** It is looked at every 30 seconds, the most often that Chrome allows. Where nobody looked for so long, the computer slept or the browser was gone, and that time is a gap. */
export const GAP = 100_000;

const alone = (l: Look): boolean => !!l.shut || (!l.there && !l.sound);
/** When what was open ended, if `now` is seen next. beat: nothing told of a change, and the look every 30 seconds found it. Then nobody knows when it was, and only what was seen counts. */
function end(o: Open, l: Look, now: number, beat: boolean): number {
  if (now < o.seen || now - o.seen > GAP) return o.seen;                       // also when the clock was put back
  if (l.shut || !alone(l)) return beat ? o.seen : now;
  return Math.max(o.from, o.sound ? now : o.sure, now - AWAY);
}
export function step(o: Open | undefined, l: Look, now: number, beat = false): { open?: Open; done?: Stretch } {
  const same = !!o && o.site === l.site && !alone(l) && now >= o.seen && now - o.seen <= GAP;
  if (same) return { open: { ...o, seen: now, sound: l.sound, sure: o.sound ? now : o.sure } };
  const to = o ? end(o, l, now, beat) : 0, done: Stretch | undefined = o && to - o.from >= 1000 ? [o.site, o.from, to] : undefined;
  return { ...(l.site && !alone(l) ? { open: { site: l.site, from: now, seen: now, sound: l.sound, sure: now } } : {}), ...(done ? { done } : {}) };
}
/** Beside the ones before. Somebody who went on where they were has one stretch and not two. */
export function put(all: Stretch[], s: Stretch): Stretch[] {
  const last = all.at(-1); return last && last[0] === s[0] && s[1] >= last[2] && s[1] - last[2] <= 1000 ? [...all.slice(0, -1), [last[0], last[1], s[2]]] : [...all, s];
}
