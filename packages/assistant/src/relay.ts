// The relay's half of a job: the prompt, the shape of the answer, the whole request, and what it cost. Only workers/relay and the evals load this file.
// The relay adds nothing about the person and logs nothing of what passes through.
import { type Input, type Job, type JobName, jobs, written } from './jobs.ts';
import { UNSURE, VERBS } from './acts.ts';
import { act } from './prompts/act.ts';
import { DOES, EVERY, HOWS, KINDS as CANNOTS } from './acting.ts';
import { understand, understandShort } from './prompts/understand.ts';
import { look, recall, weigh } from './prompts/speak.ts';
import { careful, sort } from './prompts/careful.ts';
import { KINDS } from './careful.ts';
import { file_entry, guess, match_thing, widen_search } from './prompts/small.ts';

export { jobs, LIMITS, wrong as check } from './jobs.ts';

const PROMPT: Record<JobName, string> = { understand, act, match_thing, widen_search, weigh, look, sort, careful, recall, file_entry, guess };

const text = (description: string) => ({ type: 'string', description }), one = (values: readonly string[], description = '') => ({ type: 'string', enum: [...values], ...(description ? { description } : {}) });
const list = (items: object, description = '') => ({ type: 'array', items, ...(description ? { description } : {}) });
/** Every field is required and nothing else is allowed. Empty strings stand for "not said": optional fields slow the first call and gain nothing. */
const shape = (properties: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });

/** So that an answer in another language than the question can say so. */
const TONGUE = text('The language the question is in, by its English name, such as Kannada or Hungarian. Hindi in Latin letters is Hindi. Empty when you are not sure.');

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
  act: {
    type: 'object', additionalProperties: false, required: ['acts', 'sure'], properties: {
      acts: list({ type: 'object', additionalProperties: false, required: ['do', 'medicine'], properties: {
        do: one(DOES), medicine: one(['no', 'yes', 'unsure'], 'Is it about a medicine that is to be taken or given?'), what: text('Short, in the person\'s own words.'), who: text('An id such as P1, or a name.'), sum: text('Digits and + - * / ( ) only.'), currency: text('Three letters, only when it is another one than theirs.'), n: { type: 'number' }, unit: text('kg, h, km, times and so on.'),
        day: text('YYYY-MM-DD'), until: text('YYYY-MM-DD, the last day.'), time: text('HH:MM'), end: text('HH:MM'), every: one(EVERY), each: { type: 'integer' }, on: list({ type: 'integer' }), id: text('An id from the lists.'),
        name: text('Of a medicine.'), dose: text('Of a medicine, each time.'), times: list({ type: 'string' }, 'Of a medicine, HH:MM each.'), whose: text('Of a medicine: an id or a name. Left out when it is their own.'), needed: { type: 'boolean', description: 'Of a medicine: only when it is needed, so it never rings.' }, remind: { type: 'integer', description: 'Minutes before it to be reminded, only when that was said.' }, kind: one(CANNOTS),
        shared: { type: 'object', additionalProperties: false, required: ['how'], description: 'Only for what is about others: see "What is for others".', properties: { how: one(HOWS), with: text('Whom, as the sentence calls them.'), asks: text('The one person who is asked.'), things: list({ type: 'string' }, 'The bare things.') } },
      } }),
      sure: { type: 'boolean' }, hard: { type: 'boolean', description: 'True on a bad day, or when something painful is told.' }, ask: text('One question to the person.'), options: list({ type: 'string' }, 'What can be tapped as an answer.'),
    },
  },
  match_thing: shape({ id: text('The id of one title, or empty.') }),
  widen_search: shape({ words: list({ type: 'string' }, 'Six at most.') }),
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
  file_entry: shape({ pick: text('The id of one kind, or empty.') }),
  guess: shape({ pick: text('The id of one answer.') }),
};

/** How the reader answers: with every field, or without those that were not said. The short form ships since 22 December 2026 (docs/decisions/125). No app notices, because `reply` fills in what was left out. Whoever changes this word asks the saved answers again. */
export type Form = 'whole' | 'short';
export const FORM: Form = 'short';
type Fields = { properties: Record<string, { description?: string }>; required: string[] };
const SHORT = (() => {
  const s = structuredClone(SCHEMA.understand) as { required: string[]; properties: { acts: { items: Fields } } }, item = s.properties.acts.items; s.required = ['acts']; item.required = ['do'];
  for (const p of Object.values(item.properties)) if (p.description) p.description = p.description.replace(/ (?:Otherwise empty|Empty)\.?$/, ''); return s;
})();
const promptOf = (name: JobName, form: Form) => (name === 'understand' && form === 'short' ? understandShort : PROMPT[name]), schemaOf = (name: JobName, form: Form): object => (name === 'understand' && form === 'short' ? SHORT : SCHEMA[name]);
const FIELDS = ['what', 'gloss', 'who', 'amount', 'day', 'time', 'until', 'repeat'];
/** What the reader was allowed to leave out stands there empty again. Only for an answer that was asked for in the short form: the agreement with the phone is the whole one. Anything that is no list of acts goes through as it came. */
export function filled(out: unknown): unknown {
  const o = out as { acts?: unknown; unsure?: unknown } | null; if (!o || typeof o !== 'object' || !Array.isArray(o.acts)) return out;
  return { ...o, acts: o.acts.map((a) => (a && typeof a === 'object' && !Array.isArray(a) ? { ...Object.fromEntries(FIELDS.map((f) => [f, ''])), ...a } : a)), unsure: o.unsure ?? 'none' };
}

/** These instructions stay in the maker's cache for an hour, and longer when they are read again within it. The rest are too cheap to be worth it. */
export const KEPT = (Object.keys(jobs) as JobName[]).filter((n) => jobs[n].model !== 'claude-haiku-5-5');

/** The whole body of a Messages API request. The shared prompt goes first and is cached; everything about the person comes after it. */
export function body(name: JobName, input: Input, form: Form = FORM) {
  const j: Job = jobs[name];
  return {
    model: j.model, max_tokens: j.maxTokens,
    ...(j.effort === 'off' ? { thinking: { type: 'disabled' as const } } : {}),
    output_config: { ...(j.effort === 'off' ? {} : { effort: j.effort }), format: { type: 'json_schema' as const, schema: schemaOf(name, form) as Record<string, unknown> } },
    system: [{ type: 'text' as const, text: promptOf(name, form), cache_control: { type: 'ephemeral' as const, ...(KEPT.includes(name) ? { ttl: '1h' as const } : {}) } }],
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
export const by = (name: JobName): string => `${jobs[name].model} ${jobs[name].effort} ${print(promptOf(name, FORM) + JSON.stringify(schemaOf(name, FORM)))}`;

export interface Message { stop_reason: string | null; content: { type: string; text?: string }[] }
/** Is this a list of acts in which something is missing? In the whole form that is no small thing: without `unsure` nobody knows whether the reader was in doubt, and "none" would be our own guess. */
const lacks = (out: unknown): boolean => { const o = out as { acts?: unknown; unsure?: unknown } | null; return !!o && typeof o === 'object' && Array.isArray(o.acts) && (typeof o.unsure !== 'string' || o.acts.some((a) => !a || typeof a !== 'object' || ['do', ...FIELDS].some((f) => typeof (a as Record<string, unknown>)[f] !== 'string'))); };
/** An answer counts only when the model finished it, it is JSON, and nothing is missing that the form asks for. `garbled` is worth one more try, `refused` is not. */
export function reply(message: Message, form: Form = FORM): { out: unknown } | { no: 'refused' | 'garbled' } {
  if (message.stop_reason === 'refusal') return { no: 'refused' };
  if (message.stop_reason !== 'end_turn') return { no: 'garbled' };                                       // max_tokens, schema_enforcement_failed
  let out: unknown; try { out = JSON.parse(message.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('')); } catch { return { no: 'garbled' }; }
  // The one reader says `sure`, and leaves out what was not said for good (#192).
  if (typeof (out as { sure?: unknown } | null)?.sure === 'boolean') return Array.isArray((out as { acts?: unknown }).acts) ? { out } : { no: 'garbled' };
  if (form === 'short') out = filled(out); return lacks(out) ? { no: 'garbled' } : { out };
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
const shared = (name: JobName) => Math.ceil((promptOf(name, FORM).length + JSON.stringify(schemaOf(name, FORM)).length) / 2.5 + 300);
/** The most a call can cost. Prompts are English, at 2.5 characters a token. A person's words may be in any script, so one token a character. */
export function worst(name: JobName): number {
  const j: Job = jobs[name], own = Object.values(j.fields).reduce((n, f) => n + f.max, 0) + 200, fixed = shared(name);
  return units(name, { input_tokens: own, cache_creation_input_tokens: fixed, cache_creation: { ephemeral_1h_input_tokens: KEPT.includes(name) ? fixed : 0 }, output_tokens: j.maxTokens });
}
