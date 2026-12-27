// "I have taken the BP tablet", without the AI service, and no medicine is on record: nothing can be marked. That is said, and how it can ring (#141).
// Whether it was taken is read by the same rules as with a medicine on record (said-taken.ts), word for word. No native speaker has read these lines.
import type { Hands } from './hands.ts';
import type { Voice } from './lines.ts';
import { ownerOf } from './alike.ts';
import { namesOne, saysMedicine } from './medicine.ts';

const LINE = ['No {thing} is on record, so nothing is marked. If it shall ring, say its name and an hour: “{thing} at 8 pm”.', '{thing} mere record mein nahi hai, isliye kuch mark nahi hua. Bajana ho to naam aur waqt boliye: “{thing} raat 8 baje”.', 'No tengo {thing} anotado, así que no marqué nada. Si quieres que suene, di el nombre y la hora: «{thing} a las 20:00».', 'Não tenho {thing} anotado, então não marquei nada. Se deve tocar, diga o nome e a hora: “{thing} às 20:00”.', "{thing} : rien n'est noté sous ce nom, donc rien n'est coché. Pour que ça sonne, dites le nom et l'heure : « {thing} à 20:00 ».", '{thing} steht nicht hier, also ist nichts abgehakt. Soll es klingeln, dann sag den Namen und die Uhrzeit: „{thing} um 20:00“.', '{thing} non è annotato, quindi non ho segnato nulla. Se deve suonare, di’ il nome e l’ora: «{thing} alle 20:00».'];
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
/** It is a line and no question: a question that stays open is brought up later, and nobody who has taken a tablet is to be called about it. "…, did I take the thyroid one?" beside it is answered as it always is. */
export async function noneYet(text: string, v: Voice, h: Hands, answer: (what: string, said: string) => Promise<{ line?: string }>): Promise<string | undefined> {
  const [a, b, c] = await Promise.all([import('./said-taken.ts'), import('./dose-asked.ts'), import('./silent.ts')]), rules: Rules = { saidTaken: a.saidTaken, askedTaken: b.askedTaken, lineOf: c.lineOf };
  const about = (thing: string): string => rules.lineOf(LINE, v, { thing }), whole = took(text, rules); if (whole) return about(whole); if (!/[?？]/.test(text)) return undefined;
  for (const m of text.matchAll(/[,;.!?？]+\s+|\s+(?:and|but|aur|lekin|y|e|et|und)\s+/giu)) {
    const cut = [text.slice(0, m.index), text.slice(m.index + m[0].length)].map((x) => x.trim().replace(/^(?:and|but|so) /i, ''));
    for (const [told, asked] of [[cut[0], cut[1]], [cut[1], cut[0]]]) { if (!told || !asked || /[?？]/.test(told)) continue; const name = took(told, rules), said = `${asked.replace(/[?？.!]+$/, '').replace(/ one$/i, ' tablet')}?`, q = name && rules.askedTaken(said, h.me); if (name && q) return [about(name), (await answer(q.what, said)).line].filter(Boolean).join(' '); }
  } return undefined;
}
