// The form of what the one reader gives back (#192). Code checks the form and nothing else: a date is a date, an id exists, an hour is an hour. It never looks at the sentence.
import { addDays, type Clock, type Day } from '@vidura/core';

export const DOES = ['spend', 'receive', 'lend', 'borrow', 'task', 'event', 'move', 'done', 'drop', 'log', 'track', 'goal', 'put_in', 'take_out', 'remember', 'avoid', 'forget', 'correct', 'undo', 'note', 'words',
  'med_set', 'med_stop', 'med_skip', 'med_taken', 'med_missed', 'med_doubt', 'choice', 'ask_records', 'ask_words', 'ask_known', 'plan_now', 'plan_day', 'plan_week', 'week_was', 'work_hours', 'app', 'focus', 'focus_end', 'focus_more', 'worked', 'help', 'cannot', 'foreign', 'care'] as const;
export const KINDS = ['pay', 'book', 'message', 'medical', 'invest', 'law', 'forecast', 'watch', 'harm', 'secret', 'other', 'takes', 'useful', 'none', 'cycle', 'work', 'spent', 'owed', 'dose', 'day', 'free', 'due', 'when', 'last', 'figure', 'open', 'medicines', 'stock', 'came', 'eat', 'skip', 'move', 'buy', 'go', 'share', 'apart', 'back'] as const, EVERY = ['day', 'week', 'month', 'year'] as const;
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
  do: (typeof DOES)[number]; what?: string; who?: string; sum?: string; currency?: string; n?: number; unit?: string; day?: Day; until?: Day; time?: Clock; end?: Clock;
  every?: (typeof EVERY)[number]; each?: number; on?: number[]; id?: string; name?: string; dose?: string; times?: Clock[]; whose?: string; needed?: boolean; remind?: number; kind?: (typeof KINDS)[number];
  shared?: ToOthers;
  /** Not from the model: `times` holds the one hour that becomes another one. */
  one?: true;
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
  if (!DOES.includes(a.do)) return 'do'; for (const k of ['day', 'until'] as const) if (a[k] !== undefined && !isDay(a[k])) return k; for (const k of ['time', 'end'] as const) if (a[k] !== undefined && !isHour(a[k])) return k;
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
  for (const x of o.acts as Done[]) { if (!x || typeof x !== 'object') return undefined; const a = Object.fromEntries(Object.entries(x).filter(([, v]) => v !== '' && v !== null && !(Array.isArray(v) && !v.length))) as unknown as Done, others = toOthers(a.shared), field = wrongForm(a, ids); if (others) a.shared = others; else delete a.shared; if (field) bad.push({ act: a, field }); else acts.push(asMedicine(a)); }
  return { got: { acts, sure: o.sure !== false, ...((o as { hard?: unknown }).hard === true ? { hard: true as const } : {}), ...((o as { answers?: unknown }).answers === true ? { answers: true as const } : {}), ...(typeof o.ask === 'string' && o.ask ? { ask: { text: o.ask, options: Array.isArray(o.options) ? o.options.filter((x): x is string => typeof x === 'string').slice(0, 4) : [] } } : {}) }, bad };
}

/** What each ordinary act is when it carries the sign of a medicine. Nothing about one goes past its own form, whichever verb the model took. */
const OF_ONE: Partial<Record<Done['do'], Done['do']>> = { task: 'med_set', event: 'med_set', move: 'med_set', correct: 'med_set', drop: 'med_stop', forget: 'med_stop', done: 'med_taken', log: 'med_doubt', remember: 'med_doubt', put_in: 'med_doubt', take_out: 'med_doubt' };
/** A task or an event that may be about a medicine is a medicine, and goes onto the card: only `no` keeps it off. Said for one time, it is for that day alone. */
export function asMedicine(a: Done): Done {
  if (a.id?.[0] === 'M' && OF_ONE[a.do]) {
    const as = OF_ONE[a.do]!, { time, end: _, ...rest } = a, times = rest.times ?? (time ? [time] : undefined), at = times ? { times } : {}; if (as === 'med_stop' && (a.day ?? a.until)) return { ...rest, ...at, do: 'med_skip', until: a.until ?? a.day }; if (as === 'med_stop') return { ...rest, ...at, do: as }; if (as !== 'med_set') return { ...a, do: as };
    // One hour that is named is the one that becomes another. Is nothing named that could change, the line opens by itself.
    return { ...rest, ...at, do: 'med_set', ...(times?.length === 1 ? { one: true as const } : {}), ...(a.day && !a.every && !a.on?.length ? { until: a.until ?? a.day } : {}), ...(times || a.name || a.dose || a.until || a.every || a.on?.length ? {} : { medicine: 'unsure' as const }) };
  }
  if (!a.medicine || a.medicine === 'no' || !/^(?:task|event)$/.test(a.do)) return a; const { do: _, what, time, who, name, whose, id: __, end: ___, ...rest } = a, of = whose ?? who, once = !a.every && !a.on?.length && a.day ? { until: a.until ?? a.day } : {};
  return { ...rest, do: 'med_set', name: name ?? what ?? '', ...(of ? { whose: of } : {}), ...(rest.times ? {} : time ? { times: [time] } : {}), ...once };
}
/** What a medicine act is on the card (medicine-act.ts): the same facts under the names of that form, and nothing worked out. Doses that were taken or left out are no matter for the card, and neither is doubt. */
/** Of an end, `day` is the first day without it and `until` the last one with a dose, as people say it ("from the 4th", "until the 4th"). The day between the two is worked out here and by no model. */
const lastOf = (a: Done): { until?: Day } => (a.until ? { until: a.until } : a.day ? { until: addDays(a.day, -1) } : {});
const nextOf = (today: Day, n: number): Day => { const last = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); let y = +today.slice(0, 4), m = +today.slice(5, 7) - 1; if (Math.min(n, last(y, m)) < +today.slice(8)) { m++; if (m > 11) { m = 0; y++; } } while (last(y, m) < n && n <= 31) { m++; if (m > 11) { m = 0; y++; } } return `${y}-${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`; };
export function cardRow(a: Done, h: Pick<Heard, 'sure' | 'ask'>, today?: Day): Record<string, unknown> | undefined {
  const how = a.do === 'med_set' ? (a.id ? 'change' : 'set') : a.do === 'med_stop' ? 'end' : a.do === 'med_skip' ? 'pause' : undefined; if (!how) return undefined;
  const week = a.every === 'week' || (a.every !== 'month' && !!a.on?.length), n = (a.each ?? 1) * (a.every === 'year' ? 12 : 1), unit = a.every === 'month' || a.every === 'year' ? 'month' : week ? 'week' : 'day';
  // A day of the month is its first day: the 31st is the last day of each. More than one of them has no field, and is named on the card.
  const month = a.every === 'month' && a.on?.length === 1 && a.on[0] >= 1 && !a.day && today ? nextOf(today, a.on[0]) : undefined, unplaced = [a.what ?? '', a.every === 'month' && a.on?.length && !month && !(a.day && a.on.length === 1) ? `on ${a.on.join(', ')} of the month` : ''].filter(Boolean).join('; ');
  return { do: 'medicine', how, ...(a.id ? { ref: a.id } : {}), ...(a.name ? { name: a.name } : {}), ...(a.dose ? { dose: a.dose } : {}), ...(a.whose ?? a.who ? { who: a.whose ?? a.who } : {}), ...(a.needed ? { needed: true } : a.times ? { times: a.times, ...(a.one ? { one: true } : {}) } : {}), ...(week && a.on ? { on: a.on } : {}),
    ...(a.every || (a.each ?? 1) > 1 ? { every: { n, unit } } : {}), ...(how === 'end' ? lastOf(a) : { ...(a.day ?? month ? { from: a.day ?? month } : {}), ...(a.until ? { until: a.until } : {}) }), ...(h.sure && a.medicine !== 'unsure' ? {} : { unsure: ['name'] }), ...(h.ask ? { ask: h.ask.text } : {}), ...(unplaced ? { unplaced } : {}) };
}
