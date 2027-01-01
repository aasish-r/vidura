// The form of what the one reader gives back (#192). Code checks the form and nothing else: a date is a date, an id exists, an hour is an hour. It never looks at the sentence.
import { addDays, type Clock, type Day } from '@vidura/core';

export const DOES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'put_in', 'take_out', 'remember', 'avoid', 'forget', 'correct', 'undo', 'note', 'words',
  'med_set', 'med_stop', 'med_skip', 'med_taken', 'med_missed', 'med_doubt', 'choice', 'ask_records', 'ask_words', 'ask_known', 'plan_now', 'plan_day', 'plan_week', 'week_was', 'work_hours', 'app', 'focus', 'focus_end', 'focus_more', 'worked', 'help', 'cannot', 'foreign', 'care'] as const;
export const KINDS = ['pay', 'book', 'message', 'medical', 'invest', 'law', 'forecast', 'watch', 'harm', 'secret', 'other', 'takes', 'useful', 'none', 'cycle', 'work', 'spent', 'owed', 'dose', 'day', 'free', 'due', 'when', 'last', 'figure', 'open', 'medicines', 'stock', 'came', 'eat', 'skip', 'move', 'buy', 'go', 'share', 'apart', 'back'] as const, EVERY = ['day', 'week', 'month', 'year'] as const;
/** Of a dose, beside `done` and `drop`: it was missed, or it may have been taken, or only in part. They are not in the form that the AI fills yet (docs/decisions/255). */
export const OF_DOSE = ['missed', 'doubt'] as const;
/** What is to happen with others, beside the act: onto a list that is shared, told to them, one of them asked by name, taken on, given back, done, a copy of what is there, what is on the list, and what this person calls them. */
export const HOWS = ['put', 'tell', 'ask', 'take', 'give', 'done', 'copy', 'list', 'call'] as const;
/** `with`: whom, in the words of the sentence. `asks`: the one person who is asked. The model does not hear whether there is a group: which one it is, if any, the device finds (shelf-said.ts). */
export interface ToOthers { how: (typeof HOWS)[number]; with?: string; asks?: string; things?: string[] }
/** `app`: what an app of the phone is to them. */
const APP: readonly string[] = ['takes', 'useful', 'none'], CANNOT: readonly string[] = KINDS.slice(0, 11);
/** One act, as the model writes it. Whatever was not said is left out. */
export interface Done {
  /** Has to be filled for every act, so that no medicine is filed as an ordinary reminder. */
  medicine?: 'no' | 'yes' | 'unsure';
  do: (typeof DOES)[number]; what?: string; who?: string; sum?: string; currency?: string; n?: number; unit?: string; day?: Day; until?: Day; /** From this day on, for good. `day` is only that day. */ from?: Day; time?: Clock; end?: Clock;
  every?: (typeof EVERY)[number]; each?: number; on?: number[]; id?: string; name?: string; dose?: string; times?: Clock[]; whose?: string; needed?: boolean; remind?: number; kind?: (typeof KINDS)[number] | (typeof OF_DOSE)[number];
  shared?: ToOthers;
}
/** `answers`: this was the answer to what Vidura asked last, so that question is over. `hard`: a bad day, or something painful. Vidura says less then, and quotes nothing of it later. */
export interface Heard { acts: Done[]; sure: boolean; hard?: true; answers?: true; ask?: { text: string; options: string[] } }

const DAY = /^\d{4}-\d{2}-\d{2}$/, HOUR = /^(?:[01]\d|2[0-3]):[0-5]\d$/, SUM = /^[\d.+\-*/() ]{1,60}$/;
const isDay = (x: unknown): x is Day => typeof x === 'string' && DAY.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().slice(0, 10) === x, isHour = (x: unknown): x is Clock => typeof x === 'string' && HOUR.test(x);
/** "2*350", "840/2", "(1200+300)/3": digits, four signs and brackets, worked out here. Nothing else gets through, and nothing is evaluated as code. */
export function worked(raw: string): number | undefined {
  const sum = raw.replace(/(?<=\d),(?=\d)/g, '');   // a long sum that went under a sign comes back as it was typed
  if (!SUM.test(sum)) return undefined; const t = sum.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? []; let i = 0;
  const one = (): number => { const x = t[i++]; if (x === '(') { const v = all(); if (t[i++] !== ')') throw new Error('bracket'); return v; } if (x === '-') return -one(); const v = Number(x); if (x === undefined || Number.isNaN(v)) throw new Error('number'); return v; };
  const part = (): number => { let v = one(); while (t[i] === '*' || t[i] === '/') { const op = t[i++], w = one(); v = op === '*' ? v * w : v / w; } return v; }, all = (): number => { let v = part(); while (t[i] === '+' || t[i] === '-') { const op = t[i++], w = part(); v = op === '+' ? v + w : v - w; } return v; };
  try { const v = all(); return i === t.length && Number.isFinite(v) && v > 0 ? v : undefined; } catch { return undefined; }
}
/** What is wrong with the form of one act, or nothing. `ids`: what is on record. */
export function wrongForm(a: Done, ids: Set<string>): string | undefined {
  if (!DOES.includes(a.do)) return 'do'; for (const k of ['day', 'until', 'from'] as const) if (a[k] !== undefined && !isDay(a[k])) return k; for (const k of ['time', 'end'] as const) if (a[k] !== undefined && !isHour(a[k])) return k;
  if (a.times && !(a.times.length && a.times.length <= 8 && a.times.every(isHour))) return 'times'; if (a.id !== undefined && !ids.has(a.id)) return 'id'; if (a.sum !== undefined && worked(a.sum) === undefined) return 'sum';
  if (a.on && !a.on.every((n) => Number.isInteger(n) && n >= 0 && n <= 31)) return 'on'; if (a.each !== undefined && !(Number.isInteger(a.each) && a.each >= 1 && a.each <= 366)) return 'each';
  if (/^(?:spend|receive|lend|borrow|put_in|take_out)$/.test(a.do) && a.sum === undefined) return 'sum'; if (a.do === 'med_set' && !a.name && !a.id) return 'name'; if ((a.do === 'cannot' && !CANNOT.includes(a.kind ?? '')) || (a.do === 'app' && !APP.includes(a.kind ?? ''))) return 'kind'; if (a.do === 'app' && !a.what) return 'what'; if (a.do === 'worked' && !a.what && !a.id) return 'what'; if (a.do === 'worked' && !(a.time && a.end) && !(a.n && a.n > 0)) return 'n'; if (a.do === 'focus_more' && !a.end && !(a.n && a.n > 0)) return 'n'; if (a.do === 'work_hours' && !(a.time && a.end) && (a.time || a.end || !(a.n && a.n > 0))) return 'time'; if (a.do === 'week_was' && (!a.day || !a.until)) return 'day'; if (a.do === 'avoid' && !a.what) return 'what'; if (a.remind !== undefined && !(Number.isInteger(a.remind) && a.remind > 0 && a.remind <= 20_160)) return 'remind';
  return a.day && a.until && a.until < a.day && a.do !== 'med_stop' ? 'until' : undefined;   // an end may say both: until the 4th, from the 5th without
}
/** Whatever is no such thing is left out, and the act is done as it stands: nothing goes to others by half an order. */
function toOthers(x: unknown): ToOthers | undefined {
  const o = x as { how?: unknown; with?: unknown; asks?: unknown; things?: unknown } | null, word = (w: unknown): string | undefined => (typeof w === 'string' && w.trim() && w.length <= 200 ? w.trim() : undefined); if (!o || typeof o !== 'object' || !HOWS.includes(o.how as never)) return undefined;
  if (o.things !== undefined && !(Array.isArray(o.things) && o.things.length <= 30 && o.things.every((t) => typeof t === 'string'))) return undefined; const w = word(o.with), asks = word(o.asks);
  return { how: o.how as ToOthers['how'], ...(w ? { with: w } : {}), ...(asks ? { asks } : {}), ...(o.things ? { things: o.things as string[] } : {}) };
}
/** The answer of the model with every act whose form holds, and what did not. An act that is wrong is asked about, and is never bent into shape. */
export function heard(out: unknown, ids: Set<string>): { got: Heard; bad: { act: Done; field: string }[] } | undefined {
  const o = out as { acts?: unknown; sure?: unknown; ask?: unknown; options?: unknown } | null; if (!o || !Array.isArray(o.acts)) return undefined; const acts: Done[] = [], bad: { act: Done; field: string }[] = [];
  for (const x of o.acts as Done[]) { if (!x || typeof x !== 'object') return undefined; const a = Object.fromEntries(Object.entries(x).filter(([, v]) => v !== '' && v !== null && !(Array.isArray(v) && !v.length))) as unknown as Done, others = toOthers(a.shared), field = wrongForm(a, ids); if (others) a.shared = others; else delete a.shared; if (field) bad.push({ act: a, field }); else acts.push(plainly(a)); }
  return { got: { acts, sure: o.sure !== false, ...((o as { hard?: unknown }).hard === true ? { hard: true as const } : {}), ...((o as { answers?: unknown }).answers === true ? { answers: true as const } : {}), ...(typeof o.ask === 'string' && o.ask ? { ask: { text: o.ask, options: Array.isArray(o.options) ? o.options.filter((x): x is string => typeof x === 'string').slice(0, 4) : [] } } : {}) }, bad };
}

/** What is about a medicine has no act of its own: it is a task, a move, a drop or a `done` like any other, and says that it is a medicine. A sign that stands for one says so as well. What may have been taken, or only in part, is `done` with the kind `doubt`, and marks nothing.
 *  The six acts that medicines had until 1 January 2027 are read as these, because the instructions still name them (docs/decisions/255). */
export function plainly(a: Done): Done {
  const pill = a.id?.[0] === 'M' || a.do.startsWith('med_'), { time, day, ...rest } = a, yes = { medicine: a.medicine === 'unsure' ? 'unsure' as const : 'yes' as const }, at = a.times ? { times: a.times } : time ? { times: [time] } : {}, on = day ? { day } : {};
  switch (a.do) {
    case 'med_set': return a.id ? { ...rest, ...at, ...(day && !a.until && !a.every && !a.on?.length ? { from: day } : on), ...yes, do: 'move' } : { ...rest, ...at, ...(day && !a.until && !a.every && !a.on?.length ? { from: day } : on), ...yes, do: 'task' };
    case 'med_stop': { const { until, ...all } = rest, from = until ? addDays(until, 1) : day; return { ...all, ...at, ...(from ? { from } : {}), ...yes, do: 'drop' }; }
    case 'med_skip': return { ...rest, ...at, ...(a.until ? on : day ? { from: day } : {}), ...yes, do: 'drop' };
    case 'med_taken': return { ...a, ...yes, do: 'done' };
    case 'med_missed': return { ...a, ...yes, do: 'drop', kind: 'missed' };
    case 'med_doubt': return { ...a, ...yes, do: 'done', kind: 'doubt' };
    case 'log': case 'remember': case 'put_in': case 'take_out': return pill ? { ...a, ...yes, do: 'done', kind: 'doubt' } : a;
    case 'task': case 'event': case 'correct': return a.id?.[0] === 'M' ? { ...a, ...yes, do: 'move' } : a.do === 'event' && a.medicine && a.medicine !== 'no' ? { ...a, do: 'task' } : a;
    case 'forget': return pill ? { ...a, ...yes, do: 'drop' } : a;   // one that is no longer taken is stopped, and stays in the history
    default: return pill ? { ...a, ...yes } : a;
  }
}
