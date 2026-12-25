// The sealed guess: what Vidura thinks a person will answer, fixed before the question is drawn and opened after they have chosen.
// Pure arithmetic over past answers. The engine stores what these functions return.
import type { Day } from '@vidura/core';
import { ask } from './background.ts';
import type { Hands } from './hands.ts';
import { Mask } from './mask.ts';
import { lines } from './tender.ts';

/** A kind is a question, what it is about, and a band of stake: "renewal · streaming · under 2000". Start narrow. */
export interface Asked { kind: string; day: Day; answer: string; guess?: string; checked?: true; undone?: true }   // checked: asked although trusted. undone: a choice made for them that they took back
export const kindOf = (question: string, about: string, band: string): string => [question, about, band].join(' · ');
const wide = (kind: string) => { const [q, , b] = kind.split(' · '); return `${q} · ${b}`; };

export const RULES = { block: 20, right: 19, like: 3, recent: 5, often: 20, longest: 91, misses: 2 };
const right = (a: Asked) => a.guess !== undefined && a.guess === a.answer && !a.undone;

/** The history a guess may draw on: this kind, or its wider family once every narrower kind in it has 5 answers and is right 4 times in 5. */
export function family(kind: string, all: Asked[]): Asked[] {
  const own = all.filter((a) => a.kind === kind); if (own.length >= RULES.like) return own;
  const kin = Map.groupBy(all.filter((a) => a.kind !== kind && wide(a.kind) === wide(kind)), (a) => a.kind);
  return kin.size && [...kin.values()].every((k) => { const g = k.filter((a) => a.guess !== undefined); return k.length >= 5 && g.length > 0 && g.filter(right).length / g.length >= 0.8; }) ? [...own, ...[...kin.values()].flat()].sort((a, b) => a.day.localeCompare(b.day)) : own;
}
/** The most common of the last five answers, or null when there are fewer than three. A tie goes to the latest. */
export function fromHabit(like: Asked[], options: string[]): string | null {
  const last = like.filter((a) => options.includes(a.answer)).slice(-RULES.recent); if (last.length < RULES.like) return null;
  const n = new Map<string, number>(); for (const a of last) n.set(a.answer, (n.get(a.answer) ?? 0) + 1);
  const most = Math.max(...n.values()); return last.findLast((a) => n.get(a.answer) === most)?.answer ?? null;
}
/** The guess, from habit or from the `guess` job. Null: none, and the question is asked without a seal. */
export async function guess(q: { text: string; kind: string; options: { key: string; label: string }[] }, all: Asked[], known: string[], h: Hands): Promise<string | null> {
  const like = family(q.kind, all), habit = fromHabit(like, q.options.map((o) => o.key)); if (habit !== null) return habit;
  const mask = new Mask(h.me), label = (key: string) => q.options.find((o) => o.key === key)?.label ?? key, clean = (s: string) => mask.hide(s.replace(/\s+/g, ' ')).slice(0, 180);
  const r = await ask(h, 'guess', { question: clean(q.text), answers: lines(q.options.map((o, i) => `A${i + 1} ${clean(o.label)}`), 400), like: lines(like.slice(-5).map((a) => `${a.kind}: ${clean(label(a.answer))}`), 1000), known: lines(known.slice(0, 2).map(clean), 400) });
  const pick = (r as { pick?: unknown } | null)?.pick; return typeof pick === 'string' && /^A\d$/.test(pick) ? q.options[+pick.slice(1) - 1]?.key ?? null : null;
}

export interface Seal { guess: string; salt: string; hash: string }
/** Fix a guess. Store the seal in the same change that draws the question: the hash proves later that the guess was not changed after the answer. */
export async function seal(question: string, answer: string, salt: string): Promise<Seal> { return { guess: answer, salt, hash: await digest(question, answer, salt) }; }
export const intact = async (question: string, s: Seal): Promise<boolean> => (await digest(question, s.guess, s.salt)) === s.hash;
async function digest(...parts: string[]): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(parts))))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type Verdict = { is: 'no'; toGo: number } | { is: 'offer'; right: number };
/** Judged once for each block of 20 sealed answers, and never in between. Looking after every answer would let a guesser that is right 80% of the time pass more than half the time. */
export function judge(sealed: Asked[]): Verdict {
  const n = sealed.length, block = sealed.slice(-RULES.block); if (!n || n % RULES.block) return { is: 'no', toGo: RULES.block - (n % RULES.block) };
  const r = block.filter(right).length; return r >= RULES.right ? { is: 'offer', right: r } : { is: 'no', toGo: RULES.block };
}
/** Health, anything shared, anything above their band and anything that cannot be taken back is always asked. */
export const mayOffer = (q: { health: boolean; shared: boolean; aboveBand: boolean; undoable: boolean }): boolean => !q.health && !q.shared && !q.aboveBand && q.undoable;
/** After permission: is this one of the few that are still asked? One in twenty, and at least once in three months. */
export const stillAsk = (since: Asked[], agreed: Day, today: Day): boolean => {
  const last = since.findLastIndex((a) => a.checked), from = last < 0 ? agreed : since[last].day; return since.length - 1 - last >= RULES.often - 1 || (Date.parse(today) - Date.parse(from)) / 864e5 >= RULES.longest;
};
/** Two misses in the last 20, from checks or from Undo, end the permission. */
export const lost = (since: Asked[]): boolean => since.slice(-RULES.block).filter((a) => a.undone || (a.checked && !right(a))).length >= RULES.misses;

