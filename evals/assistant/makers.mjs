// Other makers' models, for comparison in the evals and nowhere else: nothing in packages/ or workers/ knows them. Invented sentences only.
// A new maker is one entry: where, how a request is built, how an answer is read. No package: plain fetch. The address stands here and cannot be given from outside.
// The name of the product is taken out of what they get.
import { reply } from '../../packages/assistant/src/relay.ts';

/** Does an answer have exactly the agreed form? For makers that do not enforce it. Knows what relay.ts uses: objects, lists, strings, and a closed list of values. */
export function fits(schema, x) {
  if (schema.type === 'object') return typeof x === 'object' && x !== null && !Array.isArray(x) && schema.required.every((k) => Object.hasOwn(x, k)) && Object.entries(x).every(([k, v]) => Object.hasOwn(schema.properties, k) && fits(schema.properties[k], v));
  if (schema.type === 'array') return Array.isArray(x) && x.every((v) => fits(schema.items, v));
  return typeof x === 'string' && (!schema.enum || schema.enum.includes(x));
}
export const nameless = (s) => s.replace(/, a personal assistant named after the counsellor in the Mahabharata who told/g, ', a personal assistant in the manner of a counsellor who told').replace(/vidura/gi, 'Assistant');

const chat = { // the form most others have copied. `b` is the request as our relay would send it to today's maker
  ask: (b, w) => ({
    model: w.model, max_tokens: b.max_tokens, stream: false, ...w.think,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: nameless(`${b.system[0].text}\n\n## The answer\n\nOne json object of exactly this form, every field present, and nothing around it:\n${JSON.stringify(b.output_config.format.schema)}`) },
      { role: 'user', content: nameless(b.messages[0].content) },
    ],
  }),
  /** Into what `reply` knows, and tokens as [in, written, cached, out, thought]. */
  read(m, schema) {
    const c = m.choices?.[0], u = m.usage ?? {}, cached = u.prompt_cache_hit_tokens ?? u.prompt_tokens_details?.cached_tokens ?? 0;
    const stop = c?.finish_reason === 'stop' ? 'end_turn' : c?.finish_reason === 'content_filter' ? 'refusal' : 'max_tokens';
    let r = reply({ stop_reason: stop, content: [{ type: 'text', text: c?.message?.content ?? '' }] }, schema.properties.acts && !schema.required.includes('unsure') ? 'short' : 'whole');
    if ('out' in r && !fits(schema, r.out)) r = { no: 'garbled' };
    return { ...r, tokens: [(u.prompt_tokens ?? 0) - cached, 0, cached, u.completion_tokens ?? 0, u.completion_tokens_details?.reasoning_tokens ?? 0] };
  },
};
/** Google's Interactions API, as its own pages describe it on 22 December 2026. The answer is held to the schema by the maker. `store: false`: they keep no conversation. No tools, no files.
 *  The thinking has a level and cannot be switched off; what it takes counts towards `max_output_tokens`, and its tokens stand beside the answer's and not in them. */
const google = {
  headers: () => ({ 'x-goog-api-key': process.env.GEMINI_API_KEY, 'api-revision': '2026-05-20' }),
  ask: (b, w) => ({
    model: w.model, store: false, system_instruction: nameless(b.system[0].text), input: nameless(b.messages[0].content),
    generation_config: { thinking_level: w.effort, max_output_tokens: Math.max(b.max_tokens, w.room) },
    response_format: { type: 'text', mime_type: 'application/json', schema: JSON.parse(nameless(JSON.stringify(b.output_config.format.schema))) },
  }),
  /** What was wrong with the form of a request: the maker's word for it and the names of fields, without anything that stood in quotation marks. */
  why: (e) => String(e?.error?.message ?? '').replaceAll(process.env.GEMINI_API_KEY || '\0', '').replace(/(["'`])(?:(?!\1).){25,}\1/gs, '…').slice(0, 140),
  read(m, schema) {
    const u = m.usage ?? {}, cached = u.total_cached_tokens ?? 0, thought = u.total_thought_tokens ?? 0, text = (m.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const stop = m.status === 'completed' ? (text ? 'end_turn' : 'refusal') : m.status === 'incomplete' ? 'max_tokens' : 'refusal';
    let r = reply({ stop_reason: stop, content: [{ type: 'text', text }] }, schema.properties.acts && !schema.required.includes('unsure') ? 'short' : 'whole');
    if ('out' in r && !fits(schema, r.out)) r = { no: 'garbled' };
    return { ...r, tokens: [(u.total_input_tokens ?? 0) - cached, 0, cached, (u.total_output_tokens ?? 0) + thought, thought] };
  },
};
export const MAKERS = {
  google: { url: 'https://generativelanguage.googleapis.com/v1beta/interactions', key: 'GEMINI_API_KEY', ...google },
  deepseek: { url: 'https://api.deepseek.com/chat/completions', key: 'DEEPSEEK_API_KEY', ...chat },
  // Answers by itself, so that the adapter can be tried without a key and without the net.
  standin: { ...chat, answer: () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"acts":[{"do":"words","what":"a word","gloss":"","who":"","amount":"","day":"","time":"","until":"","repeat":""}],"unsure":"none"}' } }], usage: { prompt_tokens: 100, prompt_cache_hit_tokens: 60, completion_tokens: 10 } }) },
};
export async function askMaker(w, b, signal) {
  const m = MAKERS[w.maker], req = m.ask(b, w); let got;
  if (m.answer) got = m.answer(req);
  else {
    const r = await fetch(m.url, { method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json', ...(m.headers ? m.headers() : { authorization: `Bearer ${process.env[m.key]}` }) }, body: JSON.stringify(req) });
    if (!r.ok) throw new Error(`${w.maker} answered ${r.status}${/^40[0-4]$/.test(r.status) && m.why ? ` ${m.why(await r.json().catch(() => ({})))}` : ''}`);   // never the body: it could repeat what was sent
    got = await r.json();
  }
  return m.read(got, b.output_config.format.schema);
}
