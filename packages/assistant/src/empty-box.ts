// "Thyronorm is finished in the box, order more": the tablets are used up, and nobody said that the treatment ends (the LEAD, 25 December). It becomes a task to order more, the medicine rings on, and no question about stopping it is ever put.
// The other one, "the course is finished", "the doctor stopped it", "I am finished with it", is about the treatment: that is asked, as before (159). No native speaker has read these words.
import { fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Act } from './acts.ts';
import { likeness, ownerOf } from './alike.ts';
import type { Medicine } from './hands.ts';
import type { Voice } from './lines.ts';
import { plain } from './meals.ts';
import { ERRAND, namedIn, saysMedicine } from './medicine.ts';
import { tookSaid } from './taken.ts';
import { otherName } from './which.ts';

const word = (...x: string[]): RegExp => new RegExp(`(?<![\\p{L}'])(?:${x.join('|')})(?!\\p{L})`, 'u');
/** The treatment is what ends, or a person has finished with it. */
const TREATMENT = word('courses?|treatment|therapy|discontinu\\w*|stop\\w*|quit\\w*|cancel\\w*|for good|forever|anymore|any more|no longer|cured|kors|kurs|ilaa?j\\w*|chikitsa\\w*|chikits\\w*|sikich\\w*|band(?:h)? (?:kar|ho|ki)\\w*|behandlung|kur|abgesetzt|tratamiento|tratamento|traitement|terapia|trattamento|cura|nehme|nehmen|prends|prendrai|tomo|prendo', "(?:i|we)(?: am| was|'m| are)? (?:finished|done|through)(?! (?:all|the last))");
/** Who may have ended it, where nothing more is wanted. "Ask the doctor for more" is about the box. */
const DOCTOR = word('doctors?|dr|prescri\\w*|arzt|arztin|medico|medica|medecin');
/** "Breakfast is over, Telma ...": what is over is the meal. */
const MEAL = word('breakfast|lunch|dinner|supper|meals?|food|khana|nashta|tiffin|saap+a\\w*');
/** A question, a doubt, a no, a condition, or only today's. */
const NOT_SO = word("if|when|once|until|before|unless|not|isn't|hasn't|never|today's|for today|for now|for tonight|for the day|jab|agar|yadi|jab tak|nahi+n?|aaj ki|wenn|sobald|nicht|cuando|si|quando|quand|remind\\w*|yaad|wish");
/** In the south a verb carries its "not" at the end: "it has not run out". */
const NOT_AT_END = /(?:లేదు|ல்லை|ல்ல|ಿಲ್ಲ|ില്ല)(?![\p{L}\p{M}])/u;
/** The tablets are what ends: said of a thing, and not of a person. */
const OUT = word('(?:ran|run|runs|running) out|(?:is|are|am|was|almost|nearly) (?:all )?out of|running (?:low|short)|used up|last (?:strip|tablet|pill|one)', "(?:is|are|'s|got|has|have|was|were|almost|nearly|all|completely) (?:just |already |now |almost |nearly |all |completely |about to be |getting )*(?:finished|finishing|finish|over|empty|gone)", '(?:box|bottle|strip|packet|pack) (?:is )?(?:empty|finished|over)', '(?:no|not any|none|few|two|three|one|only \\S+)(?: more)? (?:\\S+ ){0,3}left',
  'khat+a?m|khallas|khali|samapt|sanpal\\w*|sampal\\w*|sampl\\w*|sampat\\w*|shesh|sesh|phur\\w*|furi\\w*|puri thai|muk+ ga\\w*|muka?i?|bachi nahin?', 'a?yi?poy\\w*|ai ?poy\\w*|kh?aa?li\\w*|(?:t|th)+i+r(?:n|nth?)\\w*|(?:mudi\\w*|mutin\\w*) ?(?:po\\w*|chu\\w*|du\\w*|tu\\w*)?|mugi\\w*|theer\\w*|tirnn?\\w*',
  '(?:se )?(?:me )?(?:ha |han )?(?:acab\\w*|termin(?:ad[oa]s?|o|aron)|agot\\w*)|(?:quede|estoy|fiquei|estou) (?:sin|sem)|no (?:me )?quedan?|nao (?:tenho|tem) mais|esgot\\w*|terminou', "(?:n'ai|n'y a|reste) plus(?: de)?|est (?:fini\\w*|vide|termine\\w*|epuise\\w*)|sont (?:finis|finies|epuise\\w*)|a court de", '(?:ist|sind|ging\\w*|geht|gehen) (?:mir )?(?:\\S+ )?(?:alle|leer|aus|zu ende|ausgegangen|aufgebraucht)|aufgebraucht|kein\\w* (?:\\S+ ){0,2}mehr', '(?:e|sono) (?:finit\\w*|terminat\\w*|esaurit\\w*|vuot\\w*)|esaurit\\w*|non ho piu');
/** More of it is wanted. */
const MORE = word('(?:order|buy|get|need|bring|want) (?:\\S+ ){0,2}(?:more|some|another|new|again|a refill)|re-?order|refill\\w*|restock|order|for more', '(?:aur )?(?:manga|mangwa|mangva|mangava)\\w*|kharid\\w*|(?:nayi|naya|aur) (?:la|le)\\w*|la(?:ni|na|o|do) (?:hai|hogi)?|order kar\\w*', 'tep+inch\\w*|tecch\\w*|kona\\w*|vaang\\w*|vang\\w*', 'pedir|pide|comprar?|compra|encarg\\w*|encomend\\w*', 'command\\w*|acheter|achete|rachet\\w*', '(?:nach)?bestell\\w*|besorg\\w*|kauf\\w*', 'ordin\\w*|compr\\w*');
/** "I have finished all my BP tablets" is a person who took them, unless more is wanted in the same breath. */
const ANY_END = word('finished|over|done|empty|gone|out|ended|finit\\w*|fini\\w*|acab\\w*|terminad\\w*');
const SMALL = /^(?:please|pls|so|and|then|ok|okay|sir|madam|aur|toh?|to|ji|bitte|por|favor|s'il|te|vous|plait|per|favore|also|it|them|some|for|me|my|the|soon|quickly|jaldi|today|tomorrow|kal|aaj)$/;

/** "It's finished" is "it is finished". */
const told = (x: string): string => plain(x).replace(/[’‘]/g, "'").replace(/(?<=\p{L})'s (?=(?:all |now |already |almost |nearly )*(?:finished|over|empty|gone))/gu, ' is ');
/** "Potachu" too, as it is typed. */
const took = (x: string): boolean => tookSaid(x) || /(?<!\p{L})po+t+a\w*/u.test(plain(x));
/** Every medicine that these words name, in every script and beside every article. */
const namesIn = (x: string, all: Medicine[]): Medicine[] => { const found = namedIn(x, all); if (found.length) return found; const w = x.normalize('NFC').replace(/[\u200b-\u200d]/g, '').match(/[\p{L}\p{M}\d]+/gu) ?? []; return all.filter((m) => (m.name.match(/[\p{L}\p{M}\d]+/gu) ?? []).some((n) => n.length > 3 && !saysMedicine(n) && fold(n) !== ownerOf(m.name) && w.some((y) => fold(y) === fold(n) || (/[^\p{Script=Latin}\p{M}\d]/u.test(y) && likeness(y, n) === 'same')))); };
/** "My tablets are finished", and one medicine is on record: that one. Not "Amma's sugar tablet": it has a name or an owner that this one has not. */
const nameless = (x: string, only: Medicine[]): boolean => only.length === 1 && saysMedicine(x) && !otherName(x) && ownerOf(x) === ownerOf(only[0].name);
/** `of`: the medicines whose box is empty. `whole`: nothing else is said, so it needs no reader. */
export function emptyBox(said: string, all: Medicine[]): { of: Medicine[]; whole: boolean; took: boolean } | undefined {
  if (!all.length || /[?？]/.test(said) || NOT_AT_END.test(said.normalize('NFC'))) return undefined; const s = told(said); if (TREATMENT.test(s) || NOT_SO.test(s)) return undefined; const more = MORE.test(s); if (!more && DOCTOR.test(s)) return undefined; if (!OUT.test(s) && !(more && ANY_END.test(s))) return undefined;
  // "Calcium and D3", "Telma 2.5": what stands inside a name on record parts nothing.
  const known = [...new Set(all.map((m) => m.name.trim()))].filter((n) => /[,;.!]|\s/.test(n)).sort((x, y) => y.length - x.length), kept: string[] = []; let whole = said; for (const n of known) for (let at = whole.toLowerCase().indexOf(n.toLowerCase()); at >= 0; at = whole.toLowerCase().indexOf(n.toLowerCase())) { kept.push(whole.slice(at, at + n.length)); whole = `${whole.slice(0, at)}\ue000${kept.length - 1}\ue001${whole.slice(at + n.length)}`; }
  const parts = whole.split(/[,;.!।\n]+|(?<!\p{L})(?:and|so|aur|y|e|et|und)(?!\p{L}|\p{M})/iu).map((x) => x.replace(/\ue000(\d+)\ue001/g, (_, i: string) => kept[+i]).trim()).filter(Boolean), is = parts.map((x) => { const p = told(x); return { x, out: (OUT.test(p) && (more || (!took(x) && !MEAL.test(p)))) || (more && ANY_END.test(p)), more: MORE.test(p),
        // "It's finished": the name stands in another part.
        it: p.replace(new RegExp(OUT.source, 'gu'), ' ').split(/[^\p{L}]+/u).every((w) => !w || SMALL.test(w) || /^(?:it|its|they|them|s|is|are|all|now|already|ho|ha|gayi|gaya|hai|yeh|woh)$/.test(w)), small: p.split(/\s+/).every((w) => SMALL.test(w)) }; });
  // The name stands with the empty box, or the box is of the only one that is named: "Buy milk, Metformin is finished".
  const at = is.filter((p) => p.out); if (!at.length) return undefined;
  const named = [...new Map([...at.flatMap((p) => namesIn(p.x, all)), ...(at.some((p) => namesIn(p.x, all).length || !p.it) ? [] : namesIn(said, all))].map((m) => [fold(m.name), m])).values()], only = [...new Map(all.filter((m) => m.at).map((m) => [fold(m.name), m])).values()], of = named.length ? named : nameless(at.map((p) => p.x).join(' '), only) ? only : [];
  // "Took Metformin, and the strip is empty now": it was taken as well.
  const taken = is.some((p) => !p.out && took(p.x)); if (!of.length) return undefined; return { of, whole: !taken && is.every((p) => p.out || p.small || (p.more && plain(p.x).split(/\s+/).length <= 5)), took: taken };
}
const ORDER = ['Order more {x}', '{x} aur mangwani hai', 'Pedir más {x}', 'Pedir mais {x}', 'Commander encore {x}', '{x} nachbestellen', 'Ordinare altro {x}'];
/** What stands on the list, in the language it was said in. */
export const orderMore = (of: Medicine[], v: Voice): string => ORDER[v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace('{x}', () => of.map((m) => m.name).join(', '));
/** With other things in the sentence a reader takes it apart. Whatever it made of the empty box, "finished", "taken" or "stopped", is the one task. */
export function boxOnly(acts: Act[], { of, took }: { of: Medicine[]; took: boolean }, v: Voice): Act[] {
  const about = (x: Act): boolean => namedIn(`${x.what} ${x.gloss}`, of).length > 0, order = acts.find((x) => x.do === 'task' && about(x) && ERRAND.test(plain(`${x.what} ${x.gloss}`))), rest = acts.filter((x) => x === order || !(!(took && (x.do === 'log' || x.do === 'done')) && ['drop', 'done', 'log', 'correct', 'move', 'words', 'note', 'remember', 'track'].includes(x.do) && (about(x) || saysMedicine(x.what) || !x.what || /^(?:it|this|that)$/i.test(x.what))));
  return order ? rest : [...rest, { do: 'task', what: orderMore(of, v), gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }];
}
/** "Kal lani hai" is tomorrow: nobody is still to bring something yesterday. */
export const saysKal = (said: string): boolean => /(?<!\p{L})kal(?!\p{L})/u.test(plain(said));
