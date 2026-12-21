// The relay's half of a job: the prompt, the shape of the answer, the whole request, and what it cost. Only workers/relay and the evals load this file.
// The relay adds nothing about the person and logs nothing of what passes through.
import { type Input, type Job, type JobName, jobs, written } from './jobs.ts';
import { UNSURE, VERBS } from './acts.ts';
import { understand } from './prompts/understand.ts';
import { coach_step, recall, weigh } from './prompts/speak.ts';
import { day_line, file_entry, guess, match_thing, read_paper, suggest_known, widen_search } from './prompts/small.ts';

export { jobs, LIMITS, wrong as check } from './jobs.ts';

const PROMPT: Record<JobName, string> = { understand, match_thing, widen_search, weigh, recall, read_paper, file_entry, guess, suggest_known, day_line, coach_step };

const text = (description: string) => ({ type: 'string', description }), one = (values: readonly string[], description = '') => ({ type: 'string', enum: [...values], ...(description ? { description } : {}) });
const list = (items: object, description = '') => ({ type: 'array', items, ...(description ? { description } : {}) });
/** Every field is required and nothing else is allowed. Empty strings stand for "not said": optional fields slow the first call and gain nothing. */
const shape = (properties: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });

const SCHEMA: Record<JobName, object> = {
  understand: shape({
    acts: list(shape({
      do: one(VERBS),
      what: text("The thing itself, in the person's own words, without the date, the amount or the person."),
      gloss: text('The same thing in plain English when it was said in another language. Otherwise empty.'),
      who: text('A stand-in such as P1, or a family word such as Amma. Otherwise empty.'),
      amount: text('Copied as said: 1.2 lakh, 2 x 350, 840/2, 64.2. Never worked out.'),
      day: text('today, tomorrow, yesterday, +2d, -3d, fri, next-mon, last-sun, this-week, next-week, 2027-01-08 or 2027-06. Otherwise empty.'),
      time: text('HH:MM on a 24-hour clock, or morning, afternoon, evening, night. Otherwise empty.'),
      until: text('An end day or an end time, in the same forms. Otherwise empty.'),
      repeat: text('daily, weekdays, weekly or monthly. Otherwise empty.'),
    })),
    unsure: one(UNSURE),
  }),
  match_thing: shape({ id: text('The id of one title, or empty.') }),
  widen_search: shape({ words: list({ type: 'string' }, 'Six at most.') }),
  weigh: shape({
    lead: text('The id of the way that disturbs them least, such as W1. Empty if there is none.'),
    costs_yes: list({ type: 'string' }, 'Ids of what a yes costs, the one that matters most first. Three at most.'),
    costs_no: list({ type: 'string' }, 'Ids of what a no costs. Three at most.'),
    quote: text('S1 if their earlier words bear on this. Otherwise empty.'),
    line: text('What Vidura says. One sentence, two at most. Amounts, times and days only as {ids}.'),
  }),
  recall: shape({
    line: text('The answer in one or two sentences. Amounts, times, days and counts only as {ids}.'),
    show: list({ type: 'string' }, 'Ids of the lines and sums that support the answer, oldest first.'),
    enough: one(['yes', 'partly', 'no']),
  }),
  read_paper: shape({ is: one(['paid', 'received', 'returned', 'due', 'none']), shop: text('As printed.'), amount: text('As printed, with its currency.'), date: text('As printed.'), ends: text('Digits, or a stand-in such as REF1.'), what: text('A few words.') }),
  file_entry: shape({ pick: text('The id of one kind, or empty.') }),
  guess: shape({ pick: text('The id of one answer.') }),
  suggest_known: shape({ facts: list(shape({ line: text('The fact.'), from: text('The sentence it came from, copied exactly.') }), 'Three at most. Often none.') }),
  day_line: shape({ line: text('One sentence.') }),
  coach_step: shape({ pick: text('The id of one step, or empty.'), line: text('One sentence, two at most.') }),
};

/** The whole body of a Messages API request. The shared prompt goes first and is cached; everything about the person comes after it. */
export function body(name: JobName, input: Input) {
  const j: Job = jobs[name];
  return {
    model: j.model, max_tokens: j.maxTokens,
    ...(j.effort === 'off' ? { thinking: { type: 'disabled' as const } } : {}),
    output_config: { ...(j.effort === 'low' ? { effort: 'low' as const } : {}), format: { type: 'json_schema' as const, schema: SCHEMA[name] as Record<string, unknown> } },
    system: [{ type: 'text' as const, text: PROMPT[name], cache_control: { type: 'ephemeral' as const } }],
    messages: [{ role: 'user' as const, content: written(name, input) }],
  };
}

export interface Message { stop_reason: string | null; content: { type: string; text?: string }[] }
/** An answer counts only when the model finished it and it is JSON. `garbled` is worth one more try, `refused` is not. */
export function reply(message: Message): { out: unknown } | { no: 'refused' | 'garbled' } {
  if (message.stop_reason === 'refusal') return { no: 'refused' };
  if (message.stop_reason !== 'end_turn') return { no: 'garbled' };                                       // max_tokens, schema_enforcement_failed
  try { return { out: JSON.parse(message.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('')) }; } catch { return { no: 'garbled' }; }
}

/** Dollars per million tokens: input, cache write, cache read, output. From platform.claude.com, 21 December 2026. Haiku costs five times this above 100,000 tokens, far beyond any field here. */
const PRICE: Record<Job['model'], [number, number, number, number]> = { 'claude-haiku-5-5': [0.1, 0.125, 0.01, 0.5], 'claude-sonnet-5-6': [2, 2.5, 0.1, 10] };
export interface Usage { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }
/** What a call cost, in units of a hundredth of a cent, rounded up. */
export function units(name: JobName, u: Usage): number {
  const [i, w, r, o] = PRICE[jobs[name].model];
  return Math.ceil((u.input_tokens * i + (u.cache_creation_input_tokens ?? 0) * w + (u.cache_read_input_tokens ?? 0) * r + u.output_tokens * o) / 100);
}
/** The most a call can cost. Prompts are English, at 2.5 characters a token. A person's words may be in any script, so one token a character. */
export function worst(name: JobName): number {
  const j: Job = jobs[name], own = Object.values(j.fields).reduce((n, f) => n + f.max, 0) + 200, shared = (PROMPT[name].length + JSON.stringify(SCHEMA[name]).length) / 2.5 + 300;
  return units(name, { input_tokens: own, cache_creation_input_tokens: Math.ceil(shared), output_tokens: j.maxTokens });
}
