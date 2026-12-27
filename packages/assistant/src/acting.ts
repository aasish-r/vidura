// The form of what the one reader gives back (#192). Code checks the form and nothing else: a date is a date, an id exists, an hour is an hour. It never looks at the sentence.
import type { Clock, Day } from '@vidura/core';

export const DOES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'put_in', 'take_out', 'remember', 'avoid', 'forget', 'correct', 'undo', 'note', 'words',
  'med_set', 'med_stop', 'med_skip', 'med_taken', 'med_missed', 'med_doubt', 'choice', 'ask_records', 'ask_words', 'ask_known', 'plan_now', 'plan_day', 'plan_week', 'help', 'cannot', 'foreign', 'care'] as const;
export const KINDS = ['pay', 'book', 'message', 'medical', 'invest', 'law', 'forecast', 'watch', 'harm', 'secret', 'other'] as const, EVERY = ['day', 'week', 'month', 'year'] as const;
/** One act, as the model writes it. Whatever was not said is left out. */
export interface Done {
  do: (typeof DOES)[number]; what?: string; who?: string; sum?: string; currency?: string; n?: number; unit?: string; day?: Day; until?: Day; time?: Clock; end?: Clock;
  every?: (typeof EVERY)[number]; each?: number; on?: number[]; id?: string; name?: string; dose?: string; times?: Clock[]; whose?: string; needed?: boolean; remind?: number; kind?: (typeof KINDS)[number];
}
/** `hard`: a bad day, or something painful. Vidura says less then, and quotes nothing of it later. */
export interface Heard { acts: Done[]; sure: boolean; hard?: true; ask?: { text: string; options: string[] } }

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
  if (/^(?:spend|receive|lend|borrow|put_in|take_out)$/.test(a.do) && a.sum === undefined) return 'sum'; if (a.do === 'med_set' && !a.name && !a.id) return 'name'; if (a.do === 'cannot' && !a.kind) return 'kind'; if (a.do === 'avoid' && !a.what) return 'what'; if (a.remind !== undefined && !(Number.isInteger(a.remind) && a.remind > 0 && a.remind <= 20_160)) return 'remind';
  return a.day && a.until && a.until < a.day ? 'until' : undefined;
}
/** The answer of the model with every act whose form holds, and what did not. An act that is wrong is asked about, and is never bent into shape. */
export function heard(out: unknown, ids: Set<string>): { got: Heard; bad: { act: Done; field: string }[] } | undefined {
  const o = out as { acts?: unknown; sure?: unknown; ask?: unknown; options?: unknown } | null; if (!o || !Array.isArray(o.acts)) return undefined; const acts: Done[] = [], bad: { act: Done; field: string }[] = [];
  for (const x of o.acts as Done[]) { if (!x || typeof x !== 'object') return undefined; const a = Object.fromEntries(Object.entries(x).filter(([, v]) => v !== '' && v !== null && !(Array.isArray(v) && !v.length))) as unknown as Done, field = wrongForm(a, ids); if (field) bad.push({ act: a, field }); else acts.push(a); }
  return { got: { acts, sure: o.sure !== false, ...((o as { hard?: unknown }).hard === true ? { hard: true as const } : {}), ...(typeof o.ask === 'string' && o.ask ? { ask: { text: o.ask, options: Array.isArray(o.options) ? o.options.filter((x): x is string => typeof x === 'string').slice(0, 4) : [] } } : {}) }, bad };
}

/** One row of the card for a medicine, as H1 draws and files it. The same facts under the names of that form, and nothing worked out. */
export interface CardRow { do: 'medicine'; how: 'set' | 'change' | 'end' | 'pause' | 'taken' | 'left'; ref?: string; name?: string; dose?: string; who?: string; times?: Clock[]; on?: number[]; every?: string; from?: Day; until?: Day; turn?: string; count?: number; needed?: true; unsure?: true; ask?: string; unplaced?: string }
export function cardRow(a: Done, h: Pick<Heard, 'sure' | 'ask'>): CardRow | undefined {
  const how: CardRow['how'] | undefined = a.do === 'med_set' ? (a.id ? 'change' : 'set') : ({ med_stop: 'end', med_skip: 'pause', med_taken: 'taken', med_missed: 'left' } as Record<string, CardRow['how']>)[a.do]; if (!how) return undefined; const dose = how === 'taken' || how === 'left', one = a.every === undefined || a.every === 'day';
  return { do: 'medicine', how, ...(a.id ? { ref: a.id } : {}), ...(a.name ? { name: a.name } : {}), ...(a.dose ? { dose: a.dose } : {}), ...(a.whose ?? a.who ? { who: a.whose ?? a.who } : {}), ...(a.times && !dose ? { times: a.times } : {}), ...(a.on ? { on: a.on } : {}), ...(!one || (a.each ?? 1) > 1 ? { every: `each ${a.each ?? 1} ${a.every ?? 'day'}s` } : {}),
    ...(a.day && !dose ? { from: a.day } : {}), ...(a.until ? { until: a.until } : {}), ...(dose && a.day ? { turn: [a.day, a.time ?? a.times?.[0]].filter(Boolean).join('T') } : {}), ...(a.n !== undefined ? { count: a.n } : {}), ...(a.needed ? { needed: true as const } : {}), ...(h.sure ? {} : { unsure: true as const }), ...(h.ask ? { ask: h.ask.text } : {}), ...(a.what ? { unplaced: a.what } : {}) };
}
