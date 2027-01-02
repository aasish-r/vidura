// The relay's half of a job: the prompt, the shape of the answer, the whole request, and what it cost. Only workers/relay and the evals load this file.
// The relay adds nothing about the person and logs nothing of what passes through.
import { along, few, type Input, type Job, type JobName, jobs, knows, written } from './jobs.ts';
import { MEMORIES } from './prompts/memories.ts';
import { act } from './prompts/act.ts';
import { FEW, WRITES_ONCE } from './prompts/few.ts';
import { DOES, EVERY, HOWS, KINDS as CANNOTS } from './acting.ts';
import { look, lookKnows, recall, weigh } from './prompts/speak.ts';
import { careful, sort } from './prompts/careful.ts';
import { KINDS } from './careful.ts';
import { danger, widen_search } from './prompts/small.ts';

export { wrong as check } from './jobs.ts';

const PROMPT: Record<JobName, string> = { act, widen_search, danger, weigh, look, sort, careful, recall };

const text = (description: string) => ({ type: 'string', description }), one = (values: readonly string[], description = '') => ({ type: 'string', enum: [...values], ...(description ? { description } : {}) });
const list = (items: object, description = '') => ({ type: 'array', items, ...(description ? { description } : {}) });
/** Every field is required and nothing else is allowed. Empty strings stand for "not said": optional fields slow the first call and gain nothing. */
const shape = (properties: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });

/** So that an answer in another language than the question can say so. */
const TONGUE = text('The language the question is in, by its English name, such as Kannada or Hungarian. Hindi in Latin letters is Hindi. Empty when you are not sure.');

const SCHEMA: Record<JobName, object> = {
  act: {
    type: 'object', additionalProperties: false, required: ['acts', 'sure'], properties: {
      acts: list({ type: 'object', additionalProperties: false, required: ['do', 'medicine'], properties: {
        do: one(DOES), medicine: one(['no', 'yes', 'unsure'], 'Is it about a medicine that is to be taken or given?'), what: text('Short, in the person\'s own words.'), who: text('An id such as P1, or a name.'), sum: text('Digits and + - * / ( ) only.'), currency: text('Three letters, only when it is another one than theirs.'), n: { type: 'number' }, unit: text('kg, h, km, times and so on.'),
        day: text('YYYY-MM-DD'), until: text('YYYY-MM-DD, the last day.'), from: text('YYYY-MM-DD. From this day on, for good.'), time: text('HH:MM'), end: text('HH:MM'), every: one(EVERY), each: { type: 'integer' }, on: list({ type: 'integer' }), id: text('An id from the lists.'),
        name: text('Of a medicine.'), dose: text('Of a medicine, each time.'), times: list({ type: 'string' }, 'Of a medicine, HH:MM each.'), whose: text('Of a medicine: an id or a name. Left out when it is their own.'), needed: { type: 'boolean', description: 'Of a medicine: only when it is needed, so it never rings.' }, remind: { type: 'integer', description: 'Minutes before it to be reminded, only when that was said.' }, kind: one(CANNOTS),
        shared: { type: 'object', additionalProperties: false, required: ['how'], description: 'Only for what is about others: see "What is for others".', properties: { how: one(HOWS), with: text('Whom, as the sentence calls them.'), asks: text('The one person who is asked.'), things: list({ type: 'string' }, 'The bare things.') } },
      } }),
      sure: { type: 'boolean' }, hard: { type: 'boolean', description: 'True on a bad day, or when something painful is told.' }, answers: { type: 'boolean', description: 'True only when the sentence answers the question that Vidura asked last.' }, ask: text('One question to the person.'), options: list({ type: 'string' }, 'What can be tapped as an answer.'),
    },
  },
  widen_search: shape({ words: list({ type: 'string' }, 'Six at most.') }),
  danger: shape({ danger: one(['yes', 'no', 'unsure'], 'May somebody be in danger?') }),
  weigh: shape({
    tongue: TONGUE,
    kind: one(['cost', 'heavier', 'theirs', 'which', 'light'], 'What sort of question it is.'),
    line: text('What Vidura says, under 30 words, in the given form. Amounts, times and days only as {ids}. Empty when kind is which.'),
    quote: text('S1 if the line uses their earlier words, or they bear on this. Otherwise empty.'),
  }),
  look: shape({ ok: { type: 'boolean' }, why: text('What was misunderstood or left out, in one sentence. Empty when ok.') }),
  sort: shape({ kind: one(KINDS) }),
  careful: shape({ tongue: TONGUE, line: text('One sentence of at most 22 words, or empty when ours says enough. Amounts and days only as {ids}.') }),
  recall: shape({
    tongue: TONGUE,
    line: text('The answer, which comes first, under 30 words. Amounts, times, days and counts only as {ids}.'),
    show: list({ type: 'string' }, 'Ids of the lines and sums that support the answer, oldest first.'),
    enough: one(['yes', 'partly', 'no']),
  }),
};

/** The instructions and the form of a job. While memories go along, both say so, and while the second look knows what the writer knew, its instructions do. */
const told = (name: JobName): string => PROMPT[name] + (along.on && (name === 'act' || name === 'weigh' || name === 'look') ? MEMORIES[name] : '') + (knows.on && name === 'look' ? lookKnows : '') + (few.mode && name === 'act' ? FEW : few.mode && name === 'weigh' ? WRITES_ONCE : '');
const USED = list({ type: 'string' }, 'Ids of memories and rules, such as K1.');
/** What the reader of a sentence says besides, while there are fewer calls (docs/decisions/283). Of one act each, so that two questions in a sentence have their own. */
const BESIDES = { weight: one(KINDS, 'Only of a choice, and then always.'), heart: text('Only of a choice that is everyday.'), words: list({ type: 'string' }, 'Only of ask_records and ask_words: six at most.') };
function withFew(s: { properties: object }): { properties: object; required: string[] } { const o = s as unknown as { properties: { acts: { items: { properties: object } } }; required: string[] }, { acts } = o.properties; return { ...o, properties: { ...o.properties, acts: { ...acts, items: { ...acts.items, properties: { ...acts.items.properties, ...BESIDES } } } } }; }
function form(name: JobName): object { const all = SCHEMA[name] as { properties: object; required: string[] }, s = few.mode && name === 'act' ? withFew(all) : all; return !along.on || (name !== 'act' && name !== 'weigh') ? s : { ...s, properties: { ...s.properties, used: USED }, ...(name === 'weigh' ? { required: [...s.required, 'used'] } : {}) }; }

/** These instructions stay in the maker's cache for an hour, and longer when they are read again within it. The rest are too cheap to be worth it. */
export const KEPT = (Object.keys(jobs) as JobName[]).filter((n) => jobs[n].model !== 'claude-haiku-5-5');

/** The whole body of a Messages API request. The shared prompt goes first and is cached; everything about the person comes after it. */
export function body(name: JobName, input: Input) {
  const j: Job = jobs[name];
  return {
    model: j.model, max_tokens: j.maxTokens,
    ...(j.effort === 'off' ? { thinking: { type: 'disabled' as const } } : {}),
    output_config: { ...(j.effort === 'off' ? {} : { effort: j.effort }), format: { type: 'json_schema' as const, schema: form(name) as Record<string, unknown> } },
    system: [{ type: 'text' as const, text: told(name), cache_control: { type: 'ephemeral' as const, ...(KEPT.includes(name) ? { ttl: '1h' as const } : {}) } }],
    messages: [{ role: 'user' as const, content: written(name, input) }],
  };
}

/** The call that keeps the instructions of a job warm: a real request with one token of answer and nobody's words in it.
 *  The model, the effort and the form have to be those of a real call, or it warms something that nobody reads. With a form, an answer of no tokens at all is refused. */
export const keep = (name: JobName) => ({ ...body(name, {}), max_tokens: 1, messages: [{ role: 'user' as const, content: '.' }] });
/** The most a keeping call can cost: the instructions written anew, when they had gone after all. */
export const keepWorst = (name: JobName) => units(name, { input_tokens: 200, cache_creation_input_tokens: shared(name), cache_creation: { ephemeral_1h_input_tokens: shared(name) }, output_tokens: 1 });
const MINUTE = 60_000;
/** Is it time for a keeping call? `asked`: the last real call that read these instructions, `kept`: the last keeping call, zero for never.
 *  Not while people ask often enough by themselves. And not for ever: a keeping call costs a fortieth of writing the instructions anew, so after some thirty of them with nobody asking, it is cheaper to let them go. */
export const due = (now: number, asked: number, kept: number): boolean => asked > 0 && now - asked <= 30 * 60 * MINUTE && now - Math.max(asked, kept) >= 45 * MINUTE;
/** Eight letters that change when the text does. Not a secret and no protection: it only tells two versions of our own instructions apart. */
const print = (s: string): string => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16).padStart(8, '0'); };
/** Who answers a job today: the model, how hard it thinks, and a fingerprint of the instructions and of the shape that is asked for. It goes back beside the answer, so that a bad reading can be traced to what wrote it. */
export const by = (name: JobName): string => `${jobs[name].model} ${jobs[name].effort} ${print(told(name) + JSON.stringify(form(name)))}`;

export interface Message { stop_reason: string | null; content: { type: string; text?: string }[] }
/** An answer counts only when the model finished it, it is JSON, and nothing is missing that the form asks for. `garbled` is worth one more try, `refused` is not. */
export function reply(message: Message): { out: unknown } | { no: 'refused' | 'garbled' } {
  if (message.stop_reason === 'refusal') return { no: 'refused' };
  if (message.stop_reason !== 'end_turn') return { no: 'garbled' };                                       // max_tokens, schema_enforcement_failed
  let out: unknown; try { out = JSON.parse(message.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('')); } catch { return { no: 'garbled' }; }
  return Array.isArray((out as { acts?: unknown } | null)?.acts) && typeof (out as { sure?: unknown }).sure !== 'boolean' ? { no: 'garbled' } : { out };
}

/** Dollars per million tokens: input, cache write for five minutes, for an hour, cache read, output. From platform.claude.com, 22 December 2026. Haiku costs five times this above 100,000 tokens, far beyond any field here. */
const PRICE: Record<Job['model'], [number, number, number, number, number]> = { 'claude-haiku-5-5': [0.1, 0.125, 0.2, 0.01, 0.5], 'claude-sonnet-5-6': [2, 2.5, 4, 0.1, 10], 'claude-opus-5-6': [4, 5, 8, 0.2, 20] };
export interface Usage { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation?: { ephemeral_1h_input_tokens: number } | null }
/** What a call cost, in billionths of a dollar: a whole number, so that sums of many calls stay exact. */
export function nanos(name: JobName, u: Usage): number {
  const [i, w, hour, r, o] = PRICE[jobs[name].model], written = u.cache_creation_input_tokens ?? 0, long = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  return Math.round((u.input_tokens * i + (written - long) * w + long * hour + (u.cache_read_input_tokens ?? 0) * r + u.output_tokens * o) * 1000);
}
/** The same in units of a hundredth of a cent, rounded up. */
export const units = (name: JobName, u: Usage): number => Math.ceil(nanos(name, u) / 100_000);
/** The fixed part of a request, in tokens, and rather too many than too few. */
const shared = (name: JobName) => Math.ceil((told(name).length + JSON.stringify(form(name)).length) / 2.5 + 300);
