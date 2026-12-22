// The two places where a model's words reach the page: a choice, and a question about the past.
// It sees ids where figures are. The phone fills them in, and falls back to a fixed sentence when a line breaks a rule.
import type { Fact } from '@vidura/core';
import type { Found, Hands, Looked, Reply, Weighed } from './hands.ts';
import { lineFaults } from './check.ts';
import { count, fillAddress, say, type Voice } from './lines.ts';
import { cap, inSentence, plainVoice } from './confirm.ts';
import { type Mask, STAND_IN } from './mask.ts';
import { DATE, dayIn, filled, gap, length, moment, PARTED, plain, putIn, type Said, SPAN } from './moments.ts';
import { named } from './tongues.ts';
import type { Input, JobName } from './jobs.ts';

export type Send = <J extends JobName>(job: J, input: Input<J>) => Promise<Reply>;
/** Health, a debt, a loss, a bad day. No address then, and fewer words. */
const TENDER = /\b(headaches?|migraines?|pain|weight|sugar|bp|blood|tablets?|medicines?|fever|doctor|hospital|clinic|surgery|operation|therap\w+|ill|sick|cancer|pregnan\w+|miscarriage|period|cycle|cramps?|sad|anxious|anxiety|panic|cry|cried|crying|worried|worry|stress\w*|lonely|burnt out|died|death|funeral|divorce|breakup|laid off|lost my job|debts?|loans?|owe|owed|owes|overdue|overdraft|bounced|broke|dawa\w*|dard|bukhar|bimaa?r|tabiyat|aspatal|pareshan|tension|udhaar|karz\w*|chinta)\b/i, SLEEP = /\b(sleep|slept|neend|soya|soyi|so jau)\b/i;
/** The same, for the languages that code only knows a few words of. */
const TENDER_TOO = /(?<!\p{L})(fiebre|febre|dolor|dores|doença|enferm\p{L}+|doente|médic[oa]|hospital|murió|morreu|muerte|morte|funeral|velorio|velório|entierro|enterro|triste|deuda|dívida|fièvre|douleur|malade|mort|obsèques|enterrement|dette|fieber|schmerz\p{L}*|krank\p{L}*|gestorben|beerdigung|schulden|homa|mgonjwa|mazishi|msiba|deni|sakit|demam|meninggal|utang|hutang|lagnat|namatay)(?!\p{L})/iu;
export const tender = (text: string): boolean => TENDER.test(text) || SLEEP.test(text) || TENDER_TOO.test(text);
/** Somebody has died. The line then speaks of them and of the family before it speaks of money, and never of the records. */
const GRIEF = /(?<!\p{L})(funerals?|burials?|burying|cremat\p{L}+|last rites|memorial|condolence\p{L}*|passed away|died|death anniversary|(?:my|his|her|our) late|widow\p{L}*|mourning|grie\p{L}+|antim|terahvi|shraddh?|guzar gay[aei]|velorio|velório|entierro|enterro|murió|morreu|obsèques|beerdigung|gestorben|mazishi|msiba|meninggal|namatay)(?!\p{L})/iu;
export const grief = (text: string): boolean => GRIEF.test(text);
const mood = (gentle: boolean, lost: boolean) => (lost ? 'grief' : gentle ? 'gentle' : '');
const one = (s: string, max: number) => s.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ').slice(0, max);
/** Whole lines only: a line cut in the middle could change what it says. */
export const lines = (rows: string[], max: number): string => { let out = ''; for (const r of rows) { const next = out ? `${out}\n${r}` : r; if (next.length > max) break; out = next; } return out; };
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
const LANG = (v: Voice) => (v.lang === 'hi' ? 'Hinglish' : (v.other && named(v.other).slice(0, 20)) || SAME), SAME = 'as in the question';
/** The language that code writes a value in: theirs in a line of the model's, and one of Vidura's two in a fixed line. */
const spoken = (v: Voice) => v.other ?? v.lang;

// ---- A choice

type Near = Pick<Hands, 'f' | 'me'>;
const shownAs = (f: Fact, h: Near, lang: string | undefined): Said | undefined => {
  if (!f.value) return undefined;
  if ('n' in f.value) return plain(f.value.unit === 'min' ? length(f.value.n, lang, h.me.country) : h.f.money(f.value.n, f.value.unit));
  return moment(f.value.at, h.me.today, { lang, country: h.me.country });
};
/** What the model is told a value is. A day comes with its words, so that the sentence can be built around them. */
const sort = (f: Fact, said: Said | undefined) => (!f.value ? '' : 'n' in f.value ? (f.value.unit === 'min' ? 'a length of time' : 'an amount of money') : `a day, "${said?.text}"`);
/** The name of the thing in a fact, out of core's wording for its kind. A test runs core's own facts through this. */
const thingOf = (f: Fact) => f.text.replace(/^\{F\d+\} (?:from|less for) /, '').replace(/(, moved to \{F\d+\}|, this time| would be late| is at the same hour| has no day again| is shorter(?: by \{F\d+\})?)$/, '');

/** The line when no model writes one: both ways stay open, and the first cost is named. */
export function fixedLine(w: Weighed, h: Near, v: Voice): string {
  const yes = w.facts.filter((f) => f.side === 'yes'), of = (k: Fact['kind']) => yes.find((f) => f.kind === k), val = (f: Fact) => shownAs(f, h, v.lang)?.text ?? '', bare = plainVoice(v);
  const dry = of('below'); if (dry) return say('runsDry', { amount: val(dry) }, bare);
  if (!w.ways.length) { const c = of('clash'), l = of('late'); return c ? say('clash', { thing: cap(inSentence(thingOf(c))) }, v) : l ? say('wouldBeLate', { thing: inSentence(thingOf(l)) }, v) : say('noPlaceFound', {}, v); }
  const moves = w.ways[0].moves.flatMap((id) => yes.filter((f) => f.id === id)), moved = moves.find((f) => f.kind === 'moved'), sleep = of('sleep'), fund = of('fund');
  if (sleep) return say('costsSleep', { amount: val(sleep) }, bare);
  if (moved && moves.length === 2) return say('fitsIfTwo', { thing: inSentence(thingOf(moved)), day: val(moved) }, v);
  if (moved) return moves.length > 1 ? say('fitsIfMany', { thing: inSentence(thingOf(moved)), day: val(moved), n: count(moves.length - 1, v.lang).toLowerCase() }, v) : say('fitsIf', { thing: inSentence(thingOf(moved)), day: val(moved) }, v).replace(/\b((?:aaj|kal)(?: \w+)?) ko /, '$1 ');
  if (moves[0]) return say('fitsSkip', { thing: inSentence(thingOf(moves[0])) }, v);
  if (fund) return say('fitsMoney', { amount: val(fund), thing: thingOf(fund) }, v);
  return yes.length || w.facts.length ? say('futuresOnly', {}, v) : say('fitsFree', {}, v);
}

export interface Weighing { line: string; lead: string; yes: string[]; no: string[]; quote: boolean; why?: string }
export async function weigh(said: string, w: Weighed, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Weighing> {
  // All of it once before any of it is used, so that a name that is hidden in one line is hidden in every line, even where it is typed in small letters.
  for (const t of [said, ...w.facts.map((f) => f.text), w.earlier?.text ?? '', ...h.me.rules]) mask.hide(t);
  const side = (s: Fact['side']) => w.facts.filter((f) => f.side === s).map((f) => f.id), first = { line: fixedLine(w, h, v), lead: w.ways[0]?.id ?? '', yes: side('yes'), no: side('no'), quote: false };
  const asking = mask.hide(said), lost = mask.mourned || grief(`${said} ${w.facts.map((f) => f.text).join(' ')}`), lang = spoken(v);
  const gentle = lost || w.tender || tender(said) || w.facts.some((f) => f.kind === 'below' || TENDER.test(f.text)), speaker = gentle ? plainVoice(v) : v; first.line = gentle ? fixedLine(w, h, speaker) : first.line;
  // "The watch", when they asked about the watch, gives the line nothing to say. Any other word in the fact is worth hearing.
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], asked = new Set([...words(asking), 'the', 'a', 'an', 'your', 'it']), itself = (f: Fact) => f.kind === 'without' && words(mask.hide(f.text)).every((x) => asked.has(x));
  const values = Object.fromEntries(w.facts.flatMap((f) => { const x = shownAs(f, h, lang); return x ? [[f.id, x]] : []; })), told = w.facts.map((f) => `${mask.hide(f.text)}${f.value ? ` ({${f.id}} is ${sort(f, values[f.id])})` : ''}`);
  const r = await send('weigh', {
    choice: one(asking, 400), facts: lines(w.facts.map((f, i) => one(`${f.id} ${f.side}, ${f.kind}: ${told[i]}${itself(f) ? ' (the thing itself)' : ''}`, 300)), 2400),
    ways: lines(w.ways.map((x) => `${x.id} ${x.moves.length ? `changes ${x.moves.join(', ')}` : 'changes nothing'}`), 600),
    ...(w.earlier ? { earlier: `S1 "${one(mask.hide(w.earlier.text), 280)}"` } : {}), ...(h.me.rules.length ? { rules: lines(h.me.rules.map((x) => one(mask.hide(x), 200)), 600) } : {}), lang: LANG(v), mood: mood(gentle, lost),
  });
  if (!r.ok) return { ...first, why: r.why };
  const o = r.out as { lead?: unknown; costs_yes?: unknown; costs_no?: unknown; quote?: unknown; line?: unknown }, ids = w.facts.filter((f) => f.value).map((f) => f.id), written = typeof o?.line === 'string' ? o.line.trim() : '';
  // The figures are drawn whatever the model chose: what it left out follows what it put first.
  const order = (x: unknown, all: string[]) => { const top = strings(x).filter((id) => all.includes(id)); return [...new Set([...top, ...all])]; };
  const shown = mask.show(written), faults = [...lineFaults(written, ids, w.earlier ? [mask.hide(w.earlier.text)] : [], [...told, asking, ...h.me.rules.map((x) => mask.hide(x))], lang), ...shown.bad];
  if (!w.ways.length && /\bfits?\b/i.test(written.replace(/\b(not|nothing|never|cannot|no|nahi|nahin)\b[^.]{0,30}?\bfits?\b|\bfit nah\w+/gi, ''))) faults.push('says it fits');
  return {
    line: faults.length ? first.line : fill(shown.text, values, speaker, lang), lead: w.ways.some((x) => x.id === o.lead) ? String(o.lead) : first.lead, yes: order(o.costs_yes, first.yes), no: order(o.costs_no, first.no),
    quote: Boolean(w.earlier) && o.quote === 'S1', ...(faults.length ? { why: faults.join('; ') } : {}),
  };
}
const fill = (line: string, values: Record<string, Said>, v: Voice, lang?: string) => fillAddress(putIn(line, values, lang), v.address).replace(/^(["“]?)(\p{Ll})/u, (_, q, c) => q + c.toUpperCase());

// ---- A question about the past

/** Every figure in a line of theirs goes behind an id, so that no figure can come back changed: "{R2a}". */
const FIGURE = /(?<![\p{L}\p{N}])(?:₹|rs\.? ?|€|£|\$|ksh ?|r\$ ?)?\d(?:[\d,]*\d)?(?:[.:/]\d+)*(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand|million|%|am|pm|kg|km|rupees|euros?|pounds?)\b)?/giu;
/** They asked when, so the day itself is the answer. In any language but English and Hindi a day always keeps its number, so those need no words here. */
const WHEN = /\b(when|what (date|day)|which (date|day)|how long (ago|since|has it been)|last time|kab|kis (din|tareekh|date)|kitne din|pichhli baar)\b|(?<!\p{L}\p{M}*)(कब|किस दिन)/iu;
/** "Nothing for July" says zero, and about money it is false. A gap is something not known. */
const LIKE_ZERO = /(?<!\p{L})(?:nothing(?! about| you | here )|none|zero|nil|no (?:entries|spending|money)|nada|nichts|rien|kuch nahi|kuch nahin)(?!\p{L})[^.]*\{M\d|\{M\d+\}[^.]*(?<!\p{L})(?:nothing(?! about| you | here )|zero|nil|kuch nahi|kuch nahin)(?!\p{L})/iu;
export interface Recalled { line: string; show: string[]; none: boolean; why?: string }
const YOU_SAID = /\b(you|you'd|you've|you had|you have) (said|told|wrote|mentioned|noted|asked)\b|\b(your|in your) (own )?words\b|\baapne (kaha|bataya|likha|bola)\b/i;
/** "You said" about rows that somebody else wrote. Of the rows it names, or of all where it names none, one must be the person's own. */
function callsTheirs(line: string, found: Found[], show: string[]): boolean {
  if (!YOU_SAID.test(line)) return false; const named = [...show, ...(line.match(/R\d+/g) ?? [])].flatMap((id) => (id[0] === 'R' && found[parseInt(id.slice(1), 10) - 1]) || []), rows = named.length ? named : found; return rows.length > 0 && rows.every((f) => f.by);
}
export async function recall(said: string, l: Looked, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Recalled> {
  for (const t of [said, ...l.found.flatMap((f) => (f.by ? [f.text, f.by] : [f.text])), ...l.sums.map((s) => s.covers)]) mask.hide(one(t, 400));        // see `weigh`
  const lang = spoken(v), values: Record<string, Said> = {}, quotes: string[] = [], hints: string[] = [], found = l.found.slice(-30), today = h.me.today, o = { lang, country: h.me.country, exact: WHEN.test(said) };
  /** What the model is told that a value is. `of`: a word that code could not put into the language of the answer. */
  const told = (s: Said, k: string) => (s.of ? `"${s.text}" and then "${s.of}", in the language of the answer: write {${k}} and your word for it` : `"${s.text}"`);
  /** `ours`: a program wrote this text, so a date in it may be said the short way. Their own words stay as they said them. */
  const hidden = (id: string, text: string, ours: boolean): [string, string] => {
    let n = 0, hint = ''; const out = mask.hide(one(text, 400)).replace(new RegExp(`${STAND_IN}|${SPAN}|${PARTED}|\\b${DATE}|${FIGURE.source}`, 'giu'), (m) => {
      if (/^[A-Z]+\d+$/.test(m) && !m.startsWith('AMOUNT')) return m; if (n >= 26) return 'a figure';
      const k = `${id}${String.fromCharCode(97 + n++)}`, was = mask.show(m.trim()).text, day = dayIn(was, today), long = !day && new RegExp(`^(?:${SPAN}|${PARTED})$`, 'iu').test(was); values[k] = ours && (day || long) ? filled(was, today, o) : plain(was);
      if (day) hint += ` [{${k}} is "${values[k].text}", ${day > today ? 'still ahead' : day < today ? 'gone by' : 'today'}]`; else if (long) hint += ` [{${k}} is ${told(values[k], k)}]`; return `{${k}}${m.endsWith(' ') ? ' ' : ''}`;
    }); return [out, hint];
  };
  const rows = found.map((r, i) => { const id = `R${i + 1}`, [text, hint] = hidden(id, r.text, r.from === 'record'); values[id] = moment(r.at.slice(0, 10), today, o); quotes.push(text); hints.push(hint, values[id].text); return `${id} ${r.from}${r.by ? `, not their words, ${mask.hide(one(r.by, 60))}` : ''} on {${id}} ("${values[id].text}"): ${text}${hint}`; });
  const sums = l.sums.map((s, i) => { const id = `C${i + 1}`, [covers, hint] = hidden(id, s.covers, true), small = s.kind === 'a count' && /^\d{1,2}$/.test(s.value) && +s.value > 0 && +s.value < 13; values[id] = small ? plain(count(+s.value, lang).toLowerCase()) : filled(s.value, today, o); const row = `${id} ${s.kind}${s.kind === 'a day' || values[id].of ? ` (${told(values[id], id)})` : ''}: ${covers}${hint}`; hints.push(row); return row; });
  const missing = l.missing.map((m, i) => { const x = gap(m, today, o); values[`M${i + 1}`] = x; const row = `M${i + 1} ${told(x, `M${i + 1}`)}: not seen`; hints.push(row); return row; });
  /** No line from a model, or one that broke a rule. The first figure the phone worked out still answers more than "This is what I have." */
  const firstFigure = () => {
    const s = l.sums[0], value = values.C1?.text; if (!s && !found.length && l.missing.length) return say('gap', { days: [...new Set(l.missing.map((_, i) => values[`M${i + 1}`].text))].join(', ') }, plainVoice(speaker)); if (!s || !value) return say('foundBelow', {}, v.other ? { ...speaker, lang: 'en' } : speaker);
    const unseen = l.missing.length ? ` ${say('gapToo', { days: [...new Set(l.missing.map((_, i) => values[`M${i + 1}`].text))].join(', ') }, plainVoice(speaker))}` : '', covers = mask.show(putIn(hidden('C1', s.covers, true)[0], values)).text; return v.other || v.lang === 'hi' ? say('figureAlone', { value }, speaker) + (v.other ? '' : unseen) : say('firstFigure', { value, covers: cap(covers.replace(/[.]$/, '')) }, speaker) + unseen;
  };
  const lost = mask.mourned || grief(`${said} ${found.map((f) => f.text).join(' ')}`), gentle = lost || tender(`${said} ${found.map((f) => f.text).join(' ')} ${l.sums.map((s) => s.covers).join(' ')}`), speaker = gentle ? plainVoice(v) : v, all = [...found.map((f) => f.id)];
  const r = await send('recall', { question: one(mask.hide(said), 400), found: lines(rows, 6000), sums: lines(sums, 1200), missing: lines(missing, 400), lang: LANG(v), mood: mood(gentle, lost) });
  const below = { line: firstFigure(), show: all, none: !l.sums.length && !found.length }; if (!r.ok) return { ...below, why: r.why };
  const got = r.out as { line?: unknown; show?: unknown; enough?: unknown }, written = typeof got?.line === 'string' ? got.line.trim() : '', shown = mask.show(written);
  const faults = [...lineFaults(written, Object.keys(values), quotes, [...quotes, ...hints, mask.hide(said)], lang), ...shown.bad, ...(LIKE_ZERO.test(written) ? ['a gap that sounds like zero'] : []), ...(callsTheirs(written, found, strings(got?.show)) ? ['calls the words of somebody else their own'] : [])]; if (faults.length) return { ...below, why: faults.join('; ') };
  return { line: fill(shown.text, values, speaker, lang), show: strings(got.show).flatMap((id) => found[+id.slice(1) - 1] && id[0] === 'R' ? [found[+id.slice(1) - 1].id] : []), none: String(got.enough).toLowerCase() === 'no' };
}
