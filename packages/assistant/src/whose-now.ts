// "Give Amma Aspirin every day at 8 pm", and then "No, that is mine" (#147). It is asked once, with both names, and only a yes changes anything.
// No record changes its owner: the one is ended and the other is set up, so what somebody took stays with whoever took it, and an hour that another device adds for Amma meanwhile rings for Amma.
// It is heard only right after the sentence that set up this one medicine, and only where the whole sentence says so. "Nahi, meri nahi hai", "Divya ki nahi" and "Is it Divya's?" say the opposite or ask, and change nothing.
// No native speaker has read these words.
import { canon, fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { daysText } from './confirm.ts';
import type { Asks, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { onDays } from './rhythm.ts';
import { whoseIs } from './whose.ts';

const LINE = {
  me: ['Shall {thing} ring for you, {when}, and no longer for {from}?', '{thing}, {when}: kya yeh aapke liye baje, {from} ke liye nahi?', '¿Que {thing} suene para ti, {when}, y ya no para {from}?', 'Que {thing} toque para você, {when}, e não mais para {from}?', 'Faut-il que {thing} sonne pour vous, {when}, et plus pour {from} ?', 'Soll {thing} für dich klingeln, {when}, und nicht mehr für {from}?', '{thing} deve suonare per te, {when}, e non più per {from}?'],
  them: ['Shall {thing} ring for {to}, {when}, and no longer for you?', '{thing}, {when}: kya yeh {to} ke liye baje, aapke liye nahi?', '¿Que {thing} suene para {to}, {when}, y ya no para ti?', 'Que {thing} toque para {to}, {when}, e não mais para você?', 'Faut-il que {thing} sonne pour {to}, {when}, et plus pour vous ?', 'Soll {thing} für {to} klingeln, {when}, und nicht mehr für dich?', '{thing} deve suonare per {to}, {when}, e non più per te?'],
  other: ['Shall {thing} ring for {to}, {when}, and no longer for {from}?', '{thing}, {when}: kya yeh {to} ke liye baje, {from} ke liye nahi?', '¿Que {thing} suene para {to}, {when}, y ya no para {from}?', 'Que {thing} toque para {to}, {when}, e não mais para {from}?', 'Faut-il que {thing} sonne pour {to}, {when}, et plus pour {from} ?', 'Soll {thing} für {to} klingeln, {when}, und nicht mehr für {from}?', '{thing} deve suonare per {to}, {when}, e non più per {from}?'],
};
/** "No es para Divya" and "não é minha" are no "no" with something after it. So a comma parts them, or English words that can be nothing else. */
const NO = '(?:(?:no|nahi+n?|nah|oh no|sorry|não|nao|non|nein) ?[,.!;:] *)*(?:(?:no|nahi+n?|nah|oh no|sorry|não|nao|non|nein) ?[,.!;:] *|(?:no|oh no|sorry) (?=(?:that|this|it)(?![\\p{L}\\p{M}])))', IT = '(?:(?:that|this|it)(?: one)?(?: is|[’\']?s| was) |(?:yeh|ye|woh|vo) |(?:es|era|é|e|è|c[’\']est|das ist|es ist|ist) )?', END = '[.! ]*$';
const MINE = new RegExp(`^${NO}${IT}(?:mine|for me|for myself|me|my (?:own|tablet|medicine|pill)|mer[aei](?: (?:hai|goli|dawa|dawai))*|mere liye(?: hai)?|para m[ií]|m[ií][ao]|(?:a |é )?minha|pra mim|para mim|pour moi|à moi|la mienne|le mien|für mich|mein[es]?|per me|(?:la |il )?mi[ao])${END}`, 'iu');
const NAME = '((?!(?:not|nahi+n?|nicht|pas|no|non|the|a|an|my|your|his|her|it|that|this|every|only|today|tomorrow|tonight|at|for|me|mine)(?![\\p{L}\\p{M}]))\\p{L}[\\p{L}\\p{M}]+)', THEIRS = new RegExp(`^${NO}${IT}(?:for (?:my )?|para |pour |für |per )?${NAME}(?:['’]s)?(?: (?:k[aie]|ke liye))?(?: (?:hai|tablet|goli|dawa))*${END}`, 'iu');
/** Words that stand where a name could, with a capital or without. */
const NOBODY = /^(?:both|all|everyone|everybody|nobody|noone|someone|somebody|him|her|them|us|you|sir|madam|dinner|lunch|breakfast|wait|stop|sorry|thanks|yes|ok|okay|never|later|morning|evening|night|dono|sab|sabke|koi|haan)$/i;
type People = { people: { name: string }[]; name?: string };
const first = (x: string): string => fold(x.trim().split(/\s+/)[0]);
/** For whom it is said to be: `''` is the person themself. Undefined: this is not what was said, or nobody can tell who is meant: two of that name, or a word that is no name. */
export function nowFor(said: string, who: string | undefined, { people, name: own }: People): string | undefined {
  const s = said.normalize('NFC').trim(); if (/[?？]/.test(s)) return undefined;
  // Somebody on record comes first: "No, Mia" is no Italian "mine" where there is a Mia.
  const name = THEIRS.exec(s)?.[1], known = name ? people.filter((p) => first(p.name) === fold(name)) : []; if (known.length > 1) return undefined; if (known.length) return known[0].name.split(/\s+/)[0];
  if (MINE.test(s) || (name && own && first(own) === fold(name))) return ''; if (!name || !who || first(who) !== fold(name) || NOBODY.test(name) || !/^\p{Lu}/u.test(name)) return undefined; return name;
}
type Silent = Pick<typeof import('./silent.ts'), 'clockOf' | 'lineOf' | 'same'>;
/** The medicine without its owner, or nothing where a second name of the owner may have stayed in it: "Kiran's Shah Aspirin". */
const bareName = (m: Medicine, h: Hands): string | undefined => { const from = whoseIs(m.name), name = from ? m.name.replace(/^.*?(?:['’]s| k[aie]) /iu, '') : m.name; return from && h.me.people.some((p) => first(p.name) === fold(from) && p.name.split(/\s+/).slice(1).some((x) => fold(x) === first(name))) ? undefined : name; };
/** What a yes does: the one ends, and the other has the same hours, days, first day and last day. Nothing where the other one has this medicine already: its own hours are not touched by a sentence that did not speak of them. */
function handed(m: Medicine, to: string, h: Hands, { same }: Silent): Deed[] | undefined {
  const name = bareName(m, h); if (!name) return undefined; const thing = to ? `${to}'s ${name}` : name; if ((h.me.medicines ?? []).some((x) => x.at && fold(x.name) === fold(thing))) return undefined;
  const hours = [...new Map(same(m, h.me.medicines ?? []).filter((x) => x.at).map((x) => [x.id, x])).values()], person = to ? h.me.people.find((p) => first(p.name) === fold(to)) : undefined; if (!hours.length) return undefined;
  return [{ do: 'drop', what: m.name, dose: m.name, id: m.id, when: {} }, ...hours.map((x): Deed => { const from = h.stands?.(x.id)?.first; return onDays({ do: 'task', what: thing, dose: thing, repeat: 'daily', when: { at: x.at! }, ...(to ? { who: { name: to, ...(person ? { id: person.id } : {}) } } : {}) }, { ...x.often, ...(from ? { from } : {}) }); })];
}
/** The one question, with the rules of silent.ts, which whoever asks has fetched. Or nothing, where it is theirs already or not all of it is known. */
export function goesOver(m: Medicine, said: string, who: string | undefined, h: Hands, v: Voice, silent: Silent): Asks | undefined {
  const to = nowFor(said, who, h.me), from = whoseIs(m.name) ?? ''; if (to === undefined || fold(to) === fold(from)) return undefined;
  const deeds = handed(m, to, h, silent); if (!deeds) return undefined;
  const when = [...new Set(deeds.slice(1).map((d) => `${daysText(d, h, v)}, ${silent.clockOf(h, d.when.at!)}`))].join('; ');
  return { text: silent.lineOf(LINE[!to ? 'me' : from ? 'other' : 'them'], v, { thing: bareName(m, h)!, when, to, from }), options: [{ key: 'over', sure: true, label: say('yesMedicine', {}, v), deeds }, { key: 'leave', label: say('leaveIt', {}, v) }] };
}
/** A yes to an old question: only where everything still stands as it was when it was asked. Else an hour that was added since would end, and nobody would have it. */
export function stillSo(deeds: Deed[], h: Hands, silent: Silent): boolean {
  const m = h.me.medicines?.find((x) => x.id === deeds[0]?.id), now = m && handed(m, deeds[1]?.who?.name ?? '', h, silent), plain = (all: Deed[]) => canon(JSON.parse(JSON.stringify(all.slice(1).map(({ who, ...d }) => ({ ...d, who: who?.name ?? '' }))))); return !!now && plain(now) === plain(deeds);
}
