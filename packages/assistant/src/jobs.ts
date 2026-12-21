// Every job a model does for Vidura: what the phone may send, how large, how long to wait, and what the worst answer can cost.
// Shared by the phone and the relay. The prompts are in relay.ts, which only the relay loads. This file imports nothing.
// Changing a prompt, a schema or a field of a job means a new version. The relay refuses a version it does not know.

export type Kind = 'read' | 'words' | 'paper';
/** Largest size in characters. A field that is not `many` may not hold a new line, so it cannot pretend to be another field. */
export interface Field { max: number; many?: true }
export interface Job {
  version: number;
  kind: Kind;
  model: 'claude-haiku-5-5' | 'claude-sonnet-5-6';
  /** `off`: no thinking, for speed. Sonnet 5.6 always thinks, so it gets the lowest effort. */
  effort: 'off' | 'low';
  maxTokens: number;             // thinking counts towards it
  timeoutMs: number;
  /** Worst case, in units of a hundredth of a cent. The relay takes this from the day's budget before it calls. A test works it out again from the prompt. */
  units: number;
  fields: Record<string, Field>;
}

const job = <const F extends Record<string, Field>>(j: Omit<Job, 'fields'> & { fields: F }) => j;
const HAIKU = { model: 'claude-haiku-5-5', effort: 'off' } as const, SONNET = { model: 'claude-sonnet-5-6', effort: 'low' } as const;
const SPOKEN = { lang: { max: 20 }, mood: { max: 10 } } as const;

export const jobs = {
  // One sentence into acts
  understand: job({ ...HAIKU, version: 1, kind: 'read', maxTokens: 1000, timeoutMs: 6000, units: 16,
    fields: { now: { max: 60 }, hours: { max: 80 }, currency: { max: 3 }, people: { max: 600 }, before: { max: 300 }, said: { max: 1200 } } }),
  // Which open thing is meant, when no word of it was said
  match_thing: job({ ...HAIKU, version: 1, kind: 'read', maxTokens: 60, timeoutMs: 3000, units: 4, fields: { words: { max: 200 }, things: { max: 1600, many: true } } }),
  // Other words to search for, after a search that found nothing
  widen_search: job({ ...HAIKU, version: 1, kind: 'read', maxTokens: 120, timeoutMs: 3000, units: 2, fields: { question: { max: 400 } } }),
  // The line above two futures
  weigh: job({ ...SONNET, version: 1, kind: 'words', maxTokens: 1600, timeoutMs: 12000, units: 340,
    fields: { choice: { max: 400 }, facts: { max: 2400, many: true }, ways: { max: 600, many: true }, earlier: { max: 300 }, rules: { max: 600, many: true }, ...SPOKEN } }),
  // The answer to a question about the past
  recall: job({ ...SONNET, version: 1, kind: 'words', maxTokens: 1600, timeoutMs: 12000, units: 400,
    fields: { question: { max: 400 }, found: { max: 6000, many: true }, sums: { max: 1200, many: true }, missing: { max: 400, many: true }, ...SPOKEN } }),
  // In the background
  read_paper: job({ ...HAIKU, version: 1, kind: 'paper', maxTokens: 300, timeoutMs: 15000, units: 14, fields: { paper: { max: 8000, many: true } } }),
  file_entry: job({ ...HAIKU, version: 1, kind: 'paper', maxTokens: 40, timeoutMs: 10000, units: 3, fields: { shop: { max: 80 }, size: { max: 20 }, before: { max: 400, many: true }, kinds: { max: 1000, many: true } } }),
  guess: job({ ...HAIKU, version: 1, kind: 'paper', maxTokens: 40, timeoutMs: 10000, units: 4, fields: { question: { max: 200 }, answers: { max: 400, many: true }, like: { max: 1000, many: true }, known: { max: 400, many: true } } }),
  suggest_known: job({ ...HAIKU, version: 1, kind: 'paper', maxTokens: 500, timeoutMs: 20000, units: 12, fields: { words: { max: 6000, many: true } } }),
  day_line: job({ ...HAIKU, version: 1, kind: 'paper', maxTokens: 150, timeoutMs: 15000, units: 4, fields: { counts: { max: 800, many: true } } }),
  coach_step: job({ ...SONNET, version: 1, kind: 'words', maxTokens: 1200, timeoutMs: 20000, units: 200, fields: { line: { max: 200 }, judged: { max: 200 }, history: { max: 1000, many: true }, steps: { max: 800, many: true }, lang: { max: 20 } } }),
} satisfies Record<string, Job>;

export type JobName = keyof typeof jobs;
export type Input<J extends JobName = JobName> = { [K in keyof (typeof jobs)[J]['fields']]?: string };

/** What one person may use in a day, counted from midnight UTC, because the relay's tickets are per UTC day. */
export const LIMITS: Record<Kind, number> = { read: 150, words: 25, paper: 60 };

/** Is this input what the job takes? Null when it is; otherwise what is wrong, without repeating any of it. */
export function wrong(name: string, version: unknown, input: unknown): 'job' | 'version' | 'input' | null {
  if (!Object.hasOwn(jobs, name)) return 'job';
  const j: Job = jobs[name as JobName];
  if (version !== j.version) return 'version';
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return 'input';
  for (const [k, v] of Object.entries(input)) {
    const f = Object.hasOwn(j.fields, k) ? j.fields[k] : undefined;
    if (!f || typeof v !== 'string' || v.length > f.max || (!f.many && /[\n\r\u2028\u2029]/.test(v))) return 'input';
  }
  return null;
}
/** The input as text, in the order of the table. This is all the model sees of a person, and it is what "What was sent" shows. */
export function written(name: JobName, input: Input): string {
  const f: Record<string, Field> = jobs[name].fields, v = input as Record<string, string | undefined>;
  return Object.keys(f).filter((k) => v[k]).map((k) => (f[k].many ? `<${k}>\n${v[k]}\n</${k}>` : `${k}: ${v[k]}`)).join('\n');
}
