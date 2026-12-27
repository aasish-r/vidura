// Four ways in which a reader made a wrong record of a plain sentence, seen with the real model on 27 December (#182 A2, A4, A5; #179). Code looks at the words again, and where nobody can know, the person's words stand and nothing is counted.
// Nothing is sent, and nothing is worked out in anybody's place. The file is fetched only when a sentence has such words (`MISREAD` in turn.ts).
import { addDays, type Day, fold } from '@vidura/core';
import { act, type Act, type Reading } from './acts.ts';
import { parseAmount } from './amounts.ts';
import { cap } from './confirm.ts';
import { resolveDay } from './days.ts';
import { seven } from './seven.ts';
import type { Voice } from './lines.ts';

const B = '(?<![\\p{L}\\p{N}])', E = '(?![\\p{L}\\p{N}])', re = (s: string): RegExp => new RegExp(`${B}(?:${s})${E}`, 'iu');
const MANY = '(?:[3-9]|[1-9]\\d|three|four|five|six|seven|eight|nine|ten|eleven|twelve|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|tr[eê]s|quatro|sete|oito|nove|dez|onze|doze|trois|quatre|cinq|sept|huit|neuf|dix|douze|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|tre|quattro|cinque|sei|sette|otto|dieci|undici|dodici|teen|chaar|char|paanch|chhe|saat|aath|nau|das)', ANY = `(?:[12]|one|two|un[oa]?|d[oó]s|dois|duas|deux|zwei|due|ek|do|${MANY})`;
/** A bill among three or more. "Split with Asha" is between two, and rule 9 of the reader has it. */
const SPLIT = re(`(?:divid\\p{L}*|split|rachad\\p{L}*|repartid\\p{L}*|partag\\p{L}*|(?:auf)?geteilt|divis[oa]|baan?ta)(?: (?:it|that|the bill|the cost|equally|evenly|em partes iguais))? (?:(?:por|entre|em|in|into|by|between|among|en|par|durch|unter|per|fra|mein) )?(?:(?:us|the|os|as|los|las|noi) )?${MANY}(?: (?:ways|people|of us|pessoas|personas|personnes|leute|persone|logon? (?:mein)?))?`);
const PAID = re(`${ANY}(?: (?:of (?:them|us)|people|have|has|had|já|ya|ont|haben|hanno|already|déjà|schon|già|han|dessen|deles|de ellos|ne|log))*(?: (?:me|mir|mi|m['’]ont))? (?:paid|pagou|pagaram|pag[oó]|pagaron|pagado|payé|bezahlt|gezahlt|pagato|de chuke|diya|diye)(?: (?:me|already|back|já|ya))?`);
/** "Half paid" with nobody in front of it: whoever paid, it was not said. */
const HALF = re("(?:half|partly|partially|part|50 ?%|deposit|advance) (?:is |was |already )?paid|metade (?:já )?pag[ao]|(?:la )?mitad (?:ya )?pagad[ao]|(?:la )?moitié (?:déjà )?payée?|(?:zur h[aä]lfte|halb|h[aä]lfte) (?:schon )?(?:be|ge)zahlt|metà (?:già )?pagat[ao]|a+dha (?:paid|pay hua|mila|aaya)"), MINE = re("i|i['’]ve|we|we['’]ve|eu|n[oó]s|yo|nosotros|ich|wir|j['’]ai|nous|io|noi|maine|mene|humne");
const DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day|weekend|night|morning|evening|day', TURN = 'shift|turn|slot|duty|rota';
/** "Marco has my Saturday": somebody else works it. Nothing is planned with him. */
const SHIFT = new RegExp(`${B}(\\p{L}[\\p{L}'’-]{1,24}) (?:(?:has|have|took|takes|is taking|will take|gets|got|covers|covered|is covering|will cover|is working|works|is doing) my (?:(?:${DAY})(?: (?:${TURN}))?|(?:${TURN})(?: on (?:${DAY}))?)|(?:tiene|cogi[oó]|cubre|me cubre|hace) (?:mi turno|mi s[aá]bado|mi domingo|el s[aá]bado|el domingo)(?: del? \\p{L}+)?|(?:pegou|cobre|vai fazer|ficou com) (?:o )?meu (?:turno|plant[aã]o|s[aá]bado|domingo)(?: de \\p{L}+)?|(?:prend|fait|a pris) mon (?:service|tour|samedi|dimanche)|(?:übernimmt|hat|macht) (?:meine[n]? )(?:Schicht|Dienst|Samstag|Sonntag)(?: am \\p{L}+)?|(?:fa|copre|ha preso) il mio (?:turno|sabato|domenica))(?=\\s*(?:$|[.,;!\\n]|and |but |so ))`, 'iu');
const NOBODY = /^(?:who|he|she|it|they|this|that|which|what|nobody|there|i|we|you|and|chi|quien|quem|qui|wer)$/i;
/** "The rest is Monday": it was not said how much, and it is no second payment. */
const REST = re("(?:the |my )?(?:rest|remainder|remaining|balance|other half)|o resto|a outra metade|el resto|la otra mitad|le reste|der rest|den rest|il resto|baa?ki");

const NOTE = ['“{x}” stands in your words, and I counted no money for it.', '“{x}” aapke shabdon mein hai, iska paisa nahi gina.', '«{x}» queda en tus palabras; no conté dinero por eso.', '“{x}” fica nas suas palavras; não contei dinheiro por isso.', '« {x} » reste dans vos mots, sans compter d’argent.', '„{x}“ bleibt in deinen Worten, Geld habe ich dafür keines gezählt.', '«{x}» resta nelle tue parole; non ho contato denaro per questo.'];
const money = (a: Act): boolean => ['spend', 'receive', 'lend', 'borrow'].includes(a.do), clean = (s: string): string => s.trim().replace(/^[,;.\s]+|[,;.\s]+$/g, '');

/** The words of a shift that somebody else has, or undefined. */
export const shiftIn = (said: string): { who: string; words: string } | undefined => { const m = SHIFT.exec(said); return m && !NOBODY.test(m[1]) ? { who: m[1], words: cap(m[0].trim()) } : undefined; };
export const restIn = (said: string): string | undefined => { const m = REST.exec(said); return m ? cap(m[0].trim()) : undefined; };
/** Money that is said with a weekday has mostly moved already, so "Monday" was read as the last one. The rest is still to come. */
const ahead = (day: string, today: Day): string => { let d = resolveDay(day, today)?.day; if (!d || d >= today || addDays(d, 14) < today) return day; while (d <= today) d = addDays(d, 7); return d; };
/** `aside`: what the answer says of the words that were counted nowhere. */
export function misread(r: Reading, said: string, currency: string, today: Day): { reading: Reading; aside?: (v: Voice) => string } {
  let acts = r.acts; const notes: string[] = [], value = (a: Act) => parseAmount(a.amount, currency)?.minor ?? 0;
  const split = SPLIT.exec(said); if (split && !acts.some((a) => (a.do === 'lend' || a.do === 'borrow') && a.who)) {
    const whole = acts.filter((a) => a.do === 'spend' && value(a) > 0).sort((a, b) => value(b) - value(a))[0], paid = PAID.exec(said.slice(split.index + split[0].length));
    // The whole that they paid stands. A share that came back is nobody's by name, and how many are still to come is in the words.
    if (whole && !/[/x×*]/.test(whole.amount)) { acts = acts.filter((a) => a === whole || (!money(a) && !a.amount && fold(a.what) !== fold(whole.what))); const end = paid ? split.index + split[0].length + paid.index + paid[0].length : split.index + split[0].length; notes.push(`${cap(whole.what)}: ${clean(said.slice(split.index, end))}`); }
  }
  const half = HALF.exec(said), at = half ? Math.max(0, ...[...said.slice(0, half.index).matchAll(/[.;!\n]/g)].map((m) => m.index + 1)) : 0, day = half && !MINE.test(said.slice(at, half.index)) ? acts.find((a) => a.do === 'event' || a.do === 'task') : undefined;
  // The name of whom the wedding is stands with the money too when a model reads it. That does not say who paid.
  const nobodys = (a: Act): boolean => (a.do === 'spend' || a.do === 'receive') && (!a.who || fold(a.who) === fold(day?.who ?? ''));
  if (half && day && acts.some(nobodys)) {
    const sum = [...said.slice(at, half.index).matchAll(/(?:[₹€£$]|\p{L}{2,3} ?)?\d[\d.,]*\d ?(?:k|lakhs?|mil|\p{Sc})?(?=\s*,?\s*$)/giu)].at(-1)?.[0] ?? ''; acts = acts.filter((a) => !nobodys(a)); notes.push(`${cap([day.what, fold(day.what).includes(fold(day.who)) ? '' : day.who].filter(Boolean).join(', '))}: ${[clean(sum), clean(half[0])].filter(Boolean).join(', ')}`);
  }
  const shift = shiftIn(said); if (shift) { const about = (a: Act) => (a.do === 'event' || a.do === 'task') && fold(`${a.what} ${a.who}`).split(/[^\p{L}\p{N}]+/u).includes(fold(shift.who)); if (acts.some(about)) acts = [...acts.filter((a) => !about(a)), act('remember', { what: shift.words })]; }
  const rest = acts.length > 1 ? restIn(said) : undefined; if (rest) { const first = acts.find((a) => money(a) && value(a) > 0); if (first) acts = acts.map((a) => ((money(a) && !a.amount && a !== first) || (a.do === 'task' && fold(a.what) === fold(rest)) ? act('task', { what: [rest, a.who || first.who].filter(Boolean).join(', '), day: resolveDay(a.day, today)?.day === today && !/(?<!\p{L})(?:today|hoje|hoy|heute|oggi|aaj|aujourd)/iu.test(said) ? '' : ahead(a.day, today) }) : a)); }
  if (acts === r.acts) return { reading: r }; const { unsure: _, ...more } = r;
  return { reading: { ...more, unsure: 'none', acts: [...acts, ...notes.map((what) => act('note', { what }))] }, ...(notes.length ? { aside: (v: Voice) => notes.map((x) => seven(NOTE, v, { x })).join(' ') } : {}) };
}
