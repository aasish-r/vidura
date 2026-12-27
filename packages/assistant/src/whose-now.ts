// "Give Amma Aspirin every day at 8 pm", and then "No, that is mine" (#147). It is asked once, with both names, and only a yes changes anything.
// No record changes its owner: the one is ended and the other is set up, so what somebody took stays with whoever took it, and an hour that another device adds for Amma meanwhile rings for Amma.
// It is heard only right after the sentence that set up this one medicine, and only where the whole sentence says so. "Nahi, meri nahi hai", "Divya ki nahi" and "Is it Divya's?" say the opposite or ask, and change nothing.
// No native speaker has read these words.
import { fold } from '@vidura/core';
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
/** For whom it is said to be: `''` is the person themself. Undefined: this is not what was said, or somebody is named whom neither the reader nor the record knows. */
export function nowFor(said: string, who: string | undefined, people: { name: string }[]): string | undefined {
  const s = said.normalize('NFC').trim(); if (/[?？]/.test(s)) return undefined; if (MINE.test(s)) return '';
  const name = THEIRS.exec(s)?.[1], first = (x: string) => fold(x.trim().split(/\s+/)[0]); if (!name) return undefined;
  const known = people.find((p) => first(p.name) === fold(name)); return known ? known.name.split(/\s+/)[0] : who && first(who) === fold(name) ? `${name[0].toUpperCase()}${name.slice(1)}` : undefined;
}
/** The one question, with the rules of silent.ts, which whoever asks has fetched. Or nothing where it is theirs already, or its hours are not all known. */
export function goesOver(m: Medicine, said: string, who: string | undefined, h: Hands, v: Voice, { clockOf, lineOf, same }: Pick<typeof import('./silent.ts'), 'clockOf' | 'lineOf' | 'same'>): Asks | undefined {
  const to = nowFor(said, who, h.me.people), from = whoseIs(m.name) ?? '', name = from ? m.name.replace(/^.*?(?:['’]s| k[aie]) /iu, '') : m.name; if (to === undefined || fold(to) === fold(from)) return undefined;
  const hours = [...new Map(same(m, h.me.medicines ?? []).filter((x) => x.at).map((x) => [x.id, x])).values()]; if (!hours.length) return undefined;
  const person = to ? h.me.people.find((p) => fold(p.name.split(/\s+/)[0]) === fold(to)) : undefined, thing = to ? `${to}'s ${name}` : name;
  const fresh = hours.map((x): Deed => onDays({ do: 'task', what: thing, dose: thing, repeat: 'daily', when: { at: x.at! }, ...(to ? { who: { name: to, ...(person ? { id: person.id } : {}) } } : {}) }, x.often));
  const when = [...new Set(hours.map((x, i) => `${daysText(fresh[i], h, v)}, ${clockOf(h, x.at!)}`))].join('; ');
  return { text: lineOf(LINE[!to ? 'me' : from ? 'other' : 'them'], v, { thing: name, when, to, from }), options: [{ key: 'over', sure: true, label: say('yesMedicine', {}, v), deeds: [{ do: 'drop', what: m.name, dose: m.name, id: m.id, when: {} }, ...fresh] }, { key: 'leave', label: say('leaveIt', {}, v) }] };
}
