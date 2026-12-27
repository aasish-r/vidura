// The form of what the one reader gives back (#192). Code checks the form and nothing else: a date is a date, an id exists, an hour is an hour. It never looks at the sentence.
import type { Clock, Day } from '@vidura/core';

export const DOES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'remember', 'forget', 'correct', 'undo', 'note', 'words',
  'med_set', 'med_stop', 'med_skip', 'med_taken', 'med_missed', 'med_doubt', 'choice', 'ask_records', 'ask_words', 'ask_known', 'plan_now', 'plan_day', 'plan_week', 'help', 'cannot', 'care'] as const;
export const KINDS = ['pay', 'book', 'message', 'medical', 'invest', 'law', 'forecast', 'watch', 'harm', 'secret', 'other'] as const, EVERY = ['day', 'week', 'month', 'year'] as const;
/** One act, as the model writes it. Whatever was not said is left out. */
export interface Done {
  do: (typeof DOES)[number]; what?: string; who?: string; sum?: string; currency?: string; n?: number; unit?: string; day?: Day; until?: Day; time?: Clock; end?: Clock;
  every?: (typeof EVERY)[number]; each?: number; on?: number[]; id?: string; name?: string; dose?: string; times?: Clock[]; whose?: string; kind?: (typeof KINDS)[number];
}
export interface Heard { acts: Done[]; sure: boolean; ask?: { text: string; options: string[] } }

const DAY = /^\d{4}-\d{2}-\d{2}$/, HOUR = /^(?:[01]\d|2[0-3]):[0-5]\d$/, SUM = /^[\d.+\-*/() ]{1,60}$/;
const isDay = (x: unknown): x is Day => typeof x === 'string' && DAY.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().slice(0, 10) === x, isHour = (x: unknown): x is Clock => typeof x === 'string' && HOUR.test(x);
/** "2*350", "840/2", "(1200+300)/3": digits, four signs and brackets, worked out here. Nothing else gets through, and nothing is evaluated as code. */
export function worked(sum: string): number | undefined {
  if (!SUM.test(sum)) return undefined; const t = sum.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? []; let i = 0;
  const one = (): number => { const x = t[i++]; if (x === '(') { const v = all(); if (t[i++] !== ')') throw new Error('bracket'); return v; } if (x === '-') return -one(); const v = Number(x); if (x === undefined || Number.isNaN(v)) throw new Error('number'); return v; };
  const part = (): number => { let v = one(); while (t[i] === '*' || t[i] === '/') { const op = t[i++], w = one(); v = op === '*' ? v * w : v / w; } return v; }, all = (): number => { let v = part(); while (t[i] === '+' || t[i] === '-') { const op = t[i++], w = part(); v = op === '+' ? v + w : v - w; } return v; };
  try { const v = all(); return i === t.length && Number.isFinite(v) && v > 0 ? v : undefined; } catch { return undefined; }
}
/** What is wrong with the form of one act, or nothing. `ids`: what is on record. */
export function wrongForm(a: Done, ids: Set<string>): string | undefined {
  if (!DOES.includes(a.do)) return 'do'; for (const k of ['day', 'until'] as const) if (a[k] !== undefined && !isDay(a[k])) return k; for (const k of ['time', 'end'] as const) if (a[k] !== undefined && !isHour(a[k])) return k;
  if (a.times && !(a.times.length && a.times.length <= 8 && a.times.every(isHour))) return 'times'; if (a.id !== undefined && !ids.has(a.id)) return 'id'; if (a.sum !== undefined && worked(a.sum) === undefined) return 'sum';
  if (a.on && !a.on.every((n) => Number.isInteger(n) && n >= 0 && n <= 31)) return 'on'; if (a.each !== undefined && !(Number.isInteger(a.each) && a.each >= 1 && a.each <= 366)) return 'each';
  if (/^(?:spend|receive|lend|borrow)$/.test(a.do) && a.sum === undefined) return 'sum'; if (a.do === 'med_set' && !a.name && !a.id) return 'name'; if (a.do === 'cannot' && !a.kind) return 'kind';
  return a.day && a.until && a.until < a.day ? 'until' : undefined;
}
/** The answer of the model with every act whose form holds, and what did not. An act that is wrong is asked about, and is never bent into shape. */
export function heard(out: unknown, ids: Set<string>): { got: Heard; bad: { act: Done; field: string }[] } | undefined {
  const o = out as { acts?: unknown; sure?: unknown; ask?: unknown; options?: unknown } | null; if (!o || !Array.isArray(o.acts)) return undefined; const acts: Done[] = [], bad: { act: Done; field: string }[] = [];
  for (const a of o.acts as Done[]) { if (!a || typeof a !== 'object') return undefined; const field = wrongForm(a, ids); if (field) bad.push({ act: a, field }); else acts.push(a); }
  return { got: { acts, sure: o.sure !== false, ...(typeof o.ask === 'string' && o.ask ? { ask: { text: o.ask, options: Array.isArray(o.options) ? o.options.filter((x): x is string => typeof x === 'string').slice(0, 4) : [] } } : {}) }, bad };
}
