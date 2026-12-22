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
export const MAKERS = {
  deepseek: { url: 'https://api.deepseek.com/chat/completions', key: 'DEEPSEEK_API_KEY', ...chat },
  // Answers by itself, so that the adapter can be tried without a key and without the net.
  standin: { ...chat, answer: () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"acts":[{"do":"words","what":"a word","gloss":"","who":"","amount":"","day":"","time":"","until":"","repeat":""}],"unsure":"none"}' } }], usage: { prompt_tokens: 100, prompt_cache_hit_tokens: 60, completion_tokens: 10 } }) },
};
export async function askMaker(w, b, signal) {
  const m = MAKERS[w.maker], req = m.ask(b, w); let got;
  if (m.answer) got = m.answer(req);
  else {
    const r = await fetch(m.url, { method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env[m.key]}` }, body: JSON.stringify(req) });
    if (!r.ok) throw new Error(`${w.maker} answered ${r.status}`);              // never the body: it could repeat what was sent
    got = await r.json();
  }
  return m.read(got, b.output_config.format.schema);
}
