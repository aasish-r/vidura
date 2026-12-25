// Who was meant: which medicine, of which person. The one place for it, and every act on a medicine asks here before it is done: a stop, a dose that is left out or marked, another hour, a new beginning (the LEAD, 8000869215).
// It knows the words that were said, the names on record, whose they are and what is due. It is never told what a reader wrote: a name that nobody said is no reason to act.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { likeness, ownerOf } from './alike.ts';
import { bare } from './daywords.ts';
import type { Asks, Hands, Me, Medicine, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { usual } from './said-open.ts';
import { otherName, partSaid } from './which.ts';

/** What each kind of deed does to a medicine that is on record. A new kind has to be written in here before this file can be built, so none comes in past it. */
const ACTS = {
  drop: 'act', move: 'act', forget: 'act', log: 'mark', done: 'mark', correct: 'near', task: 'again', event: 'again',
  spend: 'none', receive: 'none', lend: 'none', borrow: 'none', track: 'none', goal: 'none', remember: 'none', note: 'none', words: 'none', plan_day: 'none', plan_week: 'none', address: 'none',
} as const satisfies Record<Deed['do'], 'act' | 'mark' | 'near' | 'again' | 'none'>;
type Kind = 'act' | 'mark' | 'near' | 'none';
const kindOf = (d: Deed): Kind => { const k = ACTS[d.do]; return k === 'again' ? (d.resumes ? 'act' : 'none') : k; };

const words = (s: string): string[] => s.normalize('NFC').match(/[\p{L}\p{M}]+|\d+/gu) ?? [];
const MY = /(?<!\p{L})(?:my|mine|mera|meri|mere|apna|apni|naa|na|en|ennoda|mi|mis|mon|ma|mes|meine?[nrs]?|minha|meu|mio|mia|मेरा|मेरी|मेरे|अपनी|నా|என்)(?!\p{L}|\p{M})/iu, IT = /(?<!\p{L})(?:it|that|this|them|ise|isko|use|usko|इसे|उसे)(?!\p{L}|\p{M})/iu;
/** "Took both", "all my tablets": nobody is left out, so nobody is asked which. */
const EVERY = /(?<!\p{L})(?:both|all|dono|donon|sab|saari|rendu|irandu|ambas|ambos|todas|todos|deux|toutes|beide|alle|entramb[ei]|tutte)(?!\p{L}|\p{M})/iu;
/** "The vitamin", "my insulin": no word for any tablet. Has none of them that name, it is not known which is meant. */
const OF_A_KIND = /(?<!\p{L})(?:vitamins?|insulin|inhaler|syrup|drops|injection|antibiotics?|painkiller|iron|calcium|zinc)(?!\p{L})/iu;
/** One medicine on record, under all its names and with all its hours. */
interface One { name: string; owner?: string; ids: string[]; at: string[]; all: Medicine[]; own: string[] }
function onRecord(meds: Medicine[]): One[] {
  const out: One[] = []; for (const m of meds) {
    const same = out.find((x) => x.ids.includes(m.id) || fold(x.name) === fold(m.name)); if (same) { if (!same.ids.includes(m.id)) same.ids.push(m.id); same.all.push(m); if (m.at && !same.at.includes(m.at)) same.at.push(m.at); continue; }
    const owner = ownerOf(m.name); out.push({ name: m.name, ...(owner !== undefined ? { owner } : {}), ids: [m.id], at: m.at ? [m.at] : [], all: [m], own: words(m.name).filter((w) => !saysMedicine(w) && !(owner !== undefined && (fold(w) === fold(String(owner)) || /^(?:s|ki|ka|ke|my)$/i.test(w)))) });
  } return out;
}
const isSaid = (w: string, said: string[]): boolean => said.some((x) => bare(x) === bare(w) || (w.length > 2 && fold(x) === fold(w)) || (/[^\p{Script=Latin}\p{N}]/u.test(x) && likeness(x, w) === 'same'));

export interface Meant { one?: One; several?: One[]; ask: One[] }
/** Everything that the words settle. `several`: more than one is named, each by a word of its own. `ask`: whoever it could be. */
export function whoMeant(said: string, meds: Medicine[], kind: Kind, now: string, near?: string): Meant {
  const all = onRecord(meds), ring = all.filter((x) => x.at.length), text = words(usual(said, meds).replace(/(?<!\p{L})(?:\p{L}\.){2,}/gu, (x) => `${x.replaceAll('.', '')} `)), whose = ownerOf(said), my = MY.test(said);
  // "My" is never somebody else's. A person who is named has only their own. Nobody named: one's own comes first, if a name is said.
  const theirs = (x: One): boolean => (whose !== undefined ? x.owner !== undefined && fold(String(x.owner)) === fold(String(whose)) : my ? x.owner === undefined : true), pool = all.filter(theirs), from = pool.length ? pool : all;
  // A word that two names share says neither of them.
  const has = (x: One): string[] => x.own.filter((w) => isSaid(w, text)), alone = (x: One, w: string): boolean => !from.some((y) => y !== x && (whose !== undefined || (x.owner === undefined) === (y.owner === undefined)) && y.own.some((v) => fold(v) === fold(w)));
  const named = from.filter((x) => has(x).some((w) => alone(x, w))), firm = whose === undefined && named.some((x) => x.owner === undefined) ? named.filter((x) => x.owner === undefined || !named.some((y) => y.owner === undefined && y.own.join() === x.own.join())) : named;
  if (firm.length === 1) return { one: firm[0], ask: [] }; if (firm.length) return { several: firm, ask: firm };
  // Written in another way: "b.p. tab". Still only where no other one has that word.
  const loose = from.filter((x) => namedIn(said, x.all).length > 0); if (loose.length === 1 && !from.some((x) => x !== loose[0] && has(x).length)) return { one: loose[0], ask: [] };
  if (EVERY.test(said)) return { several: from, ask: from };
  // One that is over is found by its name and never by "my tablet".
  const live = from.filter((x) => !x.all.every((m) => m.over)), shared = live.filter((x) => has(x).length), could = shared.length ? shared : kind === 'mark' ? live : (ring.filter((x) => live.includes(x)).length ? ring.filter((x) => live.includes(x)) : live);
  // "It": what was spoken of just before, and nothing that a reader puts in its place.
  if (near && !shared.length && (kind === 'near' || (IT.test(said) && !saysMedicine(said)))) { const x = could.find((y) => y.ids.some((id) => near === id || near.startsWith(`${id}@`))); if (x) return { one: x, ask: [] }; }
  if (kind === 'mark') {
    // A mark: only when exactly one of one's own is due. Its hour has come, and it is not marked.
    const due = could.filter((x) => x.all.some((m) => m.doses?.some((d) => !d.took && d.at <= now))), mine = due.filter((x) => x.owner === undefined);
    if (whose !== undefined ? due.length === 1 : mine.length === 1 && (my || due.length === 1)) return { one: whose !== undefined ? due[0] : mine[0], ask: [] };
    return could.length === 1 && (could[0].owner === undefined || whose !== undefined) ? { one: could[0], ask: [] } : { ask: due.length > 1 ? due : could };
  }
  if (!shared.length && (otherName(said) || namesOne(said) || OF_A_KIND.test(said))) return { ask: could };   // it has a name of its own, and that is none of these
  // "Tonight", "in the morning": they say which, where only one rings then.
  const part = partSaid(said) ?? (/(?<!\p{L})(?:tonight|raat)(?!\p{L})/iu.test(said) ? 'night' : undefined), then = part ? could.filter((x) => x.at.some((at) => { const n = +at.slice(0, 2); return part === 'morning' ? n >= 4 && n < 12 : part === 'afternoon' ? n >= 11 && n < 18 : n >= 16 || n < 4; })) : could;
  if (then.length === 1 && (then[0].owner === undefined || whose !== undefined)) return { one: then[0], ask: [] };
  return { ask: could };
}

/** For one deed: nothing where the words mean the medicine that it would touch. Else the ones it could be. */
export function notSaid(d: Deed, said: string, me: Me): Medicine[] | undefined {
  const meds = me.medicines ?? [], k = kindOf(d); if (d.picked || k === 'none' || !(d.dose || meds.some((m) => m.id === d.id))) return undefined;
  const mine = meds.find((m) => m.id === (d.replaces ?? d.id)) ?? meds.find((m) => fold(m.name) === fold(d.dose ?? '')); if (!mine) return undefined;   // not on record: it is written down as it was said
  // "I skipped it" tells of a dose, also when a reader calls it a stop. "Skip it today" is a wish, also when a reader calls it a dose that was left out.
  const x = whoMeant(said, meds, k === 'act' && d.do === 'drop' && TOLD.test(said) ? 'mark' : k === 'mark' && !TOLD.test(said) && WISH.test(said) ? 'act' : k, me.now, (me.here ?? me.last)?.id), right = (y: One): boolean => y.ids.includes(mine.id);
  return (x.one && right(x.one)) || x.several?.some(right) ? undefined : (x.one ? [x.one] : x.ask).map((y) => y.all[0]);
}
const WISH = /(?<!\p{L})(?:skip|leave out|will not|won['’]?t|chh?od(?:o| do| dena)|छोड़ (?:दो|देना))(?!\p{L}|\p{M})/iu;
const TOLD = /(?<!\p{L})(?:skipped|missed|forgot\w*|did ?n['’]?t|did not|nahi+n? li\w*|bhool)(?!\p{L})/iu;
/** Before anything is filed: the question for the first deed that would touch a medicine that nobody meant. A button that was pressed has said it already (`picked`). */
export function settled(deeds: Deed[], said: string, h: Hands, v: Voice): { question: Asks; rest: Deed[] } | undefined {
  for (const d of deeds) {
    const list = notSaid(d, said, h.me); if (!list) continue; const { turn: _, replaces: __, rests: ___, ...open } = d;
    return { rest: deeds.filter((y) => y !== d), question: { text: say('whichOne', {}, { ...v, address: '' }), options: [...list.slice(0, 4).map((y, i): Option => ({ key: `o${i + 1}`, label: y.name, deeds: [{ ...open, id: y.id, dose: y.name, what: y.name, picked: true }] })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
  } return undefined;
}
