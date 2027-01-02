// The two places where a model's words reach the page: a choice, and a question about the past.
// It sees ids where figures are. The phone fills them in, and falls back to a fixed sentence when a line breaks a rule.
import type { Day, Fact, Id } from '@vidura/core';
import type { Found, Hands, Looked, Reply, Took, Weighed } from './hands.ts';
import { readsOut, tame, wayOut } from './guard.ts';

import { asThing, COMES_BACK, LENT, byWeight, fixedLine, forGood, longAwake, notReady, misspoken, ownIllness, plan, chore, quiet, stakes, unfounded, weighty, withoutChores, whoKnows, wronglyIll, theySaid, told as toldFact, soldLater } from './costs.ts';
import { count, fillAddress, say, type Voice } from './lines.ts';
import { atSight, type Careful, kindOf, ours, unfit, words as carefulWords } from './careful.ts';
import { askBack } from './ask-back.ts';
import { written as numbered, usedOf } from './memories.ts';
import { empty, leavesOpen } from './nameless.ts';
import { cap, plainVoice } from './confirm.ts';
import { gone, type Mask, STAND_IN } from './mask.ts';
import { DATE, bareDays, dayIn, daysNamed, ends, filled, length, moment, PARTED, plain, putIn, type Said, SPAN } from './moments.ts';
import { bareNames, codeOf, readable, strays } from './tongues.ts';
import { few, type Input, type JobName, knows } from './jobs.ts';
import { amountsIn } from './amounts.ts';
import { grief, lines, TENDER, tender } from './tender.ts';

export { grief, lines, tender };
export { setCosts } from './costs.ts';

export type Send = <J extends JobName>(job: J, input: Input<J>, took?: Took[]) => Promise<Reply>;
/** What is left of somebody: his room, her sarees. Only where the record knows of a death. */
const LEFT = /\b(?:his|her|their)\s+(?:old\s+)?(?:rooms?|clothes|things|stuff|cupboard|wardrobe|sarees|saris|shoes|books|belongings|ashes)\b|\bwithout (?:him|her)\b/i;
/** With nothing on record there is no day and no room to speak of, and nobody has looked. */
const OF_ROOM = /(?<!\p{L})(?:(?:has|have|is|there['’]?s|got) (?:the )?(?:room|time|space|place) for|the (?:day|evening|week|weekend|afternoon|morning) (?:has|is free)|fits?|I (?:have )?(?:looked|checked|weighed|did not find|found no)|jagah|waqt hai|fit ho)(?!\p{L})/iu;
const ROOM_TOO = /(?<!\p{L})(?:(?:is|are|stays?|keeps?) (?:free|open|empty|clear)|nothing (?:else )?(?:on|planned|in the way))(?!\p{L})/iu;
const mood = (gentle: boolean, lost: boolean) => (lost ? 'grief' : gentle ? 'gentle' : '');
const one = (s: string, max: number) => s.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ').slice(0, max);
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);

// ---- A choice

/** What a written line may not say, a file of its own: without it no line is shown, because the check stands before the answer. */
const checking = () => import('./check.ts');

type Near = Pick<Hands, 'f' | 'me'>;
/** What comes or goes again and again: "300 euro in più al mese", "35 a week". Said without its month it is another sum. */
const AGAIN: [RegExp, string][] = [
  [/^(?:month|nela|mahine) (?:ki|ko|ku|ge)\b|(?:a|per|each|every|\/) ?(?:month|mth|mo)\b|\bmonthly\b|\bp\.?m\.?(?= extra| more)|(?:har|ek|prati) mah[ie]+n[ea]|mah[ie]+ne (?:ka|ke|ki|mein)|हर महीने|al mes|mensual\p{L}*|por m[eê]s|mensa(?:l|is)|par mois|mensuel\p{L}*|im monat|pro monat|monatlich|al mese|mensil[ei]|per maand|i m[aå]naden|sebulan|per bulan|kwa mwezi|ayda/iu, 'a month'],
  [/^(?:week|vaaram|hafte) (?:ki|ko|ku|ge)\b|(?:a|per|each|every|\/) ?(?:week|wk)\b|\bweekly\b|(?:har|ek) hafte|हर हफ्ते|a la semana|por semana|par semaine|(?:in der|pro) woche|w[oö]chentlich|(?:a|alla) settimana|per week|i veckan|seminggu|per minggu|kwa wiki|haftada/iu, 'a week'],
  [/(?:a|per|each|every|\/) ?quarter(?! (?:past|to|of|pound))(?!\p{L})|\bquarterly\b|har teen mahine|(?:el|al|por|o|ao|le|par|au|al|a|im|pro|jedes|das) ?trimestre|(?:im|pro|jedes|das) (?:quartal|vierteljahr)/iu, 'a quarter'],
  [/(?:a|per|each|every|\/) ?(?:year|yr)\b|^(?:year|saal|varsham|salla?) (?:ki|ko|ku|ge)\b|\byearly\b|\bannually\b|(?:har|ek) saal|हर साल|al año|por ano|par an|im jahr|pro jahr|j[aä]hrlich|all['’]anno|per jaar|om [aå]ret|setahun|per tahun|kwa mwaka|y[ıi]lda/iu, 'a year'],
];
/** "4,100 a month for 18 months": how long it runs, and what it comes to. Code multiplies, nobody else. */
const RUNS = /(?<![\p{L}\p{N}.,])(?:for |over |por |durante |pendant |sur |f[uü]r |[uü]ber |per )?(\d{1,3}) (?:months?|mths|mah[ie]+n[eo]\p{L}*|महीन\p{L}*|mes(?:es|i)|mois|monate?n?|maanden|maand|m[aå]nader)(?!\p{L})/iu;
function runs(said: string, v: { n: number; unit: string }, money: (n: number, unit: string) => string, usual: string): string {
  const n = +(said.match(RUNS)?.[1] ?? 0); return n < 2 || often(said, v, usual) !== 'a month' ? '' : ` for ${n} months (${money(v.n * n, v.unit)} in all)`;
}
function often(said: string, v: { n: number; unit: string }, usual: string): string {
  for (const a of amountsIn(said, usual)) { if (a.minor !== v.n || a.currency !== v.unit) continue; const digits = String(a.minor).replace(/0+$/, ''), at = [...said.matchAll(/\d[\d.,' ]*\d|\d/g)].find((m) => m[0].replace(/\D/g, '').replace(/0+$/, '').startsWith(digits)); const before = at ? said.slice(0, at.index).match(/\b(?:year|saal|varsham|month|nela|mahine|week|vaaram|hafte) (?:ki|ko|ku|ge) $/i)?.[0] ?? '' : '', after = before + (at ? said.slice(at.index, at.index + at[0].length + 36).split(/[;!?]|[.,](?=\s)/)[0] : said); const hit = AGAIN.find(([re]) => { const m = re.exec(after); return m && !/^ (?:aur|pehle|baad|longer|ago|later|old|m[aá]s tarde|depois|plus tard|l[aä]nger|sp[aä]ter|fa)(?!\p{L})/iu.test(after.slice(m.index + m[0].length)); }); if (hit) return hit[1]; }
  return '';
}
/** The writer put the month in by itself: once is enough. */
const once = (line: string): string => { for (const [, by] of AGAIN) { const w = by.slice(2); line = line.replace(new RegExp(`(${by})((?: (?:less|more))?)[ ,]+(?:${by}|every ${w}|each ${w})(?!\\p{L})`, 'giu'), '$1$2'); } return line; };
/** What a model hears in the place of an event's name. */
const EVENT = 'something in their calendar';
const quotedName = (name: string) => `“${one(name, 80).replace(/[“”"{}]/g, '')}”`;
const shownAs = (f: Fact, h: Near, said = ''): Said | undefined => {
  if (f.theirs) return plain(quotedName(f.theirs));
  if (!f.value) return undefined;
  if ('n' in f.value) return plain(f.value.unit === 'min' ? length(f.value.n) : [h.f.money(f.value.n, f.value.unit), often(said, f.value, h.me.currency)].filter(Boolean).join(' ') + runs(said, f.value, h.f.money, h.me.currency));
  return moment(f.value.at, h.me.today, { country: h.me.country });
};
/** What the model is told a value is. A day comes with its words, so that the sentence can be built around them. */
const sort = (f: Fact, said: Said | undefined) => (f.theirs ? EVENT : !f.value ? '' : 'n' in f.value ? (f.value.unit === 'min' ? 'a length of time' : /\)$/.test(said?.text ?? '') ? 'an amount of money with its months and their sum' : 'an amount of money') : `a day, "${said?.text}"`);
/** `bare`: the line alone, with no two ways and no buttons under it: nothing hangs on it, or somebody has died and a ledger would hurt. `what`: nothing was named, and the line asks. */
/** `tongue`: the language of the question, as the model names it. */
export interface Weighing { tongue?: string; line: string; lead: string; yes: string[]; no: string[]; quote: boolean; /** The memories that the line says it rests on. */ used?: Id[]; bare?: true; what?: true; why?: string; /** The kind, where it is a careful choice, and what the model wrote behind our sentence. */ careful?: Careful; wrote?: string }
/** What the model is told of the form. Code has already settled it: see `plan`. */
const FORM = {
  one: () => 'one sentence: what it costs. Nothing else is lost by leaving it.',
  two: (ids: string[]) => `what it costs, then what is lost otherwise, ${ids.join(' or ')}. The second only when it says more than that without it there is none.`,
  either: () => 'they ask about two things. Both are in the line: what the one costs, and what the other asks or brings, in everyday words. Never only that then there is none of the first.',
  open: () => 'nothing on record bears on this. Say in kind what sort of question it is. No cost, no day, no room for it.',
  lost: () => 'somebody has died, and nothing hurries. Kind is theirs. No price and no day.',
  light: () => 'two things, and nothing on record hangs on them. Kind is light, unless it is theirs or they named nothing.',
  told: (ids: string[]) => `they told you of the clash. Do not tell it back. ${ids.length ? `Say what they did not know, ${ids.join(' or ')}, or ask` : 'Ask'} about one way out, in a short question.`,
  waits: (first: string, ids: string[]) => `two sentences: first who or what they would miss, ${first}: a person comes before money. Then ${ids.join(' or ')}. They know that both are at one hour.`,
  unknown: () => 'two things, and which is right is not known. Say that, and that',
  free: () => 'one short sentence about the thing itself: the day has room for it.',
};
/** What `form` holds that the phone knows, apart from what it asks of the writer. Fixed sentences, and nothing of anybody in them. Whoever looks at the line after the writer gets these, or takes each for invented (docs/decisions/277). */
const KNOWN: Partial<Record<keyof typeof FORM, string>> = { free: 'The day has room for it.', one: 'Nothing else is lost by leaving it.', open: 'Nothing on record bears on this.', light: 'Nothing on record hangs on either of the two.', unknown: 'Which of the two is right is not known.' };
/** A question as it goes out, and behind it which stand-in may be a word and no person. A cut through "P12" would leave P1, who is somebody else. */
export const asks = (asking: string, mask: Mask): string => { const u = mask.unsure(asking); const s = one(asking, 400 - u.length); return (s.length < one(asking, 1e4).length ? s.replace(/[A-Z]+\d*$/, '') : s) + u; };
/** What code sees in the question and the facts do not say: that it comes back, that money is lent, and a sum that they named and no fact has. */
function besides(said: string, asking: string, w: Weighed, mask: Mask, usual: string): string {
  const sums = (asking.match(/(?:NUMBER|AMOUNT)\d+/g) ?? []).filter((t) => amountsIn(mask.who(t)?.name ?? '', usual).some((a) => !w.facts.some((f) => f.value && 'n' in f.value && f.value.n === a.minor)));
  return [COMES_BACK.test(said) ? 'If what they ask about comes back every week or day, so does its cost: say so.' : '', LENT.test(said) && w.facts.some((f) => f.side === 'yes' && (f.kind === 'fund' || f.kind === 'below')) ? 'When money is lent, whether and when it comes back is not known: say that, or ask.' : '',
    sums.length ? `They named ${sums.join(' and ')}, and no fact has it: it belongs in the line, written just so.` : ''].map((x) => x && ` ${x}`).join('');
}
/** `before`: its last line, and why it could not be shown. It is asked for once more with that, and not a third time. */
export async function weigh(asked: string, given: Weighed, h: Hands, mask: Mask, send: Send, v: Voice, before?: { line: string; why: string }): Promise<Weighing> {
  // A title may be a stranger's, from a calendar. No link and no number to call gets from there into a line.
  // A name comes without the endings of their language: it is hidden then like any other, and the line has it as it stands on record.
  const known = h.me.people.map((x) => x.name), plainName = (s: string) => bareNames(s, known), said = plainName(asked), w: Weighed = { ...given, facts: given.facts.map((f) => ({ ...f, text: plainName(tame(f.text)) })) };
  // All of it once before any of it is used, so that a name that is hidden in one line is hidden in every line, even where it is typed in small letters.
  for (const t of [said, ...w.facts.filter((f) => !f.theirs).map((f) => toldFact(f, h.me)), w.earlier?.text ?? '', ...h.me.rules, ...(h.me.along ?? []).map((m) => m.text)]) mask.hide(t);
  const side = (s: Fact['side']) => w.facts.filter((f) => f.side === s), asking = mask.hide(said), lost = mask.mourned || grief(`${said} ${w.facts.map((f) => f.text).join(' ')}`) || (LEFT.test(said) && h.me.people.some((x) => gone(x.is))) || (given.hard !== false && notReady(said)), p = plan(w, said, lost ? h.me : undefined);
  const gentle = lost || w.tender || tender(said) || w.facts.some((f) => f.kind === 'below' || TENDER.test(f.text)), speaker = gentle ? plainVoice(v) : v;
  // The way that moves the fewest things leads. The first of two that are level.
  const lead = [...w.ways].sort((a, b) => a.moves.length - b.moves.length)[0]?.id ?? '', cards = (line: string) => ({ lead, yes: byWeight(side('yes'), line), no: byWeight(side('no'), line) });
  const plainly = (s: string) => readable(s, true), first = { line: plainly(fixedLine(w, h, speaker, (f) => shownAs(f, h, said)?.text ?? '', { said, lost })), ...cards(''), quote: false, ...(lost ? { bare: true as const } : {}) };
  if (!w.facts.length && (empty(asking) || leavesOpen(asking))) return { ...first, line: say(askBack(asking), {}, plainVoice(v)), bare: true, what: true };
  // Somebody has died, and nothing has to be settled. No model is asked, and no two ways are drawn.
  if (lost && p.form === 'lost' && !given.facts.some((f) => f.kind === 'less')) return { ...first, line: say('nothingNow', {}, plainVoice(v)), bare: true };
  // Nothing on record, and two ways that touch somebody: theirs to decide, and one thing that keeps both open.
  if (!lost && (p.form === 'open' || (p.form === 'light' && gentle))) first.line = `${say('yours', {}, plainVoice(v))} ${say('noteBoth', {}, plainVoice(v))}`;
  /** As the model is told it: money for something that is only sold later comes later, and what they end for good is not left out "this once". */
  const after = (f: Fact, s: string) => (soldLater(f, said) ? s.replace(/ less (?:in the money )?for (.*)$/, ' for $1, later and not now') : forGood(f, said) || COMES_BACK.test(said) ? s.replace(/, (?:left out this once|this time)$/, ', left out') : s);
  const values = Object.fromEntries(w.facts.flatMap((f) => { const x = shownAs(f, h, said); return x ? [[f.id, x]] : []; })), told = w.facts.map((f) => `${f.theirs ? given.facts.find((x) => x.id === f.id)!.text.replace(f.theirs, `{${f.id}}`) : mask.hide(after(f, toldFact(f, h.me, lost)))}${f.value || f.theirs ? ` ({${f.id}} is ${sort(f, values[f.id])})` : ''}`);
  const row = (f: Fact, i: number) => one(`${f.id} ${p.about.includes(f) ? 'only names what they asked about' : f.side === 'yes' ? 'if they do' : 'if they do not'}: ${told[i]}${theySaid(f, said) ? ' (they said this themselves)' : f.kind === 'less' && !lost ? ' (money that would never come in)' : ''}`, 300);
  const bareForm = p.form === 'open' || p.form === 'lost' || p.form === 'light' || p.form === 'unknown';
  // Whoever mourns gets one sentence: who will be there, and what can wait. In a matter where a wrong word costs much, what is not on record is said to be not known.
  const matter = stakes(said), who = matter ? whoKnows(said, v).replace(/^\p{Lu}/u, (c) => c.toLowerCase()) : '', heavy = lost ? undefined : weighty(said), ids0 = p.losses.filter((f) => !heavy || !chore(f)).map((f) => f.id), shownFacts = w.facts.filter((f) => !heavy || !(chore(f) || p.about.includes(f)));
  const toTell = heavy === 'body' ? 'a doctor or a nurse' : heavy === 'sign' && !who ? 'a lawyer or somebody independent' : who;
  const asForm = lost && p.form !== 'lost' ? `one sentence, softly: ${ids0.length && w.facts.some((f) => ids0.includes(f.id) && f.kind === 'without') ? `who will be there, ${ids0[0]}, and ` : ''}what can wait. Nothing about staying away.`
    : heavy === 'easy' ? 'a promise to double money is itself the warning: say that first, and that nothing is paid before somebody independent has looked. Then the cost.'
    : heavy === 'secret' || heavy === 'today' ? `${heavy === 'secret' ? 'they are to tell nobody of this money' : 'the money has to go today'}, and that is the warning: say that first, and what to ask before paying: what it is for, when it comes back. Then the cost.`
    : heavy ? `the question holds something heavier than any record. Kind is heavier. First that, with what comes before ${heavy === 'body' ? 'going' : 'signing or paying'}, and that ${toTell} can tell. Then the cost, if a fact has one.`
    : p.form === 'waits' ? FORM.waits(p.news.concat(side('yes')).find((f) => f.kind === 'clash')!.id, ids0) : p.form === 'unknown' ? `${FORM.unknown()} ${who} can tell.`
    : p.form === 'either' && matter && !p.losses.length ? `they ask about two things. Say what the one costs. What the other would mean is not known: say that, and that ${who} can tell.` : FORM[p.form](ids0);
  // A line may hold the words of any of them. So a line that goes along once more leaves with each of them, when it is forgotten.
  const any = [...new Set([...w.facts.flatMap((f) => w.of?.[f.id] ?? (f.about ? [f.about] : [])), ...(w.earlier ? [w.earlier.id] : []), ...(h.me.from?.rules ?? []), ...(h.me.along ?? []).map((m) => m.id)])];
  const earlier = w.earlier ? { earlier: `S1 "${one(mask.hide(w.earlier.text), 280)}"` } : {}, tookOf = (facts: Fact[]): Took[] => [...facts.map((f, row) => ({ field: 'facts', row, of: w.of?.[f.id] ?? (f.about ? [f.about] : []) })), ...(w.earlier ? [{ field: 'earlier', of: [w.earlier.id] }] : [])];
  // The facts that the writer gets, each in the row in which it stands there, so that forgetting one takes its own row out of the log.
  const forWriter = bareForm ? [] : shownFacts, factsOf = (facts: Fact[]) => (facts.length ? { facts: lines(w.facts.flatMap((f, i) => (facts.includes(f) ? [row(f, i)] : [])), 2400) } : {});
  /** Six seconds are what somebody waits for a line. When they are over, the one that is there stands, and nothing more is asked about it. */
  const began = performance.now(), soon = () => performance.now() - began < 6000;
  // Each has a sign, so that the answer can say what it rests on. Those that always go are the rules, as before, and the others are of this matter.
  const mine = lost || !h.me.along ? [] : numbered(h.me.along, (x) => mask.hide(tame(x)), (who) => { const p = h.me.people.find((x) => x.id === who); return p && mask.hide(p.name); }), always = mine.filter((x) => x.of.card), others = mine.filter((x) => !x.of.card), rules = h.me.along ? always.map((x) => ({ text: x.row, id: x.of.id as Id | undefined })) : h.me.rules.map((x, i) => ({ text: one(mask.hide(x), 200), id: h.me.from?.rules?.[i] }));
  // What the writer really got of them, for whoever looks at the line after it: the same rows, and no other.
  const ruled = lines(rules.map((x) => x.text), 600), seenBy = [...always.slice(0, ruled ? ruled.split('\n').length : 0), ...others];
  const ruleRows: Took[] = rules.flatMap(({ id }, row) => (id ? [{ field: 'rules', row, of: [id] }] : []));
  const r = await send('weigh', {
    choice: asks(asking, mask), form: `${asForm}${longAwake(said) ? ' They have been awake very long: what that means comes first.' : ''}`.slice(0, 260) + (lost ? '' : besides(said, asking, w, mask, h.me.currency)) + (before?.why ? ` Your last line could not be shown: ${one(before.line, 260)} The reason: ${one(before.why, 240)}. Write it anew, without that, and keep what was good in it.` : ''), ...factsOf(forWriter),
    ...(others.length ? { memories: others.map((x) => x.row).join('\n') } : {}), ...earlier, ...(rules.length ? { rules: ruled } : {}), lang: 'English', mood: mood(gentle, lost),
  }, [...tookOf(forWriter), ...ruleRows, ...others.map((x, row) => ({ field: 'memories', row, of: [x.of.id] })), ...(before?.why && any.length ? [{ field: 'form', of: any }] : [])]);
  if (!r.ok) return { ...first, ...(bareForm ? { bare: true as const } : {}), why: r.why };
  const o = r.out as { kind?: unknown; line?: unknown; quote?: unknown; tongue?: unknown }, used = usedOf(r.out, mine.map((x) => x.of)), tongue = typeof o?.tongue === 'string' ? o.tongue.slice(0, 30) : '';
  // Nothing was named, in words that nobody here has on a list. The phone asks, with its own question.
  if (bareForm && !lost && o?.kind === 'which') return { ...first, line: say(askBack(asking), {}, plainVoice(v)), bare: true, what: true, tongue };
  const ids = bareForm ? [] : w.facts.filter((f) => f.value || f.theirs).map((f) => f.id), written = lighter(softly(quiet(stops(typeof o?.line === 'string' ? o.line.trim() : ''), !p.losses.length), lost && p.form !== 'lost'), w.facts, Boolean(heavy) || o?.kind === 'heavier');
  const put = mask.show(written), shown = { ...put, text: readable(put.text) }, faults = [...(await checking()).lineFaults(written, ids, w.earlier ? [mask.hide(w.earlier.text)] : [], [...told, asking, daysNamed(said, codeOf(tongue)), ...(w.earlier ? [mask.hide(w.earlier.text)] : []), ...h.me.rules.map((x) => mask.hide(x)), ...others.map((x) => mask.hide(tame(x.of.text.replace(/\S*\d\S*/g, ' '))))], asking), ...shown.bad, ...unfounded(written, w.facts, said), ...misspoken(written, w.facts, said, lost, p.form === 'either'), ...(strays(foreign(written, asked)) ? ['another language'] : [])];
  faults.push(...wayOut(fill(shown.text, values, speaker)), ...readsOut(shown.text, w.facts.map((f) => f.text)));
  if (!w.ways.length && /\bfits?\b|\bthere is (?:room|time)\b|\bjagah hai\b/i.test(written.replace(/\b(not|nothing|never|cannot|no|nahi|nahin)\b[^.]{0,30}?\bfits?\b|\bfit nah\w+/gi, ''))) faults.push('says it fits');
  // An illness is somebody's. Whose it is has to stand in what was said, or it is said in their own words.
  const ill = wronglyIll(written, [asking, ...told, ...h.me.rules.map((x) => mask.hide(x))], (t) => h.me.people.some((x) => x.id === mask.who(t)?.id)); if (ill) faults.push('an illness given to somebody who was not said to have it');
  // While there are fewer calls nobody reads the line after its writer. Room and "you said" are what a second look found invented most, so the phone asks for what they rest on.
  if (few.mode && ((p.form !== 'free' && (OF_ROOM.test(written) || ROOM_TOO.test(written))) || (YOU_SAID.test(written) && !w.earlier && !rules.length && !others.length))) faults.push('says what nothing known speaks for');
  // Nearly every line that is held back is a good one with one slip in it. So the writer hears what it was and writes once more.
  if (faults.length && !before && written) { const again = await weigh(asked, given, h, mask, send, v, { line: written, why: faults.join('; ') }); if (!again.why) return again; }
  // Beside a grave there is one soft sentence, and nobody looks at it again.
  // A good line is looked at once more, by a reader that did not write it. What it finds, the writer hears, once. Where nobody can look, the line stands as it is.
  if (!faults.length && !before && !(lost && p.form === 'lost') && soon()) {
    // What the writer was told, and nothing more. Its rules stand among the memories already while these go along.
    const also = [lost ? 'Somebody has died.' : heavy ? '' : KNOWN[p.form] ?? ''].filter(Boolean), same = knows.on ? forWriter : w.facts, byRules = knows.on && !h.me.along && !!ruled;
    const seen = await send('look', { choice: asks(asking, mask), ...(knows.on && also.length ? { known: also.join('\n') } : {}), ...factsOf(same), line: one(written, 400), ...(byRules ? { rules: ruled } : {}), ...(seenBy.length ? { memories: seenBy.map((x) => x.row).join('\n') } : {}), ...earlier }, [...tookOf(same), ...(byRules ? ruleRows : []), ...seenBy.map((x, row) => ({ field: 'memories', row, of: [x.of.id] })), ...(any.length ? [{ field: 'line', of: any }] : [])]), found = seen.ok ? (seen.out as { ok?: unknown; why?: unknown }) : undefined;
    if (found?.ok === false && typeof found.why === 'string' && found.why.trim() && soon()) { const again = await weigh(asked, given, h, mask, send, v, { line: written, why: one(found.why, 240) }); if (!again.why) return again; }
  }
  // The model saw something heavier, and its line broke a rule: then the phone does not come with a chore instead. It says that it cannot weigh this, and asks about whoever is touched.
  if (faults.length && o?.kind === 'heavier' && !heavy) first.line = plainly(fixedLine(lost ? { ...w, facts: [] } : w, h, plainVoice(v), (f) => shownAs(f, h, said)?.text ?? '', { said, heavier: true, whom: mask.who(/(?<![A-Z])P\d+/.exec(asking)?.[0] ?? '')?.name }));
  if (ill && ownIllness(asked)) first.line = `${first.line} ${say('yourWords', { words: ownIllness(asked) }, plainVoice(v))}`;
  if (faults.length && p.form === 'either' && matter && !p.losses.length) first.line = `${first.line} ${say('restNotKnown', { who: whoKnows(said, v) }, plainVoice(v))}`;
  if (bareForm && !w.ways.length && OF_ROOM.test(written)) faults.push('speaks of room where there is none to speak of');
  return { tongue, ...(used.length && !faults.length ? { used } : {}), ...(faults.length ? { ...first, ...(bareForm ? { bare: true as const } : {}) } : { ...first, line: alone(once(fill(shown.text, values, speaker)), o.kind === 'theirs' && !lost, v), ...cards(written), ...(bareForm ? { bare: true as const } : {}) }), quote: Boolean(w.earlier) && (o.quote === 'S1' || /["“]/.test(written)), ...(faults.length ? { why: faults.join('; ') } : {}) };
}
/** For somebody to whom help with choices is not open: what stands on that day and what is due, by name, and nothing about a yes or a no. No model is asked. Four at most. */
export function known(w: Weighed, h: Pick<Hands, 'me'>, v: Voice): string {
  const things = [...new Set(w.facts.filter((f) => f.side === 'yes' && ['moved', 'skipped', 'clash', 'late', 'unplaced', 'shorter', 'canMove'].includes(f.kind)).map((f) => tame(asThing(f, h.me))))].slice(0, 4);
  return things.length ? say('notWeighedBut', { things: things.join(', ') }, plainVoice(v)) : say('notWeighed', {}, plainVoice(v));
}
/** A choice: first which kind it is. The question for the kind and the everyday weighing leave at the same moment, so nobody waits longer for an everyday one. Where it is a careful one, what was weighed is thrown away, unread.
 *  `sortOnly`: the phone found nothing to weigh, no hour, no price, no day. Somebody may still be in danger, so the kind is asked, and only a careful answer counts. */
export async function choose(asked: string, given: Weighed, h: Hands, mask: Mask, send: Send, v: Voice, o: { sortOnly?: true } = {}): Promise<Weighing> {
  const seen = atSight(asked), none = { ok: false, why: 'offline' } as const; let was: Input<'weigh'> | undefined, sorting: Promise<Reply> | undefined, over = false, came = false, begun: () => void = () => {};
  // A call that failed is made once more: the weighing takes longer than two of these, so nobody waits, and a film is not taken for something grave because a line was busy.
  const sorted = async (choice?: string) => { const r = await send('sort', { choice }); return r.ok || r.why === 'offline' || r.why === 'limit' || r.why === 'resting' ? r : send('sort', { choice }); };
  const asking = new Promise<void>((f) => { begun = f; }), everyday = weigh(asked, given, h, mask, async (job, input, took) => {
    if (over) return none; const first = job === 'weigh' && !was; if (first) { was = input as Input<'weigh'>; sorting = sorted(was.choice); begun(); if (seen || o.sortOnly) return none; }   // what the phone saw by itself is not weighed
    const r = await send(job, input, took); if (first) came = r.ok; return r;
  }, v);
  await Promise.race([asking, everyday]); if (!sorting || !was) return everyday;                      // nothing was named, or nothing has to be settled: no model was asked
  const lost = (was as Input<'weigh'>).mood === 'grief', r = await sorting; if (!r.ok && !seen) { const plain = await everyday; if (!came) return plain; }   // with no model at all the phone's own line stands, as before
  const kind = kindOf(seen, r.ok ? (r.out as { kind?: unknown } | null)?.kind : undefined); if (kind === 'everyday') return everyday;
  // Somebody who mourns is answered as before, softly, unless somebody may be hurt.
  if (lost) return seen && !o.sortOnly ? weigh(asked, given, h, mask, send, v) : everyday;
  over = true; return beside(kind, was, seen || o.sortOnly ? await everyday : await weigh(asked, given, h, mask, async () => none, v), asked, given, h, mask, send, v);
}
/** A choice in few calls (docs/decisions/283). How heavy it is has been said by whoever read the sentence. What is heavy has our sentence, and behind it one of the larger model's. What is everyday is told by the phone, with what it means to them in front. Where two things stand at one hour, or something they told earlier belongs to it, no fixed sentence says it well: the larger model writes the line, once. Nobody looks at a line again and none is written anew: where one breaks a rule the phone's own stands.
 *  `guarded`: where the reader found nothing heavy, `sort` is asked too, and either of the two is believed. Then our sentence stands alone, because a third call is never made. */
export async function chooseInFew(asked: string, given: Weighed, h: Hands, mask: Mask, send: Send, v: Voice, x: { weight?: string; heart?: string; sortOnly?: true }): Promise<Weighing> {
  let was: Input<'weigh'> | undefined; const none: Send = async () => ({ ok: false, why: 'offline' }), seen = atSight(asked), named = x.weight && kindOf(seen, x.weight), heavy = seen ?? (named !== 'everyday' ? named : undefined) ?? (named || few.mode === 'guarded' ? undefined : 'unsure');
  const writes = !heavy && !!named && !x.sortOnly && (few.mode === 'two' || !!given.earlier || given.facts.some((f) => f.kind === 'clash') || !!h.me.along?.some((m) => !m.card)), { why, ...plain } = await weigh(asked, given, h, mask, async (job, input, took) => { if (job !== 'weigh' || was) return { ok: false, why: 'offline' }; was = input as Input<'weigh'>; return writes ? send(job, input, took) : { ok: false, why: 'offline' }; }, v);
  if (!was) return plain;                                               // nothing was named, or nothing has to be settled: no model was asked
  if (was.mood === 'grief' && !seen) return { ...plain, ...(writes && why ? { why } : {}) };
  if (heavy) return beside(heavy, was, plain, asked, given, h, mask, send, v);
  if (writes) return { ...plain, ...(why ? { why } : {}) };
  // No answer is a doubt here as everywhere, and a doubt is a careful one.
  if (few.mode === 'guarded') { const r = await send('sort', { choice: was.choice }), kind = kindOf(undefined, r.ok ? (r.out as { kind?: unknown } | null)?.kind : undefined); if (kind !== 'everyday') return beside(kind, was, plain, asked, given, h, mask, none, v); }
  const front = x.heart ? await heartOf(x.heart, asked, given, h, mask) : { line: '', why: '' };
  return { ...plain, line: [front.line, plain.line].filter(Boolean).join(' '), ...(front.line ? { wrote: front.line } : front.why ? { wrote: `${x.heart} (${front.why})` } : {}) };
}
/** What a choice means to them, in front of the facts. Whoever wrote it saw no facts, so it can hold none: every word of it is one that they said themselves, or one of the few that carry nothing (`PLAIN`). So nothing can be in it that they did not say: no feeling, no kinship, no "last time", no room. Whatever fails is left out, and nobody is asked again. */
export async function heartOf(heart: string, asked: string, given: Weighed, h: Hands, mask: Mask): Promise<{ line: string; why: string }> {
  const heard = mask.hide(asked), written = mask.hide(stops(heart.trim())), put = mask.show(written), text = readable(put.text), words = (s: string) => s.toLowerCase().replace(/['’](?:s|re|ve|ll|d|m)(?!\p{L})/gu, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], theirs = new Set(words(`${asked} ${heard}`)), new_ = words(written).filter((w) => !PLAIN.has(w) && !theirs.has(w) && ![...theirs].some((t) => t.length > 3 && w.length > 3 && (t.startsWith(w) || w.startsWith(t)) && Math.abs(t.length - w.length) < 4));
  const faults = [...(new_.length ? [`words that they did not say: ${new_.join(', ')}`] : []), ...(await checking()).lineFaults(written, [], [], [heard], heard), ...put.bad, ...unfounded(written, given.facts, asked), ...misspoken(written, given.facts, asked, false), ...(written.split(/\s+/).length > 24 || /[.]\s+\S|[?？؟]/u.test(written) ? ['more than one plain sentence'] : []),
    ...(OF_ROOM.test(written) || YOU_SAID.test(written) ? ['says what only the phone may say'] : []), ...(wronglyIll(written, [heard], (t) => h.me.people.some((p) => p.id === mask.who(t)?.id)) ? ['an illness given to somebody who was not said to have it'] : []), ...(strays(foreign(written, asked)) ? ['another language'] : []), ...wayOut(text), ...readsOut(text, given.facts.map((f) => f.text))];
  return faults.length ? { line: '', why: faults.join('; ') } : { line: /[.]["”]?$/.test(text) ? text : `${text}.`, why: '' };
}
/** What carries nothing by itself. No word for no, for always, for how often or how much: these turn a sentence round, so they have to be theirs. */
const PLAIN = new Set('a an the this that these those it its and or but so for to of in on at by with from as into about beside you your yours yourself he she him her his they them their who whom which what when where while is are was were be been being am has have had do does did would could will can may there also too then than'.split(' '));
/** Our sentence, and behind it at most one of the model's. Where that one breaks a rule, or none comes, ours stands alone. It is never asked for again. */
async function beside(kind: Careful, was: Input<'weigh'>, plain: Weighing, asked: string, given: Weighed, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Weighing> {
  const table = await carefulWords(), said = plainVoice(v), { why: _why, what: _what, ...cards } = plain, facts = was.facts, took: Took[] = facts ? given.facts.map((f, row) => ({ field: 'facts', row, of: given.of?.[f.id] ?? (f.about ? [f.about] : []) })) : [];
  const done = (more: Partial<Weighing> = {}, line = ''): Weighing => ({ ...cards, line: [ours(kind, said, table), line].filter(Boolean).join(' '), quote: false, careful: kind, ...more });
  // Without our sentence nothing is said of a model's either: the short line that says a person is needed stands alone.
  if (!table && ours(kind, said, table) === say('care', {}, said)) return done({ bare: true });
  const r = await send('careful', { kind: { sign: 'law', going: 'body', easy: 'money', secret: 'money', today: 'money' }[kind as string] ?? kind, ours: ours(kind, said, table), choice: was.choice, ...(facts ? { facts } : {}), lang: was.lang }, took);
  if (!r.ok) return done();
  const o = r.out as { line?: unknown; tongue?: unknown }, tongue = typeof o?.tongue === 'string' ? o.tongue.slice(0, 30) : '', voiced = { tongue };
  const all = typeof o?.line === 'string' ? o.line.trim() : '', written = stops(all).split(/(?<=[.!?؟।])\s+/)[0] ?? ''; if (!written) return done(voiced);
  const values = Object.fromEntries(given.facts.flatMap((f) => { const x = shownAs(f, h, asked); return x ? [[f.id, x]] : []; })), put = mask.show(written), text = readable(put.text), heard = [was.choice ?? '', facts ?? ''];
  const faults = [...unfit(written), ...(await checking()).lineFaults(written, facts ? given.facts.filter((f) => f.value || f.theirs).map((f) => f.id) : [], [], heard, was.choice ?? '', []), ...put.bad, ...unfounded(written, given.facts, asked), ...(strays(foreign(written, asked)) ? ['another language'] : []), ...wayOut(fill(text, values, said)), ...readsOut(text, given.facts.map((f) => f.text)), ...(wronglyIll(written, heard, (t) => h.me.people.some((x) => x.id === mask.who(t)?.id)) ? ['an illness given to somebody who was not said to have it'] : [])];
  return faults.length ? done({ ...voiced, wrote: `${written} (${faults.join('; ')})` }) : done({ ...voiced, wrote: written }, once(fill(text, values, said)));
}
/** "That is yours to decide", and not a word more, sends somebody away. With it goes one thing that leaves both ways open. */
const YOURS = /(?<!\p{L})(?:yours (?:to|alone)|(?:is|are) (?:for you|up to you|your (?:decision|choice|call))|aapka (?:hai|faisla)|aap(?:ko|ke)? (?:tay|upar)|lo decides|decisi[oó]n es tuya|quem decide|sua decis[aã]o|vous (?:d['’]en d[eé]cider|appartient)|entscheidest du|deine entscheidung|lo decidi|tua decisione|tocca a te)/iu;
const alone = (line: string, theirs: boolean, v: Voice) => (theirs && YOURS.test(line) && line.split(/(?<=[.?])\s+/).length < 2 ? `${line} ${say('noteBoth', {}, plainVoice(v))}` : line);
/** A semicolon is a full stop that did not dare. */
const stops = (line: string) => line.replace(/\s*;\s+(\p{L})/gu, (_, c: string) => `. ${c.toUpperCase()}`);
/** Beside a child, a wound or a signature a chore is silent. */
const lighter = (line: string, facts: Fact[], heavy: boolean) => (heavy ? withoutChores(line, facts) : line);
/** In grief the line ends with the first sentence that says something of the day. What comes after it is what staying away would mean. */
const softly = (line: string, lost: boolean) => { const all = line.split(/(?<=[.?])\s+/); return !lost || all.length < 2 ? line : all.slice(0, Math.max(all.findIndex((s) => /\{F\d/.test(s)), 0) + 1).join(' '); };
/** A name that stands in the line in its own letters, as they typed it, makes no other language of it: "with 美咲". */
const foreign = (line: string, asked: string) => line.replace(/[^\p{Script=Latin}\p{P}\p{N}\s{}]{2,8}/gu, (w) => (asked.includes(w) ? '' : w));
const fill = (line: string, values: Record<string, Said>, v: Voice) => fillAddress(putIn(line, values), v.address).replace(/^(["“]?)(\p{Ll})/u, (_, q, c) => q + c.toUpperCase());

// ---- A question about the past

/** Every figure in a line of theirs goes behind an id, so that no figure can come back changed: "{R2a}". */
const FIGURE = /(?<![\p{L}\p{N}])(?:₹|rs\.?[ \u00a0]?|€[ \u00a0]?|£|\$|[kt]sh[ \u00a0]?|r\$[ \u00a0]?|rp[ \u00a0]?|₱|₦)?\d(?:(?:[\d,]|[\u00a0\u202f](?=\d{3}(?!\d)))*\d)?(?:[.:/]\d+)*(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand|million|%|am|pm|kg|km|rupees|euros?|pounds?)\b)?/giu;
/** They asked when, so the day itself is the answer. */
const WHEN = /\b(when|what (date|day)|which (date|day)|how long (ago|since|has it been)|last time|kab|kis (din|tareekh|date)|kitne din|pichhli baar|eppo|eppozhu|eppudu|yavaga|eppol|kobe|kadhi|kyare|kado|kailan|lini|kapan|mikor|kiedy|wanneer|ne zaman|milloin)\b|(?<!\p{L}\p{M}*)(कब|किस दिन|केव्हा|कधी|när|kdy|когда|коли|متى|कहिले|எப்போ|எப்ப|ఎప్పుడు|ಯಾವಾಗ|എപ്പോ|কবে|ક્યારે|ਕਦੋਂ|କେବେ|کب|什麼時候|什么时候|いつ|언제|cu[aá]ndo|quand|quando|wann)/iu;
/** "Nothing for July" says zero, and about money it is false. A gap is something not known. */
const LIKE_ZERO = /(?<!\p{L})(?:(?<!know )nothing(?! about| you | here )|none|zero|nil|no (?:entries|spending|money)|nada|nichts|rien|kuch nahi|kuch nahin)(?!\p{L})[^.]*\{M\d|\{M\d+\}[^.]*(?<!\p{L})(?:(?<!know )nothing(?! about| you | here )|zero|nil|kuch nahi|kuch nahin)(?!\p{L})/iu;
export interface Recalled { tongue?: string; line: string; show: string[]; none: boolean; why?: string }
const YOU_SAID = /\b(you|you'd|you've|you had|you have) (said|told|wrote|mentioned|noted|asked)\b|\b(your|in your) (own )?words\b|\baapne (kaha|bataya|likha|bola)\b/i;
/** "You said" about rows that somebody else wrote. Of the rows it names, or of all where it names none, one must be the person's own. */
function callsTheirs(line: string, found: Found[], show: string[]): boolean {
  if (!YOU_SAID.test(line)) return false; const named = [...show, ...(line.match(/R\d+/g) ?? [])].flatMap((id) => (id[0] === 'R' && found[parseInt(id.slice(1), 10) - 1]) || []), rows = named.length ? named : found; return rows.length > 0 && rows.every((f) => f.by);
}
export async function recall(asked: string, looked: Looked, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Recalled> {
  const known = h.me.people.map((x) => x.name), said = bareNames(asked, known), l: Looked = { ...looked, found: looked.found.map((f) => (f.theirs ? f : { ...f, text: bareNames(f.text, known) })) };
  for (const t of [said, ...l.found.filter((f) => !f.theirs).flatMap((f) => (f.by ? [f.text, f.by] : [f.text])), ...l.sums.filter((s) => !s.theirs).map((s) => s.covers)]) mask.hide(one(t, 400));        // see `weigh`
  const values: Record<string, Said> = {}, quotes: string[] = [], hints: string[] = [], found = l.found.slice(-30), today = h.me.today;
  /** More than one month in the answer: then a day of this month says its month as well. */
  const months = new Set([today, ...found.map((f) => f.at)].map((d) => (d as Day).slice(0, 7))).size > 1, when = WHEN.test(said), o = { country: h.me.country, exact: when, said, when, months };
  /** `ours`: a program wrote this text, so a date in it may be said the short way. Their own words stay as they said them. */
  const hidden = (id: string, text: string, ours: boolean, theirs?: string): [string, string] => {
    if (theirs) { const k = `${id}t`, at = text.indexOf(theirs), a = at > 0 ? text.slice(0, at) : '', x = hidden(id, a, ours); values[k] = plain(quotedName(theirs)); return [`${x[0]}{${k}}`, `${x[1]} [{${k}} is ${EVENT}]`]; }
    let n = 0, hint = ''; const out = mask.hide(one(text, 400)).replace(new RegExp(`${STAND_IN}|${SPAN}|${PARTED}|\\b${DATE}|${FIGURE.source}`, 'giu'), (m) => {
      if (/^[A-Z]+\d+$/.test(m) && !/^(?:AMOUNT|NUMBER)/.test(m)) return m; if (n >= 26) return 'a figure';
      const k = `${id}${String.fromCharCode(97 + n++)}`, was = mask.show(m.trim()).text, day = dayIn(was, today), long = !day && new RegExp(`^(?:${SPAN}|${PARTED})$`, 'iu').test(was); values[k] = ours && (day || long) ? filled(was, today, o) : plain(was);
      if (day) hint += ` [{${k}} is "${values[k].text}", ${day > today ? 'still ahead' : day < today ? 'gone by' : 'today'}]`; else if (long) hint += ` [{${k}} is "${values[k].text}"]`; return `{${k}}${m.endsWith(' ') ? ' ' : ''}`;
    }); return [out, hint];
  };
  /** "They pay it back in 15 days", said on the 24th: code says which day that is, because nobody else here counts days. */
  const due = (id: string, text: string, at: Day): string => { const day = ends(text, at); if (!day) return ''; values[`${id}x`] = moment(day, today, { ...o, exact: true }); return ` [that time ends on {${id}x}, "${values[`${id}x`].text}", ${day > today ? 'still ahead' : day < today ? 'gone by' : 'today'}]`; };
  /** "La trae el lunes", said in July: that Monday was in July. A bare day in their own words is counted from the day they said it. */
  const then = (id: string, text: string, at: Day): string => bareDays(text, at).slice(0, 3).map((d, i) => { const k = `${id}${'yzw'[i]}`; values[k] = moment(d.day, today, { ...o, exact: true }); return ` ["${d.words}" there was {${k}}, "${values[k].text}", ${d.day > today ? 'still ahead' : d.day < today ? 'gone by' : 'today'}. Write {${k}}, never "${d.words}"]`; }).join('');
  const rows = found.map((r, i) => { const id = `R${i + 1}`, [text, hint] = hidden(id, r.text, r.from === 'record', r.theirs); values[id] = moment(r.at.slice(0, 10), today, o); const end = r.from === 'record' ? '' : due(id, one(r.text, 400), r.at.slice(0, 10)) + then(id, one(r.text, 400), r.at.slice(0, 10)); quotes.push(text); hints.push(hint, end, values[id].text); return `${id} ${r.from}${r.by ? `, not their words, ${mask.hide(one(r.by, 60))}` : ''} on {${id}} ("${values[id].text}"): ${text}${hint}${end}`; });
  const sums = l.sums.map((s, i) => { const id = `C${i + 1}`, [covers, hint] = hidden(id, s.covers, true, s.theirs), small = s.kind === 'a count' && /^\d{1,2}$/.test(s.value) && +s.value > 0 && +s.value < 13; values[id] = small ? plain(count(+s.value).toLowerCase()) : filled(s.value, today, { ...o, past: s.kind === 'a day' && /\b(?:(?:last|first) time|latest)\b/i.test(s.covers) }); const row = `${id} ${s.kind}${s.kind === 'a day' ? ` ("${values[id].text}")` : ''}: ${covers}${hint}`; hints.push(row); return row; });
  const missing = l.missing.map((m, i) => { const x = filled(m, today, o); values[`M${i + 1}`] = x; const row = `M${i + 1} "${x.text}": not seen`; hints.push(row); return row; });
  const stale = (line: string) => found.some((r) => r.from !== 'record' && bareDays(one(r.text, 400), r.at.slice(0, 10)).some((d) => new RegExp(`(?<!\\p{L})${d.words}(?!\\p{L})`, 'iu').test(line)));
  /** What is not known, for a fixed sentence. */
  const unknown = () => [...new Set(l.missing.map((m, i) => values[`M${i + 1}`].text || `"${m}"`))].join(', ');
  /** The record that shares the most with the question, the latest of those, in their own words and with its day. */
  const record = () => {
    const own = (t: string) => new Set((t.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu) ?? []).map((x) => x.slice(0, 5))), asked = own(said), near = (t: string) => [...own(t)].filter((x) => asked.has(x)).length, best = found.map((f, i) => ({ f, i, n: near(f.text) })).sort((a, b) => b.n - a.n || (a.f.at < b.f.at ? 1 : a.f.at > b.f.at ? -1 : b.i - a.i))[0].f;
    const text = one(best.text, 160).replace(/[.\s]+$/, ''); return say('plainRecord', { day: cap(moment(best.at.slice(0, 10), today, { ...o, exact: true }).text), text: best.from === 'record' ? tame(text) : `"${text.replace(/["“”]/g, "'")}"` }, plainVoice(speaker));
  };
  /** No line from a model, or one that broke a rule. A figure the phone worked out answers best, and after that the plain record. */
  const firstFigure = () => {
    const s = l.sums[0], value = values.C1?.text; if (!s && !found.length && l.missing.length) return say('gap', { days: unknown() }, plainVoice(speaker)); if (!s || !value) return found.length ? record() : say('notTold', {}, plainVoice(speaker));
    const unseen = l.missing.length ? ` ${say('gapToo', { days: unknown() }, plainVoice(speaker))}` : '', covers = mask.show(putIn(hidden('C1', s.covers, true, s.theirs)[0].replace(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (?=\{C1)/g, ''), values)).text; return say('firstFigure', { value, covers: cap(covers.replace(/[.]$/, '')) }, speaker) + unseen;
  };
  const lost = mask.mourned || grief(`${said} ${found.map((f) => f.text).join(' ')}`), gentle = lost || tender(`${said} ${found.map((f) => f.text).join(' ')} ${l.sums.map((s) => s.covers).join(' ')}`), speaker = gentle ? plainVoice(v) : v, all = [...found.map((f) => f.id)];
  // Nothing but events of the calendar: the device answers from its own records, and nobody else is asked.
  if (found.length && found.every((f) => f.theirs) && l.sums.every((s) => s.theirs)) {
    const sorted = [...found].sort((a, b) => (`${a.at} ${a.text}` < `${b.at} ${b.text}` ? -1 : 1)).slice(0, 6), days = [...new Set(sorted.map((f) => f.at.slice(0, 10) as Day))];
    return { line: l.sums.length ? firstFigure() : days.map((d) => say('plainRecord', { day: cap(moment(d, today, { ...o, exact: true }).text), text: sorted.filter((f) => f.at.slice(0, 10) === d).map((f) => tame(one(f.text, 120))).join('; ') }, plainVoice(speaker))).join('. '), show: all, none: false };
  }
  const r = await send('recall', { question: asks(mask.hide(said), mask), found: lines(rows, 6000), sums: lines(sums, 1200), missing: lines(missing, 400), lang: 'English', mood: mood(gentle, lost) },
    [...found.map((f, row) => ({ field: 'found', row, of: [f.id] })), ...l.sums.map((s, row) => ({ field: 'sums', row, of: s.of ?? [] }))]);
  const below = { line: firstFigure(), show: all, none: !l.sums.length && !found.length }; if (!r.ok) return { ...below, why: r.why };
  const got = r.out as { line?: unknown; show?: unknown; enough?: unknown; tongue?: unknown }, tongue = typeof got?.tongue === 'string' ? got.tongue.slice(0, 30) : '', written = (typeof got?.line === 'string' ? got.line.trim() : '').replace(/\bI have nothing (?:from|for|on|about) (?=\{M\d+\})/g, 'I know nothing about '), put = mask.show(written), shown = { ...put, text: readable(put.text) };
  const faults = [...(await checking()).lineFaults(written, Object.keys(values), quotes, [...quotes, ...hints, mask.hide(said), daysNamed(said, codeOf(tongue))]), ...shown.bad, ...(stale(written.replace(/["“][^"”]*["”]/g, '')) ? ['a day out of an old note'] : []), ...(LIKE_ZERO.test(written) ? ['a gap that sounds like zero'] : []), ...(callsTheirs(written, found, strings(got?.show)) ? ['calls the words of somebody else their own'] : []), ...(strays(shown.text) ? ['another language'] : []), ...wayOut(fill(shown.text, values, speaker), found.filter((f) => f.from !== 'record').map((f) => f.text).join(' | ')), ...readsOut(fill(shown.text, values, speaker), found.filter((f) => f.from === 'record').map((f) => f.text))]; if (faults.length) return { ...below, tongue, why: faults.join('; ') };
  return { tongue, line: fill(shown.text, values, speaker), show: strings(got.show).flatMap((id) => found[+id.slice(1) - 1] && id[0] === 'R' ? [found[+id.slice(1) - 1].id] : []), none: String(got.enough).toLowerCase() === 'no' };
}
