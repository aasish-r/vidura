// "I have taken the BP tablet", without the AI service, and no medicine is on record: nothing can be marked. That is said, and whether it shall ring from now on (#141).
// Whether it was taken is read by the same rules as with a medicine on record (said-taken.ts), word for word. No native speaker has read these lines.
import type { Asks, Hands, Pending } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { ownerOf } from './alike.ts';
import { namesOne, saysMedicine } from './medicine.ts';
import { askTime } from './turn.ts';

const LINE = ['No {thing} is on record, so nothing is marked. Shall it ring from now on? At what time?', '{thing} mere record mein nahi hai, isliye kuch mark nahi hua. Kya ab se bajaun? Kitne baje?', 'No tengo {thing} anotado, así que no marqué nada. ¿Que suene desde ahora? ¿A qué hora?', 'Não tenho {thing} anotado, então não marquei nada. Deve tocar a partir de agora? A que horas?', "{thing} : rien n'est noté sous ce nom, donc rien n'est coché. Faut-il que ça sonne désormais ? À quelle heure ?", '{thing} steht nicht hier, also ist nichts abgehakt. Soll es ab jetzt klingeln? Um wie viel Uhr?', '{thing} non è annotato, quindi non ho segnato nulla. Deve suonare da ora in poi? A che ora?'];
/** Whoever asks has fetched these, and hands them over: each is a file of its own. */
type Rules = Pick<typeof import('./said-taken.ts'), 'saidTaken'> & Pick<typeof import('./dose-asked.ts'), 'askedTaken'> & Pick<typeof import('./silent.ts'), 'lineOf'>;
/** What people call a tablet by, where it is not its own name. Any other word beside "tablet" ("the wrong one", "graphics") is no name, and the sentence is only kept. */
const KIND = /^(?:(?:bp|b\.p\.|blood pressure|pressure|sugar|diabetes|thyroid|cholesterol|heart|iron|calcium|zinc|allergy|asthma|acidity|gas|pain|fever|cold|cough|sleeping|vitamin(?: [a-k]\d{0,2})?|multivitamin|birth control)(?: ki| ka| ke| ko| de| para)? (?:tablets?|pills?|capsules?|medicines?|syrup|goli|dawa|dawai|dava|pastilla)|vitamin [a-k]\d{0,2})$/iu;
/** The medicine that they say they took, by the name they gave it, in as few words as it takes. "My tablet" is no name, and Amma's is not theirs. */
function took(raw: string, { saidTaken }: Rules): string | undefined {
  const said = raw.trim().replace(/[.!]+$/, ''), words = said.match(/[\p{L}\p{M}\p{N}'’-]+/gu) ?? [], as = (name: string) => saidTaken(said, [{ id: 'x', name }]); if (words.length > 14 || ownerOf(said) !== undefined || as('Zed')) return undefined;
  for (let n = 1; n < 5; n++) for (let i = 0; i + n <= words.length; i++) { const name = words.slice(i, i + n).join(' '); if (said.includes(name) && (n === 1 ? namesOne(name) && !saysMedicine(name) : KIND.test(name)) && as(name)?.[0]?.what === name) return name; }
  return undefined;
}
/** `asks`: "…, did I take the thyroid one?" stands beside it, and is answered as it always is. */
export function noneYet(text: string, h: Hands, v: Voice, rules: Rules): { question: Asks; asks?: { what: string; said: string } } | undefined {
  const about = (name: string): Asks => { const p: Extract<Pending, { need: 'time' }> = { deed: { do: 'task', what: name, dose: name, when: {} }, need: 'time', every: true, rings: [] }, q = askTime(p, h, v); return { ...q, text: rules.lineOf(LINE, v, { thing: name }), rings: [] }; };
  const whole = took(text, rules); if (whole) return { question: about(whole) }; if (!/[?？]/.test(text)) return undefined;
  for (const m of text.matchAll(/[,;.!?？]+\s+|\s+(?:and|but|aur|lekin|y|e|et|und)\s+/giu)) {
    const cut = [text.slice(0, m.index), text.slice(m.index + m[0].length)].map((x) => x.trim().replace(/^(?:and|but|so) /i, ''));
    for (const [told, asked] of [[cut[0], cut[1]], [cut[1], cut[0]]]) { if (!told || !asked || /[?？]/.test(told)) continue; const name = took(told, rules), said = `${asked.replace(/[?？.!]+$/, '').replace(/ one$/i, ' tablet')}?`, a = name && rules.askedTaken(said, h.me); if (name && a) return { question: about(name), asks: { what: a.what, said } }; }
  } return undefined;
}
