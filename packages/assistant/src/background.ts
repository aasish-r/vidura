// Jobs nobody waits for. Each builds a masked request, asks, and checks the answer. Null means "nothing usable", and the caller goes on without it.
import { amountsIn, parseAmount } from './amounts.ts';
import type { Money } from './acts.ts';
import type { Hands } from './hands.ts';
import { type Input, type JobName, written } from './jobs.ts';
import { lineFaults } from './check.ts';
import { fillAddress } from './lines.ts';
import { leaks, Mask, sealed } from './mask.ts';
import { lines, tender } from './speak.ts';

/** Through the last gate, then to the relay. */
export async function ask<J extends JobName>(h: Hands, job: J, input: Input<J>): Promise<unknown> {
  if (leaks(written(job, input), h.me).length) return null;
  const r = await h.send(job, input); return r.ok ? r.out : null;
}
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.replace(/\p{Cc}/gu, ' ').trim().slice(0, max) : '');
const flat = (s: string) => s.toLowerCase().replace(/[\s,]+/g, '');

export interface Paper { is: 'paid' | 'received' | 'returned' | 'due'; shop: string; money: Money; date: string; ends: string; what: string }
/** A money entry out of one mail or receipt that no pattern could read. Its writer is a stranger, so every field must stand in the paper, and nothing here can do anything but be shown. */
export async function readPaper(text: string, h: Hands): Promise<Paper | null> {
  if (sealed(text).length) return null;
  const mask = new Mask(h.me), hidden = mask.hide(text.replace(/<\/?paper>/gi, ' '), false).slice(0, 8000), o = await ask(h, 'read_paper', { paper: hidden }) as Record<string, unknown> | null; if (!o) return null;
  const is = str(o.is, 10).toLowerCase(), amount = str(o.amount, 40), date = str(o.date, 40), has = (s: string) => flat(hidden).includes(flat(s)), money = parseAmount(amount, h.me.currency);
  if (!['paid', 'received', 'returned', 'due'].includes(is) || !money || !has(amount) || !date || !has(date)) return null;
  if (!amountsIn(hidden, h.me.currency).some((a) => a.minor === money.minor)) return null;
  const kept = (k: string) => { const s = str(o[k], 80); return s && has(s) ? mask.show(s).text : ''; }, printed = str(o.ends, 12), ends = has(printed) ? mask.show(printed).text.replace(/\D/g, '').slice(-4) : '';
  return { is: is as Paper['is'], shop: kept('shop'), money, date, ends, what: kept('what') };
}

/** Which of their own kinds an entry belongs to. Null: ask, or leave it unsorted. */
export async function fileEntry(e: { shop: string; size: string; before: string[] }, kinds: { id: string; name: string }[], h: Hands): Promise<string | null> {
  const mask = new Mask(h.me), hide = (s: string) => mask.hide(s.replace(/\s+/g, ' '), false).slice(0, 80), few = kinds.slice(0, 40);
  const o = await ask(h, 'file_entry', { shop: hide(e.shop), size: e.size.slice(0, 20), before: lines(e.before.map(hide), 400), kinds: lines(few.map((k, i) => `K${i + 1} ${hide(k.name)}`), 1000) }) as { pick?: unknown } | null;
  const pick = str(o?.pick, 4); return /^K\d+$/.test(pick) ? few[+pick.slice(1) - 1]?.id ?? null : null;
}

/** Facts worth keeping from a day of their own words. Each must quote a sentence they really said, and they are asked before it is kept. Words from mail or from other people never come here. */
export async function suggestKnown(words: string[], h: Hands): Promise<{ line: string; from: string }[]> {
  const mask = new Mask(h.me), said = words.filter((w) => !sealed(w).length).map((w) => mask.hide(w.replace(/\s+/g, ' '))), text = lines(said, 6000);
  const o = await ask(h, 'suggest_known', { words: text }) as { facts?: unknown } | null;
  return (Array.isArray(o?.facts) ? o.facts as Record<string, unknown>[] : []).slice(0, 3).flatMap((f) => { const line = str(f.line, 160), from = str(f.from, 400), shown = mask.show(line); return line && from && text.includes(from) && !shown.bad.length ? [{ line: shown.text, from: mask.show(from).text }] : []; });
}

const spoken = (line: string, values: Record<string, string>, address: string) => fillAddress(line.replace(/\{([A-Z]\d+)\}/g, (_, id) => values[id] ?? ''), address);
/** The night's one sentence. `counts`: what it is a figure or a name of, and the value ready to draw. Null: use the fixed one. */
export async function dayLine(counts: { of: string; value: string }[], h: Hands): Promise<string | null> {
  counts = counts.filter((c) => c.value !== '0');                                                                  // the model cannot see that a figure is nothing
  const values = Object.fromEntries(counts.map((c, i) => [`D${i + 1}`, c.value])), o = await ask(h, 'day_line', { counts: lines(counts.map((c, i) => `D${i + 1} ${c.of.slice(0, 100)}`), 800) }) as { line?: unknown } | null;
  const line = str(o?.line, 240); return line && !/\b(I|my|me)\b/.test(line) && !lineFaults(line, Object.keys(values)).length ? spoken(line, values, tender(counts.map((c) => c.of).join(' ')) ? '' : h.me.address) : null;
}

/** One step for one line. Core has judged the last step and knows which ones may follow; the model picks one of them and words it. */
export async function coachStep(c: { line: string; judged: string; history: { of: string; value: string }[]; steps: { text: string; size: string }[] }, h: Hands): Promise<{ step: number; line: string } | null> {
  const mask = new Mask(h.me), hide = (s: string, n: number) => mask.hide(s.replace(/\s+/g, ' ')).slice(0, n);
  const values = Object.fromEntries([...c.history.map((x, i) => [`H${i + 1}`, x.value]), ...c.steps.map((x, i) => [`S${i + 1}`, x.size])]);
  const o = await ask(h, 'coach_step', { line: hide(c.line, 200), judged: c.judged.slice(0, 200), history: lines(c.history.map((x, i) => `H${i + 1} ${hide(x.of, 120)}`), 1000), steps: lines(c.steps.map((x, i) => `S${i + 1} ${hide(x.text, 160)}`), 800) }) as { pick?: unknown; line?: unknown } | null;
  const at = +str(o?.pick, 3).slice(1) - 1, line = str(o?.line, 300), shown = mask.show(line);
  return c.steps[at] && line && !shown.bad.length && !lineFaults(line, Object.keys(values)).length ? { step: at, line: spoken(shown.text, values, h.me.address) } : null;
}
