// May Vidura say that it will ring? Only where the phone has said yes. Where nothing can ring, the answer itself says so, because a small line under it was not read (#65).
import { addDays, isDose, isThing, type Rec, type Thing, type Wall } from '@vidura/core';
import { say, type Voice, voiceFor } from '@vidura/assistant/lines';
import { NAMED_DAYS } from '@vidura/assistant/says-when';
import { DAYS, leadOf, ringsAt } from './agenda.ts';
import { upper } from './format.ts';
import { rings } from './open-hour.ts';
import type { Ctx } from './views/types.ts';

/** Nothing can ring here, and no phone of theirs does it. cannot: a page in a browser. no: notifications are off for Vidura on this phone. */
/** `other`: not of a medicine. That is all a page rings for, and only with a locked copy, because our server wakes it (187). */
export const silence = (c: Ctx, other?: boolean): 'cannot' | 'no' | undefined => !rings(c) ? undefined : c.place.kind === 'web' && !(other && c.place.vault && c.place.ring) ? 'cannot' : c.place.ring === 'no' ? 'no' : undefined;
/** Why this does not ring here, if it would ring on a phone. */
export const mute = (c: Ctx, r: Rec): 'cannot' | 'no' | undefined => (toRing(c, r) ? silence(c, !isDose(c.s, r)) : undefined);
/** Not asked yet, not known yet, or another device's to do: then the answer says where the thing stands, and promises nothing. */
export const promises = (c: Ctx): boolean => c.place.kind === 'phone' && c.place.ring === 'yes';
/** Would a phone still ring for this? The same rule as for what does ring. */
export const toRing = (c: Ctx, r: Rec): boolean => nextRing(c, r) !== undefined;
/** And when it does, the next time. */
export function nextRing(c: Ctx, r: Rec): Wall | undefined {
  if (!isThing(r)) { const at = isDose(c.s, r) ? r.act === 'do' && r.state === 'planned' ? r.when.start : undefined : ringsAt(c, r); return at && at > c.now ? at : undefined; }
  if (r.state === 'dropped' || r.state === 'done') return undefined;
  const all = (r.rule ? c.s.between(c.today, addDays(r.rule.from > c.today ? r.rule.from : c.today, 32)) : c.s.touching(r.id)).filter((h) => h.thing === r.id); for (const h of all) { const at = nextRing(c, h); if (at) return at; } return undefined;
}
/** Outside English, and only where the phone will do it: "Paani peena. Yaad dilaya jayega: 15:29." The day is said unless it is today. */
export function remindsLine(c: Ctx, all: Rec[], v: Voice): string | undefined {
  const [r, ...more] = all.filter((x) => isThing(x) && x.role === 'task'), at = r && !isDose(c.s, r) && !more.length && promises(c) ? nextRing(c, r) : undefined; if (!at || !isThing(r)) return undefined; const day = at.slice(0, 10) === c.today ? '' : c.f.day(at.slice(0, 10), { from: c.today });
  return `${upper(r.name)}. ${say('remindsAt', { when: [day, c.f.clock(at)].filter(Boolean).join(', ') }, v)}`;
}
/** Behind the answer to "remind me an hour before": when that is. Where nothing can ring, `silence` has the word. */
export function reminderLine(c: Ctx, all: Rec[], v: Voice): string {
  if (silence(c)) return ''; const r = all.find((x) => x.ahead !== undefined || (!isThing(x) && leadOf(c, x) !== undefined)); if (!r) return '';
  const h = isThing(r) ? undefined : r, at = nextRing(c, r); if (!at) return h && h.state === 'planned' && (h.when.start ?? `${h.when.day}T24`) > c.now ? say('aheadGone', {}, v) : '';
  const clock = c.f.clock(at), far = h ? at.slice(0, 10) !== h.when.day : (r.ahead ?? 0) >= 1440, day = far ? c.f.day(at.slice(0, 10), { from: c.today }) : '', plain = v.lang === 'en' && !v.other;
  const sure = promises(c) && at.slice(0, 10) < addDays(c.today, DAYS); return say(sure ? 'remindsAt' : 'reminderIs', { when: plain && sure ? (day ? `${/^\p{Ll}/u.test(day) ? '' : 'on '}${day} at ${clock}` : `at ${clock}`) : [day, clock].filter(Boolean).join(', ') }, v);
}
const ASKS = [['ringsNot', 'whenFor'], ['ringsNotFor', 'isItFor'], ['ringsWhich', 'whichFor'], ['remindWhat', 'whatFor'], ['howLong', 'howLongHere']] as const, GAP = '\u0000';
/** A question of Vidura's as it is asked here. "This does not ring yet. When shall I remind you?" is a promise. Where nothing can ring the question says so, and only the hour is asked for. */
export function askedHere(c: Ctx, said: string, text: string): string {
  const hush = silence(c); if (!hush) return text; const v = voiceFor('', said);
  for (const [ring, plain] of ASKS) { const [a, b] = say(ring, { thing: GAP }, v).split(GAP), i = text.indexOf(a), end = b === undefined ? i + a.length : text.indexOf(b, i + a.length); if (i >= 0 && end >= 0) return `${text.slice(0, i)}${say(hush === 'no' ? 'phoneSilent' : 'pageSilent', {}, v)} ` + say(plain, { thing: text.slice(i + a.length, end) }, v) + text.slice(b === undefined ? end : end + b.length); }
  return text;
}
/** What may stand beside the name of a thing for its ring to be all that was said: a day, one hour, and the asking itself. */
const BESIDE = new Set('remind me to of about please pls vidura hey ok okay can could you will the at on by this today tomorrow tonight in morning afternoon evening night noon midnight am pm a m p o clock half past quarter every each day daily monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec st nd rd th one two three four five six seven eight nine ten eleven twelve'.split(' '));
/** More than one thing, another hour, or a condition: one ring cannot be all of it. Nor can it where a word of time is still in the name, "call Asha on Fridays", because then nobody read it. */
const MORE = new RegExp(String.raw`\b(?:before|after|until|till|unless|except|every|each|daily|weekly|monthly|yearly|again|once|twice|thrice|times|then|later|soon|now|if|when|whenever|while|between|during|around|from|since|next|last|this|coming|following|alternate|other|(?:second|minute|hour|day|night|week|weekday|weekend|fortnight|month|year|morning|afternoon|evening)s?|noon|midday|midnight|today|tomorrow|tonight|dawn|dusk|sunset|sunrise
  |(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|${NAMED_DAYS}
  |o'?clock|half past|quarter (?:past|to)|\d+(?:st|nd|rd|th)|(?:at|by|past|to|or|and) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve))\b|\d ?[ap]\.?m\b|\b(?:at|by|on|in) \d|\d:\d|\b(?:and|or|at|to|past|on|by|in|the)$`.replace(/\n\s*/g, ''), 'i');
/** "on Christmas", "on Republic": a day by its name, at the end of what is to be done. */
const BY_NAME = /\b[Oo]n \p{Lu}[\p{L}' ]*$/u;
/** "I will remind you" is a promise. It is kept only where the one thing that was made rings at the hour that was said, nothing else was said, and the phone holds that ring already. In doubt the usual line stands, which promises nothing. */
export function promised(c: Ctx, r: Thing, said: string, sure = false): boolean {
  if (!promises(c) || isDose(c.s, r)) return false; const at = nextRing(c, r); if (!at || at.slice(0, 10) >= addDays(c.today, DAYS)) return false; if (sure) return true;
  const low = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim(), name = low(r.name).replace(/^do not /, ''), all = low(said), i = all.indexOf(name); if (i < 0 || MORE.test(name) || BY_NAME.test(r.name)) return false;
  const rest = `${all.slice(0, i)} ${all.slice(i + name.length)}`, words = rest.match(/\d+|\p{L}+/gu) ?? []; if (/[/,;-]\s*\d/.test(rest) || (rest.match(/\d{1,2}(?::\d{2})? ?[ap]\.?m\b|\bat (?:\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)|\d:\d\d/g)?.filter((x) => !/^at \d/.test(x)).length ?? 0) > 1 || (rest.match(/\bat\b/g)?.length ?? 0) > 1) return false;
  // One day at most, and the hour that rings is one of the figures that were said.
  const h = +at.slice(11, 13), figures = words.filter((w) => /^\d+$/.test(w)).map(Number); if (new Set(words.filter((w) => /^(?:today|tomorrow|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/.test(w))).size > 1 || (figures.length > 0 && !/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)\b/.test(rest) && !figures.some((n) => n === h || n === h % 12 || (n === 12 && h % 12 === 0)))) return false;
  return words.every((w) => /^\d+$/.test(w) || BESIDE.has(w) || (w === 'not' && /^do not /i.test(r.name)));
}
