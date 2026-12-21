// The two places where a model's words reach the page: a choice, and a question about the past.
// It sees ids where figures are. The phone fills them in, and falls back to a fixed sentence when a line breaks a rule.
import type { Fact } from '@vidura/core';
import type { Hands, Looked, Reply, Weighed } from './hands.ts';
import { lineFaults } from './check.ts';
import { count, fillAddress, say, type Voice } from './lines.ts';
import { cap, plainVoice } from './confirm.ts';
import type { Mask } from './mask.ts';
import type { Input, JobName } from './jobs.ts';

export type Send = <J extends JobName>(job: J, input: Input<J>) => Promise<Reply>;
const TENDER = /\b(sleep|slept|headache|migraine|pain|weight|sugar|bp|blood|tablet|medicine|fever|doctor|hospital|period|cycle|cramps?|sad|anxious|panic|cry|died|death|funeral|debt|loan|overdue|broke|dawa\w*|neend|dard|bukhar|udhaar|karz)\b/i;
export const tender = (text: string): boolean => TENDER.test(text);
const one = (s: string, max: number) => s.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ').slice(0, max);
/** Whole lines only: a line cut in the middle could change what it says. */
export const lines = (rows: string[], max: number): string => { let out = ''; for (const r of rows) { const next = out ? `${out}\n${r}` : r; if (next.length > max) break; out = next; } return out; };
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
const LANG = (v: Voice) => (v.lang === 'hi' ? 'Hinglish' : 'the language of the question');

// ---- A choice

const shownAs = (f: Fact, h: Pick<Hands, 'f' | 'me'>, v: Voice): string | undefined => {
  if (!f.value) return undefined;
  if ('n' in f.value) return f.value.unit === 'min' ? h.f.minutes(f.value.n) : h.f.money(f.value.n, f.value.unit);
  const at = f.value.at, day = h.f.day(at.slice(0, 10), { from: h.me.today }); return at.length > 10 ? `${day}${v.lang === 'hi' ? ', ' : ' at '}${h.f.clock(at)}` : day;
};
const sort = (f: Fact) => (!f.value ? '' : 'n' in f.value ? (f.value.unit === 'min' ? 'a length of time' : 'an amount of money') : 'a day');
/** The name of the thing in a fact, out of core's wording for its kind. A test runs core's own facts through this. */
const thingOf = (f: Fact) => f.text.replace(/^\{F\d+\} from /, '').replace(/(, moved to \{F\d+\}|, this time| would be late| is at the same hour| has no day again| is shorter)$/, '');

/** The line when no model writes one: both ways stay open, and the first cost is named. */
export function fixedLine(w: Weighed, h: Pick<Hands, 'f' | 'me'>, v: Voice): string {
  const yes = w.facts.filter((f) => f.side === 'yes'), of = (k: Fact['kind']) => yes.find((f) => f.kind === k), val = (f: Fact) => shownAs(f, h, v) ?? '', bare = plainVoice(v);
  const dry = of('below'); if (dry) return say('runsDry', { amount: val(dry) }, bare);
  if (!w.ways.length) { const c = of('clash'), l = of('late'); return c ? say('clash', { thing: cap(thingOf(c)) }, v) : l ? say('wouldBeLate', { thing: thingOf(l) }, v) : say('noPlaceFound', {}, v); }
  const moves = w.ways[0].moves.flatMap((id) => yes.filter((f) => f.id === id)), moved = moves.find((f) => f.kind === 'moved'), sleep = of('sleep'), fund = of('fund');
  if (sleep) return say('costsSleep', { amount: val(sleep) }, bare);
  if (moved) return moves.length > 1 ? say('fitsIfMany', { thing: thingOf(moved), day: val(moved), n: count(moves.length - 1, v.lang).toLowerCase() }, v) : say('fitsIf', { thing: thingOf(moved), day: val(moved) }, v);
  if (moves[0]) return say('fitsSkip', { thing: thingOf(moves[0]) }, v);
  if (fund) return say('fitsMoney', { amount: val(fund), thing: thingOf(fund) }, v);
  return yes.length || w.facts.length ? say('futuresOnly', {}, v) : say('fitsFree', {}, v);
}

export interface Weighing { line: string; lead: string; yes: string[]; no: string[]; quote: boolean; why?: string }
export async function weigh(said: string, w: Weighed, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Weighing> {
  const side = (s: Fact['side']) => w.facts.filter((f) => f.side === s).map((f) => f.id), first = { line: fixedLine(w, h, v), lead: w.ways[0]?.id ?? '', yes: side('yes'), no: side('no'), quote: false };
  const gentle = w.tender || tender(said) || w.facts.some((f) => f.kind === 'below'), speaker = gentle ? plainVoice(v) : v; first.line = gentle ? fixedLine(w, h, speaker) : first.line;
  const r = await send('weigh', {
    choice: one(mask.hide(said), 400), facts: lines(w.facts.map((f) => one(`${f.id} ${f.side}, ${f.kind}: ${mask.hide(f.text)}${f.value ? ` (${f.id} is ${sort(f)})` : ''}`, 300)), 2400),
    ways: lines(w.ways.map((x) => `${x.id} ${x.moves.length ? `changes ${x.moves.join(', ')}` : 'changes nothing'}`), 600),
    ...(w.earlier ? { earlier: `S1 "${one(mask.hide(w.earlier.text), 280)}"` } : {}), ...(h.me.rules.length ? { rules: lines(h.me.rules.map((x) => one(mask.hide(x), 200)), 600) } : {}), lang: LANG(v), mood: gentle ? 'gentle' : '',
  });
  if (!r.ok) return { ...first, why: r.why };
  const o = r.out as { lead?: unknown; costs_yes?: unknown; costs_no?: unknown; quote?: unknown; line?: unknown }, ids = w.facts.filter((f) => f.value).map((f) => f.id), written = typeof o?.line === 'string' ? o.line.trim() : '';
  // The figures are drawn whatever the model chose: what it left out follows what it put first.
  const order = (x: unknown, all: string[]) => { const top = strings(x).filter((id) => all.includes(id)); return [...new Set([...top, ...all])]; };
  const shown = mask.show(written), faults = [...lineFaults(written, ids, w.earlier ? [mask.hide(w.earlier.text)] : [], w.facts.map((f) => mask.hide(f.text))), ...shown.bad]; if (!w.ways.length && /\b(it|that|this) fits\b/i.test(written)) faults.push('says it fits');
  const values = Object.fromEntries(w.facts.map((f) => [f.id, shownAs(f, h, v) ?? '']));
  return {
    line: faults.length ? first.line : fill(shown.text, values, speaker), lead: w.ways.some((x) => x.id === o.lead) ? String(o.lead) : first.lead, yes: order(o.costs_yes, first.yes), no: order(o.costs_no, first.no),
    quote: Boolean(w.earlier) && o.quote === 'S1', ...(faults.length ? { why: faults.join('; ') } : {}),
  };
}
const fill = (line: string, values: Record<string, string>, v: Voice) => cap(fillAddress(line.replace(/\{([A-Z]\d+[a-z]?)\}/g, (_, id) => values[id] ?? ''), v.address));

// ---- A question about the past

/** Every figure in a line of theirs goes behind an id, so that no figure can come back changed: "{R2a}". */
const FIGURE = /(?<![\p{L}\p{N}])(?:₹|rs\.? ?|€|£|\$|ksh ?|r\$ ?)?\d[\d,]*(?:[.:/]\d+)*(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand|million|%|am|pm|kg|km|rupees|euros?|pounds?)\b)?/giu;
const STAND_IN = '\\b(?:[PN]|PLACE|LINK|EMAIL|UPI|IFSC|VEHICLE|PHONE|REF|ACCOUNT|BIRTH|ADDRESS)\\d+\\b';
export interface Recalled { line: string; show: string[]; none: boolean; why?: string }
export async function recall(said: string, l: Looked, h: Hands, mask: Mask, send: Send, v: Voice): Promise<Recalled> {
  const values: Record<string, string> = {}, quotes: string[] = [], found = l.found.slice(-30);
  const hidden = (id: string, text: string) => {
    let n = 0; return mask.hide(one(text, 400)).replace(new RegExp(`${STAND_IN}|${FIGURE.source}`, 'giu'), (m) => { if (/^[A-Z]+\d+$/.test(m)) return m; if (n >= 26) return 'a figure'; const k = `${id}${String.fromCharCode(97 + n++)}`; values[k] = m.trim(); return `{${k}}${m.endsWith(' ') ? ' ' : ''}`; });
  };
  const rows = found.map((r, i) => { const id = `R${i + 1}`, text = hidden(id, r.text); values[id] = h.f.day(r.at, { from: h.me.today }); quotes.push(text); return `${id} ${r.from} on {${id}}: ${text}`; });
  const sums = l.sums.map((s, i) => { values[`C${i + 1}`] = s.value; return `C${i + 1} ${s.kind}: ${hidden(`C${i + 1}`, s.covers)}`; });
  const missing = l.missing.map((m, i) => { values[`M${i + 1}`] = m; return `M${i + 1} days or records with nothing in them`; });
  const gentle = tender(`${said} ${found.map((f) => f.text).join(' ')}`), speaker = gentle ? plainVoice(v) : v, all = [...found.map((f) => f.id)];
  const r = await send('recall', { question: one(mask.hide(said), 400), found: lines(rows, 6000), sums: lines(sums, 1200), missing: lines(missing, 400), lang: LANG(v), mood: gentle ? 'gentle' : '' });
  const plain = { line: say('foundBelow', {}, speaker), show: all, none: false }; if (!r.ok) return { ...plain, why: r.why };
  const o = r.out as { line?: unknown; show?: unknown; enough?: unknown }, written = typeof o?.line === 'string' ? o.line.trim() : '', shown = mask.show(written);
  const faults = [...lineFaults(written, Object.keys(values), quotes, quotes), ...shown.bad]; if (faults.length) return { ...plain, why: faults.join('; ') };
  return { line: fill(shown.text, values, speaker), show: strings(o.show).flatMap((id) => found[+id.slice(1) - 1] && id[0] === 'R' ? [found[+id.slice(1) - 1].id] : []), none: String(o.enough).toLowerCase() === 'no' };
}
