// "Dentist on Friday at 5 pm, remind me an hour before." How long before is the person's own word, so it is read here, whoever reads the rest of the sentence.
// The words are taken out, the rest is read as if they had not been said, and what was read gets its reminder (`Deed.ahead`, in minutes).
import type { Deed } from './acts.ts';
import type { Asks, Answer } from './hands.ts';
import { saysMedicine } from './medicine.ts';

const NUMBER: Record<string, number> = {};
for (const [n, words] of ['a an one ek एक un una uno um uma une ein eine einen einer', 'two do दो dos dois duas deux zwei due', 'three teen तीन tres três trois drei tre', 'four chaar char चार cuatro quatro quatre vier quattro', 'five paanch panch पांच पाँच cinco cinq funf fünf cinque', 'six chhe seis sei sechs', 'seven saat', 'eight aath', 'nine nau', 'ten das दस diez dez dix zehn dieci'].entries()) for (const w of words.split(' ')) NUMBER[w] ??= n + 1;
Object.assign(NUMBER, { fifteen: 15, twenty: 20, thirty: 30, 'forty-five': 45, half: 0.5, 'half an': 0.5, 'half a': 0.5, aadha: 0.5, aadhe: 0.5, आधा: 0.5, आधे: 0.5, media: 0.5, meia: 0.5, 'une demi': 0.5, 'une demi-': 0.5, demi: 0.5, 'eine halbe': 0.5, 'einer halben': 0.5, mezz: 0.5, "mezz'": 0.5, mezza: 0.5 });
const DAY = 1440, UNITS: [number, string][] = [[1, 'minutes?|mins?|minutos?|minuten?|minuti|minuto|minat|मिनट'], [60, "hours?|hrs?|ghant[ae]|घंट[ाे]|घण्ट[ाे]|horas?|heures?|stunden?|or[ae]"], [DAY, 'days?|din|दिन|d[ií]as?|jours?|tag(?:en?)?|giorn[oi]'], [7 * DAY, 'weeks?|haft[ae]|हफ़?्त[ाे]|semanas?|semaines?|wochen?|settiman[ae]']];
const BEFORE = "before(?:hand)?|earlier|ahead|prior|in advance|pehl[ei]|पहले|antes|avant|à l'avance|vorher|davor|früher|prima", OF = '(?: (?:of time|it|that|then|to|del?|d[ao]s?|du|de la|di|dell[aeo]?))?';
const some = (o: Record<string, unknown> | string[]): string => (Array.isArray(o) ? o : Object.keys(o)).sort((a, b) => b.length - a.length).join('|'), L = '(?<![\\p{L}\\p{M}\\d])', R = '(?![\\p{L}\\p{M}\\d])';
const LEAD = new RegExp(`${L}(?:(\\d{1,3}(?:[.,]5)?)|(${some(NUMBER)}|the|el|o|le|la|il|am|un'))[ -]?(${UNITS.map(([, u]) => u).join('|')})(?: (?:${BEFORE})${OF}| vor(?: dem| der| den)?)${R}`, 'iu');
/** The words that ask for it, in the languages we answer in. `to` and its like: then something to do follows, and that is what is left. */
const ASK = new RegExp(`${L}(?:(?:and |please |also |could you |can you |und |y |e |et |aur |bitte |s'il vous plaît )*)(?:remind me(?: about| of| to| that)?|(?:set|give me|with|and) an? (?:reminder|alert)(?: for)?|yaad (?:dila(?:na|o|do|dena|dijiye|de)?|kara(?:na|o|do)?)(?: (?:do|dena|dijiye|mujhe))?|याद (?:दिला(?:ना|ओ|ओगे|एं|इए)?|करा(?:ना|ओ)?)(?: (?:दो|देना|दीजिए|मुझे))?|recu[eé]rda(?:me|melo)(?: de)?|av[ií]same(?:lo)?(?: de)?|(?:me )?lembr[ea](?:-me)?(?: de| do| da)?|me avis[ea](?: do| da)?|rappell?e[sz]?(?:-le)?[- ]moi(?: de)?|pr[ée]vien(?:s|nez)[- ]moi(?: de)?|erinner[en]? mich(?: bitte)?(?: daran| an(?: den| die| das)?)?|ricorda(?:mi|melo)(?: di| del| della)?|avvisami(?: di| del| della)?)${R}`, 'iu');

const EDGES = /^(?:[\s,.;:!-]|(?:and|to|the|my|und|den|die|das|dem|der|y|el|la|mi|e|o|a|meu|minha|et|le|il|lo|aur|di|de|del|do|da|du)(?![\p{L}\p{M}'’]))+|(?:[\s,;:-]|(?<![\p{L}\p{M}])(?:and|und|y|e|et|aur|mujhe|please|bitte))+(?=[.!]*$)/giu;
export interface Ahead { minutes: number; rest: string }
/** undefined: nobody asked for one, or it is not plain what it is before. "Remind me to call Asha an hour before the dentist" is something of its own to do, and a tablet rings at its own hour. */
export function aheadIn(said: string): Ahead | undefined {
  const text = said.normalize('NFC').trim(), lead = LEAD.exec(text); if (!lead) return undefined;
  const ask = ASK.exec(text); if (!ask || saysMedicine(text)) return undefined;
  const [a, b] = [lead.index, lead.index + lead[0].length], [c, d] = [ask.index, ask.index + ask[0].length]; if (a < d && c < b) return undefined;
  const plain = (s: string) => s.replace(/^[\s,.;:!-]+|[\s,.;:!-]+$/g, ''), between = plain(text.slice(Math.min(b, d), Math.max(a, c))), after = plain(text.slice(Math.max(b, d)));
  if (c < a && between && after && !/^[.!]*$/.test(after)) return undefined;
  const n = lead[1] ? Number(lead[1].replace(',', '.')) : NUMBER[lead[2].toLowerCase()] ?? 1, unit = UNITS.find(([, u]) => new RegExp(`^(?:${u})$`, 'iu').test(lead[3]))![0], minutes = Math.round(n * unit); if (!minutes || minutes > 30 * DAY) return undefined;
  const cut = [[a, b], [c, d]].sort((x, y) => y[0] - x[0]).reduce((s, [i, j]) => `${s.slice(0, i)} ${s.slice(j)}`, text);
  return { minutes, rest: cut.replace(/\s+/g, ' ').replace(/ ([,.;!])/g, '$1').replace(/([,.;])(?:\s*[,.;])+/g, '$1').trim().replace(EDGES, '').replace(EDGES, '').trim() };
}

/** Which of these gets it: the one thing with a day. Of several, none: they are asked. */
const target = (deeds: Deed[]): Deed | undefined => { const all = deeds.filter((d) => (d.do === 'event' || d.do === 'task') && d.dose === undefined && (d.when.at || d.when.day || d.repeat)); return all.length === 1 ? all[0] : undefined; };
/** One that has a day and no hour can be reminded of whole days before. An hour before no hour is nothing. */
export const withAhead = (deeds: Deed[], minutes: number): Deed[] => { const t = target(deeds); return !t || (!t.when.at && minutes % DAY) ? deeds : deeds.map((d) => (d === t ? { ...d, ahead: minutes } : d)); };
const asked = (q: Asks, m: number): Asks => ({ ...q, options: q.options.map((o) => ({ ...o, ...(o.deeds ? { deeds: withAhead(o.deeds, m) } : {}), ...(o.pending && 'deed' in o.pending ? { pending: { ...o.pending, deed: { ...o.pending.deed, ahead: m } } } : {}) })), ...(q.pending && 'deed' in q.pending ? { pending: { ...q.pending, deed: { ...q.pending.deed, ahead: m } } } : {}), ...(q.next ? { next: q.next.map((x) => asked(x, m)) } : {}) });
/** The answer to the rest, with the reminder on it and on whatever is still asked. */
export const onAnswer = (a: Answer, m: number): Answer => ({ ...a, deeds: withAhead(a.deeds, m), ...(a.question ? { question: asked(a.question, m) } : {}) });
