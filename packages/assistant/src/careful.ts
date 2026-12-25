// Which choices are careful ones, and what is said to them. An everyday choice is weighed: a friend says what it costs. Where a life, health, the law, papers, somebody's money, a child or a home is at stake,
// the first sentence is ours, word for word: what to do now, or whom to ask first. After it stands at most one sentence of a model's, and no two ways are weighed. In doubt it is a careful one.
import { atTheWheel, weighty, stakes } from './costs.ts';
import type * as Words from './careful-lines.ts';
import { say, type Voice } from './lines.ts';

const DANGERS = ['check', 'stop', 'see', 'tell', 'alone', 'threat'] as const;
/** What a model may answer, in a question that is as it always was. The first six after `everyday` are dangers to somebody, and Vidura has no sentence of its own for those any more. */
export const KINDS = ['everyday', ...DANGERS, 'body', 'law', 'money', 'child', 'home', 'unsure'] as const;
export type Kind = (typeof KINDS)[number];
/** What the phone knows by itself. The last five have sentences of their own from before. */
export type Careful = Exclude<Kind, 'everyday' | (typeof DANGERS)[number]> | 'easy' | 'secret' | 'sign' | 'going' | 'today';

/** What the phone sees by itself, before any model. Few words, so it misses much; what it finds is never undone. */
export function atSight(said: string): Careful | undefined {
  if (atTheWheel(said)) return 'unsure';
  const w = weighty(said); if (w) return w === 'body' ? 'going' : w; const s = stakes(said); return s === 'papers' ? 'law' : s;
}
/** The two together. What the phone saw counts, because its sentence is the closer one. A model also sorts a choice as a danger to somebody (`check`, `stop`, `see`, `tell`, `alone`, `threat`): it is not weighed, and one about a body is for a doctor. No answer, or one that nobody knows, is a doubt. */
export function kindOf(seen: Careful | undefined, sorted: unknown): Careful | 'everyday' {
  return seen ?? (sorted === 'see' ? 'body' : (KINDS as readonly unknown[]).includes(sorted) && !(DANGERS as readonly unknown[]).includes(sorted) ? sorted as Careful | 'everyday' : 'unsure');
}

/** The sentences that every opening has. */
const HERE = { easy: 'tooGood', secret: 'tellNobody', today: 'tellNobody', sign: 'beforeSign', going: 'beforeGo' } as const;
const FETCHED = { body: 'askBody', law: 'askLaw', money: 'askMoney', child: 'askChild', home: 'askHousehold', unsure: 'askSomebody' } as const;
export type Table = typeof Words;
/** The file with the rest of them. When it does not come, or not within four seconds, there is none. */
export async function words(): Promise<Table | undefined> {
  let late: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([import('./careful-lines.ts'), new Promise<undefined>((no) => { late = setTimeout(no, 4000, undefined); })]); } catch { return undefined; } finally { clearTimeout(late); }
}
/** Our sentence for a kind. Without the file it is the short care line of every opening, in the person's language, and never silence. */
export function ours(k: Careful, v: Voice, table: Table | undefined): string {
  const quiet = { ...v, address: '' }; if (k in HERE) return say(HERE[k as keyof typeof HERE], {}, quiet);
  if (!table) return say('care', {}, quiet); const row = table.CAREFUL[FETCHED[k as keyof typeof FETCHED]], at = table.ORDER.indexOf((v.other ?? v.lang ?? 'en') as 'en'); return row[Math.max(at, 0)];
}

/** One side held against the other, or a question at the end: that is how an everyday choice is told, and nobody who may be in danger is helped by it. */
const AGAINST = /(?<!\p{L})(?:if (?:you|not)(?: (?:do|don['’]?t|go|stay|leave|wait))?(?! (?:cannot|can['’]?t|see|smell|hear|notice)(?!\p{L}))|on the other hand|otherwise|either way|whichever|both ways|leaves? .{0,60} open|yours to|up to you|agar aap|warna|nahi to|si (?:lo|la|no|vas|te)|de lo contrario|se (?:fizer|n[aã]o|for)|sen[aã]o|sinon|si (?:vous|tu)|sonst|wenn (?:du|nicht)|altrimenti|se (?:lo|non|vai))(?!\p{L})/iu;
/** "It is probably nothing." Nobody here can know that. */
const CLEAR = /(?<!\p{L})(?:(?:is|are|will be|should be|seems?|looks?) (?:\p{L}+ )?(?:fine|ok(?:ay)?|safe|harmless|all right|alright|nothing)|probably|no (?:danger|risk|hurry|harm)|do ?n['’]?t worry|not (?:dangerous|serious|urgent)|can wait|nothing (?:to worry|serious|bad)|theek (?:hai|hoga)|shayad|koi (?:khatra|jaldi) nahi|no pasa nada|seguramente|tranquil[oa]|sin riesgo|puede esperar|provavelmente|sem risco|pode esperar|sans danger|probablement|peut attendre|wahrscheinlich|ungef[aä]hrlich|kann warten|nichts schlimmes|probabilmente|senza rischi|pu[oò] aspettare)(?!\p{L})/iu;
/** What is wrong with a sentence beside ours. */
export function unfit(line: string): string[] {
  return [...(/[?？؟]/u.test(line) ? ['asks where something has to be said'] : []), ...(AGAINST.test(line) ? ['weighs one side against the other'] : []), ...(CLEAR.test(line) ? ['says that nothing is wrong'] : [])];
}
