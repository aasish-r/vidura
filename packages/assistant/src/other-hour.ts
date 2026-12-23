// A medicine that rings already, and an hour that it does not ring at (L1's find after #69): "Move my BP tablet to 8 am" made two of one, and nothing said so.
// One that is moved is moved, and anything else is asked: instead, or as well? It stands before everything that is filed, whoever read the sentence and whichever button was tapped.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import type { Asks, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';

/** They said themselves that it is one more. */
const MORE = /(?<!\p{L})(?:also|too|as well|additional(?:ly)?|extra|one more|another|second|bhi|aur ek|tambi[eé]n|tamb[eé]m|aussi|auch|anche|भी)(?!\p{L}|\p{M})/iu;
const mins = (at: string): number => +at.slice(0, 2) * 60 + +at.slice(3), apart = (a: string, b: string): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** Of two hours, one is meant without a word when it is this near and the next one is this much further. */
const NEAR = 120, FURTHER = 240;

/** The deeds as they may be filed, or the question that comes first. `rest`: what else the sentence holds, and is filed meanwhile. */
export function otherHour(deeds: Deed[], said: string, h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const mine = deeds.filter((d) => d.dose && d.when.at && !d.replaces && !d.beside && ((d.do === 'move' && !d.when.day) || ((d.do === 'task' || d.do === 'event') && d.repeat && !d.when.untilDay))), names = new Set(mine.map((d) => fold(d.dose!))); if (names.size !== 1) return { deeds };
  const rings = [...new Map((h.me.medicines ?? []).filter((m): m is Medicine & { at: NonNullable<Medicine['at']> } => !!m.at && names.has(fold(m.name))).map((m) => [m.id, m])).values()].sort((a, b) => (a.at < b.at ? -1 : 1)), fresh = mine.filter((d) => !rings.some((m) => m.at === d.when.at)); if (!rings.length || !fresh.length) return { deeds };
  const [d] = fresh, moves = d.do === 'move', clock = (at: string) => h.f.clock(`${h.me.today}T${at}` as `${string}T${string}` as Parameters<Hands['f']['clock']>[0]), quiet = { ...v, address: '' }, now = h.me.now.slice(11, 16),
    // Moved to eight in the morning at ten: tonight's would be gone, and nobody told. It stays for today (deeds.ts does it), and the line says so. One o'clock at night is this night's, so nothing stays for it: that would be two in four hours.
    instead = (m: (typeof rings)[number]) => ({ replaces: m.id, ...(d.when.at! <= now && d.when.at! >= '04:00' && m.at > now && m.doses?.some((x) => x.id.startsWith(m.id) && !x.took && x.at > h.me.now) ? { stays: m.at } : {}) }), as = (m: (typeof rings)[number]): Deed[] => mine.map((x) => (x === d ? { ...x, ...instead(m) } : { ...x, beside: true }));
  if (moves) {
    const near = [...rings].sort((a, b) => apart(a.at, d.when.at!) - apart(b.at, d.when.at!)); if (rings.length === 1 || (apart(near[0].at, d.when.at!) <= NEAR && apart(near[1].at, d.when.at!) >= FURTHER)) return { deeds: deeds.map((x) => (x === d ? { ...x, ...instead(near[0]) } : x)) };
  } else if (MORE.test(said)) return { deeds };
  const list = rings.map((m) => clock(m.at)).join(', '), at = fresh.map((x) => clock(x.when.at!)).join(', ');
  return { rest: deeds.filter((x) => !mine.includes(x)), question: { text: say(moves ? 'whichMoves' : 'ringsAlready', { thing: d.dose!, times: list, time: at }, quiet), options: [
    ...rings.slice(0, 4).map((m) => ({ key: `i${m.at.slice(0, 2)}${m.at.slice(3)}`, label: say('insteadOf', { time: clock(m.at) }, v), deeds: as(m) })), ...(moves ? [] : [{ key: 'well', label: say('asWell', {}, v), deeds: mine.map((x): Deed => ({ ...x, beside: true })) }]), { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
