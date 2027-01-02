// Every job a model does for Vidura: what the phone may send, how large, how long to wait, and what the worst answer can cost.
// Shared by the phone and the relay. The prompts are in relay.ts, which only the relay loads. This file imports nothing.
// The version stands for what an app out there must agree on: the fields that go, the shape that comes back, and what they mean. Change one of these and raise it: the relay refuses a version it does not know, and every older app loses the job.
// The prompt, the model, the effort, the prices and the relay's own time limit are the relay's, and need no new number. A test holds the agreement of each version (`AGREED` in jobs.test.ts).
// It cannot see a field that keeps its name and holds something else. That takes a person.

export type Kind = 'read' | 'words' | 'paper';
/** Largest size in characters. A field that is not `many` may not hold a new line, so it cannot pretend to be another field. */
export interface Field { max: number; many?: true }
export interface Job {
  version: number;
  kind: Kind;
  model: 'claude-haiku-5-5' | 'claude-sonnet-5-6' | 'claude-opus-5-6';
  /** `off`: no thinking, for speed. Sonnet 5.6 and Opus 5.6 always think, and effort is the only control over how much. */
  effort: 'off' | 'low' | 'medium';
  maxTokens: number;             // thinking counts towards it
  timeoutMs: number;             // how long the relay gives the model. An app waits longer than that: `WAITS`
  /** Worst case, in units of a hundredth of a cent. The relay takes this from the day's budget before it calls. A test works it out again from the prompt. */
  units: number;
  fields: Record<string, Field>;
}

const job = <const F extends Record<string, Field>>(j: Omit<Job, 'fields'> & { fields: F }) => j;
// Who does what, and why, with the numbers: docs/decisions/041-sonnet-reads.md
const HAIKU = { model: 'claude-haiku-5-5', effort: 'off' } as const, SONNET = { model: 'claude-sonnet-5-6', effort: 'low' } as const, SPEAKS = { model: 'claude-sonnet-5-6', effort: 'medium' } as const, WEIGHS = { model: 'claude-opus-5-6', effort: 'medium' } as const;
const SPOKEN = { lang: { max: 20 }, mood: { max: 10 } } as const;

export const jobs = {
  // The one reader (#192): a sentence into finished acts, with what is on record beside it. Nothing reads the sentence after it
  act: job({ ...SONNET, version: 5, kind: 'read', maxTokens: 2400, timeoutMs: 10000, units: 880,
    fields: { now: { max: 60 }, days: { max: 700 }, currency: { max: 3 }, hours: { max: 80 }, people: { max: 1200 }, medicines: { max: 1600, many: true }, open: { max: 2400, many: true }, goals: { max: 800, many: true }, before: { max: 800, many: true }, said: { max: 1200 } } }),
  // Other words to search for, after a search that found nothing
  widen_search: job({ ...HAIKU, version: 1, kind: 'read', maxTokens: 120, timeoutMs: 3000, units: 2, fields: { question: { max: 400 } } }),
  // May somebody be in danger? Asked only when the maker of the AI refused the sentence in `act`, with the same words, and never by itself (docs/decisions/282). Another model than the one that refused
  danger: job({ ...HAIKU, version: 1, kind: 'read', maxTokens: 60, timeoutMs: 4000, units: 3, fields: { said: { max: 1200 } } }),
  // The line above two futures
  weigh: job({ ...WEIGHS, version: 10, kind: 'words', maxTokens: 3200, timeoutMs: 12000, units: 1420,
    fields: { choice: { max: 400 }, form: { max: 1000 }, facts: { max: 2400, many: true }, earlier: { max: 300 }, rules: { max: 600, many: true }, ...SPOKEN } }),
  // That line once more before it is shown: was the question understood, who can be hurt, which half is missing
  look: job({ ...WEIGHS, version: 1, kind: 'read', maxTokens: 1600, timeoutMs: 5000, units: 580, fields: { choice: { max: 400 }, facts: { max: 2400, many: true }, line: { max: 400 }, earlier: { max: 300 } } }),
  // What kind of choice it is, asked at the same time as the weighing: one word, from the question alone
  sort: job({ ...SONNET, version: 1, kind: 'read', maxTokens: 800, timeoutMs: 5000, units: 180, fields: { choice: { max: 400 } } }),
  // One sentence at most, to stand behind ours where a life, health, papers, money, a child or a home is at stake
  careful: job({ ...WEIGHS, version: 1, kind: 'read', maxTokens: 1600, timeoutMs: 8000, units: 580, fields: { kind: { max: 20 }, ours: { max: 400 }, choice: { max: 400 }, facts: { max: 2400, many: true }, lang: { max: 20 } } }),
  // The answer to a question about the past
  recall: job({ ...SPEAKS, version: 7, kind: 'words', maxTokens: 3200, timeoutMs: 12000, units: 640,
    fields: { question: { max: 400 }, found: { max: 6000, many: true }, sums: { max: 1200, many: true }, missing: { max: 400, many: true }, ...SPOKEN } }),
} satisfies Record<string, Job>;

export type JobName = keyof typeof jobs;
export type Input<J extends JobName = JobName> = { [K in keyof (typeof jobs)[J]['fields']]?: string } & (J extends 'act' | 'weigh' | 'look' ? { memories?: string } : object) & (J extends 'look' ? { known?: string; rules?: string } : object);

/** THE SWITCH for memories that go along with a sentence (docs/decisions/263), on since 1 January 2027, when the owner had read what the runs with the real AI showed. It turns on all of it, here and at the relay: the field that goes, the instructions, and the list of what was used. */
const MEMORIES_GO: boolean = true;
/** At most so many lines, each and all together at most so long. */
export const MOST = { rows: 12, row: 200, all: 1500 } as const;
/** Do they go? */
export const along = { on: false };
/** Turns it on or off while the program runs, which only a rehearsal with stand-in answers does. What both sides must agree on changes with it, and so does the version. */
export function letMemoriesGo(on = true): void {
  if (along.on === on) return; along.on = on;
  for (const [n, units] of [['act', 60], ['weigh', 90], ['look', 90]] as const) { const j: Job = jobs[n], { memories: _, ...fields } = j.fields, at = n === 'act' ? 'before' : 'earlier'; j.version += on ? 1 : -1; j.units += on ? units : -units; j.fields = on ? Object.fromEntries(Object.entries(fields).flatMap(([k, f]) => (k === at ? [['memories', { max: 1600, many: true as const }], [k, f]] : [[k, f]]))) : fields; }
}
if (MEMORIES_GO) letMemoriesGo();

/** THE SWITCH for the second look at a line to be told what its writer was told (docs/decisions/277), on since 2 January 2027, when it had been tried with the real AI and the owner said yes. Both fields and the instructions come with it, here and at the relay. It stands by itself: memories may go along or not. */
const LOOK_KNOWS: boolean = true;
/** Is it told? */
export const knows = { on: false };
/** Turns it on or off while the program runs, as `letMemoriesGo` does. Two steps of the version, so that each of the four ways in which the two switches can stand has a number of its own. */
export function letLookKnow(on = true): void {
  if (knows.on === on) return; knows.on = on;
  const j: Job = jobs.look, { known: _, rules: __, ...fields } = j.fields; j.version += on ? 2 : -2; j.units += on ? 75 : -75;
  j.fields = on ? Object.fromEntries(Object.entries(fields).flatMap(([k, f]) => [...(k === 'facts' ? [['known', { max: 200, many: true as const }] as const] : []), [k, f] as const, ...(k === 'line' ? [['rules', { max: 600, many: true as const }] as const] : [])])) : fields;
}
if (LOOK_KNOWS) letLookKnow();

/** THE SWITCH for fewer calls (docs/decisions/283), off until the owner has seen a comparison with the real AI. `one`: the reader of the sentence also says how heavy a choice is and what it means, and the phone says the facts. `guarded`: the same, and where the reader finds nothing heavy the small job `sort` looks for danger as well, as it does today. `two`: the same reader, and then the larger model writes the line once. Each way nobody looks at it a second time, nothing is written again, and a sentence leads to two calls at most. */
export type Few = '' | 'one' | 'guarded' | 'two';
const FEW_CALLS: Few = '';
export const few: { mode: Few } = { mode: '' };
/** Changes it while the program runs, as `letMemoriesGo` does. Two steps of the version of `act`, whichever of the ways it is: the form of the answer is the same. */
export function letFew(mode: Few = 'guarded'): void {
  const was = few.mode, { act, weigh }: Record<'act' | 'weigh', Job> = jobs; few.mode = mode; if (!was === !mode) return;
  act.version += mode ? 2 : -2; act.units += mode ? 95 : -95; weigh.units += mode ? 25 : -25;
}
letFew(FEW_CALLS);

/** How long an app waits for an answer, whatever the relay's own limit is. It is in every app that is out there, so it leaves room for a slower model than today's. The relay says `late` by itself when its limit is up. */
export const WAITS: Record<Kind, number> = { read: 16_000, words: 24_000, paper: 30_000 };

/** Is this input what the job takes? Null when it is; otherwise what is wrong, without repeating any of it. `version`: the app is older than this relay. `early`: it is newer, and
 *  the relay will be along. A name we do not know is a newer app's too, so one that was given up keeps its name in the list below: an older app that asks for it is told that it is old. */
const GIVEN_UP = new Set(['understand', 'match_thing', 'file_entry', 'guess']);
export function wrong(name: string, version: unknown, input: unknown): 'early' | 'version' | 'input' | null {
  if (!Object.hasOwn(jobs, name)) return GIVEN_UP.has(name) ? 'version' : 'early';
  const j: Job = jobs[name as JobName];
  if (version !== j.version) return Number.isInteger(version) && (version as number) > j.version ? 'early' : 'version';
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
