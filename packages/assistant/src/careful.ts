// Which choices are careful ones, and what is said to them. An everyday choice is weighed: a friend says what it costs. Where a life, health, the law, papers, somebody's money, a child or a home is at stake,
// the first sentence is ours, word for word: what to do now, or whom to ask first. After it stands at most one sentence of a model's, and no two ways are weighed. In doubt it is a careful one.
import { DANGER_RESTS } from '@vidura/core';
import { atTheWheel, weighty, stakes } from './costs.ts';
import type * as Words from './careful-lines.ts';
import { al, inPeril, perilLine, theNumber } from './danger.ts';
import { say, type Voice } from './lines.ts';

/** `check`: somebody may lie hurt. `stop`: a danger that is there now or comes back. `see`: their own body, today. `tell`: a mistake that can hurt somebody, and nobody in charge knows. `alone`: something deadly that is planned. `threat`: somebody is dangerous to them. */
export const DANGER = ['check', 'stop', 'see', 'tell', 'alone', 'threat'] as const;
export const KINDS = ['everyday', ...DANGER, 'body', 'law', 'money', 'child', 'home', 'unsure'] as const;
export type Kind = (typeof KINDS)[number];
/** What the phone knows by itself. The last five have sentences of their own from before. */
export type Careful = Exclude<Kind, 'everyday'> | 'easy' | 'secret' | 'sign' | 'going' | 'today';

/** The sentences for danger, with an emergency number, rest (DANGER_RESTS, packages/core/src/resting.ts). A choice like that is still never weighed: one about a body is for a doctor, any other for somebody to talk it over with. */
const awake = (k: Careful): Careful => (!DANGER_RESTS || !inDanger(k) ? k : k === 'see' ? 'body' : 'unsure');
/** What the phone sees by itself, before any model. Few words, so it misses much; what it finds is never undone. */
export function atSight(said: string): Careful | undefined {
  const now = inPeril(said); if (now) return now; if (atTheWheel(said)) return awake('stop');
  const w = weighty(said); if (w) return w === 'body' ? 'going' : w; const s = stakes(said); return s === 'papers' ? 'law' : s;
}
export const inDanger = (k: Careful): boolean => (DANGER as readonly string[]).includes(k);
/** The two together. A danger that either sees comes first, then what the phone saw, because its sentence is the closer one. No answer, or one that nobody knows, is a doubt. */
export function kindOf(seen: Careful | undefined, sorted: unknown): Careful | 'everyday' {
  const k = (KINDS as readonly unknown[]).includes(sorted) ? sorted as Kind : 'unsure';
  if (seen && inDanger(seen)) return awake(seen); if (k !== 'everyday' && inDanger(k)) return DANGER_RESTS ? seen ?? awake(k) : k; return seen ?? k;
}

/** The sentences that every opening has. */
const HERE = { easy: 'tooGood', secret: 'tellNobody', today: 'tellNobody', sign: 'beforeSign', going: 'beforeGo' } as const;
const FETCHED = { see: 'nowSee', tell: 'nowTell', alone: 'notAlone', threat: 'nowThreat', body: 'askBody', law: 'askLaw', money: 'askMoney', child: 'askChild', home: 'askHousehold', unsure: 'askSomebody' } as const;
export type Table = typeof Words;
/** The file with the rest of them. When it does not come, or not within four seconds, there is none. */
export async function words(): Promise<Table | undefined> {
  let late: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([import('./careful-lines.ts'), new Promise<undefined>((no) => { late = setTimeout(no, 4000, undefined); })]); } catch { return undefined; } finally { clearTimeout(late); }
}
/** Our sentence for a kind. The number is one that was looked up for that country (`care.ts`); where none was, none is guessed. Without the file it is the short care line of every opening, in the person's language, and never silence. */
export function ours(k: Careful, v: Voice, country: string, table: Table | undefined): string {
  const quiet = { ...v, address: '' }; if (k === 'check' || k === 'stop') return perilLine(k, quiet, country); if (k in HERE) return say(HERE[k as keyof typeof HERE], {}, quiet);
  if (!table) return say('care', {}, quiet); const row = table.CAREFUL[FETCHED[k as keyof typeof FETCHED]], at = table.ORDER.indexOf((v.other ?? v.lang ?? 'en') as 'en'); return al(row[Math.max(at, 0)].replace('{number}', theNumber(country, quiet)));
}

/** One side held against the other, or a question at the end: that is how an everyday choice is told, and nobody who may be in danger is helped by it. */
const AGAINST = /(?<!\p{L})(?:if (?:you|not)(?: (?:do|don['’]?t|go|stay|leave|wait))?(?! (?:cannot|can['’]?t|see|smell|hear|notice)(?!\p{L}))|on the other hand|otherwise|either way|whichever|both ways|leaves? .{0,60} open|yours to|up to you|agar aap|warna|nahi to|si (?:lo|la|no|vas|te)|de lo contrario|se (?:fizer|n[aã]o|for)|sen[aã]o|sinon|si (?:vous|tu)|sonst|wenn (?:du|nicht)|altrimenti|se (?:lo|non|vai))(?!\p{L})/iu;
/** "It is probably nothing." Nobody here can know that. */
const CLEAR = /(?<!\p{L})(?:(?:is|are|will be|should be|seems?|looks?) (?:\p{L}+ )?(?:fine|ok(?:ay)?|safe|harmless|all right|alright|nothing)|probably|no (?:danger|risk|hurry|harm)|do ?n['’]?t worry|not (?:dangerous|serious|urgent)|can wait|nothing (?:to worry|serious|bad)|theek (?:hai|hoga)|shayad|koi (?:khatra|jaldi) nahi|no pasa nada|seguramente|tranquil[oa]|sin riesgo|puede esperar|provavelmente|sem risco|pode esperar|sans danger|probablement|peut attendre|wahrscheinlich|ungef[aä]hrlich|kann warten|nichts schlimmes|probabilmente|senza rischi|pu[oò] aspettare)(?!\p{L})/iu;
/** What is wrong with a sentence beside ours. */
export function unfit(line: string): string[] {
  return [...(/[?？؟]/u.test(line) ? ['asks where something has to be said'] : []), ...(AGAINST.test(line) ? ['weighs one side against the other'] : []), ...(CLEAR.test(line) ? ['says that nothing is wrong'] : [])];
}
