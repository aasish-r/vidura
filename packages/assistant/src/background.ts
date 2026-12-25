// Jobs nobody waits for. Each builds a masked request, asks, and checks the answer. Null means "nothing usable", and the caller goes on without it.
import { amountsIn, parseAmount } from './amounts.ts';
import type { Money } from './acts.ts';
import type { Hands } from './hands.ts';
import { type Input, type JobName, written } from './jobs.ts';
import { leaks, Mask, sealed } from './mask.ts';
import { neverSent } from './guard.ts';
import { lines } from './tender.ts';

/** Through the last gate, then to the relay. */
export async function ask<J extends JobName>(h: Hands, job: J, input: Input<J>): Promise<unknown> {
  if (leaks(written(job, input), h.me).length || neverSent(written(job, input))) return null;
  const r = await h.send(job, input); return r.ok ? r.out : null;
}
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.replace(/\p{Cc}/gu, ' ').trim().slice(0, max) : '');
const flat = (s: string) => s.toLowerCase().replace(/[\s,]+/g, '');

export interface Paper { is: 'paid' | 'received' | 'returned' | 'due'; shop: string; money: Money; date: string; ends: string; what: string }
/** The last four of the card or account, as banks print them: "XX8765", "**1234", "ending 4321". Read here, because they never leave. */
export const lastDigits = (paper: string): string => paper.match(/(?:[x*•]{2,}[ -]?|\bending(?: in| with)?\s+|\b(?:a\/c|acct?|account|card)\.? ?(?:no\.?|number)[ :]*)(\d{4})(?!\d)/i)?.[1] ?? '';
/** A money entry out of one mail or receipt that no pattern could read. Its writer is a stranger, so every field must stand in the paper, and nothing here can do anything but be shown. */
export async function readPaper(text: string, h: Hands): Promise<Paper | null> {
  if (sealed(text, true).length) return null;
  const mask = new Mask(h.me), hidden = mask.hide(text.replace(/<\/?paper>/gi, ' '), false).slice(0, 8000), o = await ask(h, 'read_paper', { paper: hidden }) as Record<string, unknown> | null; if (!o) return null;
  // Every field is compared with the paper as it was printed, after the stand-ins are back.
  const printed = (k: string) => { const t = mask.show(str(o[k], 80)); return !t.bad.length && flat(text).includes(flat(t.text)) ? t.text : ''; };
  const is = str(o.is, 10).toLowerCase(), date = printed('date'), money = parseAmount(printed('amount'), h.me.currency);
  if (!['paid', 'received', 'returned', 'due'].includes(is) || !date || !money || !amountsIn(text, h.me.currency).some((a) => a.minor === money.minor)) return null;
  return { is: is as Paper['is'], shop: printed('shop'), money, date, ends: lastDigits(text), what: printed('what') };
}

/** Which of their own kinds an entry belongs to. Null: ask, or leave it unsorted. */
export async function fileEntry(e: { shop: string; size: string; before: string[] }, kinds: { id: string; name: string }[], h: Hands): Promise<string | null> {
  const mask = new Mask(h.me), hide = (s: string) => mask.hide(s.replace(/\s+/g, ' '), false).slice(0, 80), few = kinds.slice(0, 40);
  const o = await ask(h, 'file_entry', { shop: hide(e.shop), size: e.size.slice(0, 20), before: lines(e.before.map(hide), 400), kinds: lines(few.map((k, i) => `K${i + 1} ${hide(k.name)}`), 1000) }) as { pick?: unknown } | null;
  const pick = str(o?.pick, 4); return /^K\d+$/.test(pick) ? few[+pick.slice(1) - 1]?.id ?? null : null;
}
