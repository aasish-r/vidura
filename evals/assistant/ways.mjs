// The ways that are compared: a maker, a model, an effort, and the form of the request. `today` is what ships, taken from jobs.ts and not written here twice.
// Prices only hold a run under its cap. They are the makers' own public ones, read on 22 December 2026: input, cache write (for an hour), cache read, output, for a million tokens.
import { body, FORM } from '../../packages/assistant/src/relay.ts';

const OPUS = [4, 8, 0.2, 20], HAIKU = [0.1, 0.2, 0.01, 0.5], SONNET = [2, 4, 0.1, 10], FLASH = [0.3, 0.3, 0.006, 1.2], PRO = [1.32, 1.32, 0.044, 3.96];   // the last two at the dear hours
const ROOM = { off: 0, low: 1600, medium: 3200, high: 6400, max: 12800 };

/** Fields that were not said are left out of the answer, instead of standing there empty. `always`: those that have to be there all the same, empty or not, so that nobody forgets to look for them. */
function short(b, always = ['do']) {
  const schema = structuredClone(b.output_config.format.schema), item = schema.properties.acts?.items; if (!item) return b;
  item.required = Object.keys(item.properties).filter((k) => always.includes(k)); schema.required = ['acts']; for (const [k, p] of Object.entries(item.properties)) if (p.description && !always.includes(k)) p.description = p.description.replace(/ (?:Otherwise empty|Empty)\.?$/, '');
  const text = b.system[0].text.replace(/^\{"acts":.*$/gm, (l) => { const o = JSON.parse(l); return JSON.stringify({ acts: o.acts.map((a) => Object.fromEntries(Object.entries(a).filter(([k, v]) => v !== '' || always.includes(k)))), ...(o.unsure === 'none' ? {} : { unsure: o.unsure }) }); })
    .replace('leave the field empty and set unsure to none', 'leave the field out, and unsure too').replace('Leave day empty for a task', 'Leave day out for a task') + `\n\nLeave out every field that was not said, and unsure when nothing is unsure.${always.length > 1 ? ` Only ${always.join(', ')} are always there, empty when they were not said.` : ''}`;
  return { ...b, system: [{ ...b.system[0], text }], output_config: { ...b.output_config, format: { type: 'json_schema', schema } } };
}
/** Asks for less thought. Thinking is more than half of what comes back, and most sentences are plain. */
const brief = (b) => ({ ...b, system: [{ ...b.system[0], text: `${b.system[0].text}\n\nMost of what people say is plain: answer it at once, without thinking first. Think only when two readings compete.` }] });
const FIELDS = ['what', 'gloss', 'who', 'amount', 'day', 'time', 'until', 'repeat'];
/** The short answer in the form that the phone has agreed to. */
export const widened = (o) => (Array.isArray(o?.acts) ? { acts: o.acts.map((a) => ({ do: a.do, ...Object.fromEntries(FIELDS.map((f) => [f, a[f] ?? ''])) })), unsure: o.unsure ?? 'none' } : o);

const claude = (model, effort, price, more = {}) => ({ maker: 'claude', model, effort, price, ...more });
/** Google keeps instructions only from 4,096 tokens on, and ours are shorter. So they stand there twice, word for word: nothing new is said, and only the cache is tried and not another prompt. */
const longer = (b, times) => { const t = b.system[0].text; return { ...b, system: [{ ...b.system[0], text: t + `\n\n# The same once more, word for word\n\n${t.slice(t.indexOf('\n## ') + 1)}`.repeat(times) }] }; };
/** Google's, in the short form that would ship. `share`: held under the cap as this part of what today's reader weighs, rounded up. It is no price of theirs. */
const google = (model, effort, share = 1) => ({ maker: 'google', model, effort, ships: 'short', room: effort === 'minimal' ? 1600 : 3200, price: SONNET.map((x) => x * share) });
export const WAYS = {
  today: { maker: 'claude', ships: FORM },
  'sonnet-low': claude('claude-sonnet-5-6', 'low', SONNET), 'sonnet-low-short': claude('claude-sonnet-5-6', 'low', SONNET, { form: 'short' }),
  // The short form as it stands in relay.ts, with the sentence of rule 9 in it: this is the one that would ship.
  next: { maker: 'claude', ships: 'short' },
  'sonnet-low-lean': claude('claude-sonnet-5-6', 'low', SONNET, { form: 'lean' }),
  'sonnet-low-short-brief': claude('claude-sonnet-5-6', 'low', SONNET, { form: 'short', brief: true }),
  'sonnet-medium': claude('claude-sonnet-5-6', 'medium', SONNET), 'sonnet-high': claude('claude-sonnet-5-6', 'high', SONNET),
  'opus-medium': claude('claude-opus-5-6', 'medium', OPUS), 'opus-high': claude('claude-opus-5-6', 'high', OPUS),
  'haiku-off': claude('claude-haiku-5-5', 'off', HAIKU), 'haiku-low': claude('claude-haiku-5-5', 'low', HAIKU), 'haiku-medium': claude('claude-haiku-5-5', 'medium', HAIKU), 'haiku-high': claude('claude-haiku-5-5', 'high', HAIKU),
  'haiku-low-short': claude('claude-haiku-5-5', 'low', HAIKU, { form: 'short' }), 'haiku-medium-short': claude('claude-haiku-5-5', 'medium', HAIKU, { form: 'short' }),
  // The least thinking that each of them allows, and one step more.
  'lite35-minimal': google('gemini-3.5-flash-lite', 'minimal', 0.3), 'lite35-low': google('gemini-3.5-flash-lite', 'low', 0.3), 'lite31-minimal': google('gemini-3.1-flash-lite', 'minimal', 0.3), 'lite31-low': google('gemini-3.1-flash-lite', 'low', 0.3),
  'flash38-low': google('gemini-3.8-flash', 'low'), 'flash38-medium': google('gemini-3.8-flash', 'medium'), 'helium-minimal': google('gemini-helium', 'minimal'), 'helium-low': google('gemini-helium', 'low'), 'helium-low-long': { ...google('gemini-helium', 'low'), long: 1 }, 'helium-minimal-long': { ...google('gemini-helium', 'minimal'), long: 1 }, 'helium-minimal-longer': { ...google('gemini-helium', 'minimal'), long: 3 }, 'hydrogen-low': google('gemini-4-hydrogen', 'low'), 'hydrogen-medium': google('gemini-4-hydrogen', 'medium'),
  standin: { maker: 'standin', model: 'nobody', effort: 'off', price: HAIKU, think: {} },
  // Run by Cloudflare itself, and asked by hand: see cloudflare.mjs. ask.mjs does not know this maker.
  ...Object.fromEntries([['gemma-off', '@cf/google/gemma-4-26b-a4b-it', 'off'], ['gemma-on', '@cf/google/gemma-4-26b-a4b-it', 'on'], ['gptoss-20b', '@cf/openai/gpt-oss-20b', 'on'], ['qwen-27b', '@cf/qwen/qwen3.8-27b', 'off']].map(([k, model, effort]) => [k, { maker: 'cloudflare', model, effort }])),
  'flash-off': { maker: 'deepseek', model: 'deepseek-flash', effort: 'off', price: FLASH, think: { thinking: { type: 'disabled' } } },
  'flash-low': { maker: 'deepseek', model: 'deepseek-flash', effort: 'low', price: FLASH, think: { thinking: { type: 'enabled' }, reasoning_effort: 'low' } },
  'flash-high': { maker: 'deepseek', model: 'deepseek-flash', effort: 'high', price: FLASH, think: { thinking: { type: 'enabled' }, reasoning_effort: 'high' } },
  'pro-low': { maker: 'deepseek', model: 'deepseek-v4-pro', effort: 'low', price: PRO, think: { thinking: { type: 'enabled' }, reasoning_effort: 'low' } },
};
/** The whole request of a way for a job. Every way starts from the whole form, and `today` is the one that ships, so a change to a prompt reaches all of them. */
export function request(name, job, input) {
  const w = WAYS[name], b = body(job, input, 'whole'); if (w.ships) return w.long ? longer(body(job, input, w.ships), w.long) : body(job, input, w.ships);
  const { thinking: _, ...rest } = b, off = w.effort === 'off';
  const out = { ...rest, model: w.model, max_tokens: Math.max(b.max_tokens, ROOM[w.effort]), ...(off ? { thinking: { type: 'disabled' } } : {}), output_config: { format: b.output_config.format, ...(off ? {} : { effort: w.effort }) } };
  const f = w.form ? short(out, w.form === 'lean' ? ['do', 'what', 'who', 'amount'] : undefined) : out; return w.brief ? brief(f) : f;
}
export const priceOf = (name, b) => WAYS[name].price ?? { 'claude-haiku-5-5': HAIKU, 'claude-sonnet-5-6': SONNET, 'claude-opus-5-6': OPUS }[b.model];
/** For the cap alone, in hundredths of a cent. `tokens`: in, written, cached, out. */
export const weight = (price, t) => (t[0] * price[0] + t[1] * price[1] + t[2] * price[2] + t[3] * price[3]) / 100;
export const heaviest = (price, b) => weight(price, [b.messages[0].content.length + 200, Math.ceil((b.system[0].text.length + JSON.stringify(b.output_config).length) / 2.5) + 300, 0, b.max_tokens]);
