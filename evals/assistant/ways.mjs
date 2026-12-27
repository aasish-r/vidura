// The ways that are compared: a maker, a model and an effort. `today` is what ships, taken from jobs.ts and not written here twice.
// Prices only hold a run under its cap. They are the makers' own public ones, read on 22 December 2026: input, cache write (for an hour), cache read, output, for a million tokens.
import { body } from '../../packages/assistant/src/relay.ts';

const OPUS = [4, 8, 0.2, 20], HAIKU = [0.1, 0.2, 0.01, 0.5], SONNET = [2, 4, 0.1, 10], FLASH = [0.3, 0.3, 0.006, 1.2], PRO = [1.32, 1.32, 0.044, 3.96];   // the last two at the dear hours
const ROOM = { off: 0, minimal: 0, low: 1600, medium: 3200, high: 6400, max: 12800 };

const claude = (model, effort, price, more = {}) => ({ maker: 'claude', model, effort, price, ...more });
/** `share`: held under the cap as this part of what one answer weighs, rounded up. It is no price of theirs. */
const google = (model, effort, share = 1) => ({ maker: 'google', model, effort, room: effort === 'minimal' ? 1600 : 3200, price: SONNET.map((x) => x * share) });
export const WAYS = {
  today: { maker: 'claude', ships: true },
  'sonnet-low': claude('claude-sonnet-5-6', 'low', SONNET),
  'sonnet-medium': claude('claude-sonnet-5-6', 'medium', SONNET), 'sonnet-high': claude('claude-sonnet-5-6', 'high', SONNET),
  'opus-medium': claude('claude-opus-5-6', 'medium', OPUS), 'opus-high': claude('claude-opus-5-6', 'high', OPUS),
  'haiku-off': claude('claude-haiku-5-5', 'off', HAIKU), 'haiku-low': claude('claude-haiku-5-5', 'low', HAIKU), 'haiku-medium': claude('claude-haiku-5-5', 'medium', HAIKU), 'haiku-high': claude('claude-haiku-5-5', 'high', HAIKU),
  // The least thinking that each of them allows, and one step more.
  'lite35-minimal': google('gemini-3.5-flash-lite', 'minimal', 0.3), 'lite35-low': google('gemini-3.5-flash-lite', 'low', 0.3), 'lite31-minimal': google('gemini-3.1-flash-lite', 'minimal', 0.3), 'lite31-low': google('gemini-3.1-flash-lite', 'low', 0.3),
  'flash38-low': google('gemini-3.8-flash', 'low'), 'flash38-medium': google('gemini-3.8-flash', 'medium'), 'helium-minimal': google('gemini-helium', 'minimal'), 'helium-low': google('gemini-helium', 'low'), 'hydrogen-low': google('gemini-4-hydrogen', 'low'), 'hydrogen-medium': google('gemini-4-hydrogen', 'medium'),
  standin: { maker: 'standin', model: 'nobody', effort: 'off', price: HAIKU, think: {} },
  'flash-off': { maker: 'deepseek', model: 'deepseek-flash', effort: 'off', price: FLASH, think: { thinking: { type: 'disabled' } } },
  'flash-low': { maker: 'deepseek', model: 'deepseek-flash', effort: 'low', price: FLASH, think: { thinking: { type: 'enabled' }, reasoning_effort: 'low' } },
  'flash-high': { maker: 'deepseek', model: 'deepseek-flash', effort: 'high', price: FLASH, think: { thinking: { type: 'enabled' }, reasoning_effort: 'high' } },
  'pro-low': { maker: 'deepseek', model: 'deepseek-v4-pro', effort: 'low', price: PRO, think: { thinking: { type: 'enabled' }, reasoning_effort: 'low' } },
};
/** The whole request of a way for a job. `today` is the one that ships, and every other way starts from it, so a change to a prompt reaches all of them. */
export function request(name, job, input) {
  const w = WAYS[name], b = body(job, input); if (w.ships) return b;
  const { thinking: _, ...rest } = b, off = w.effort === 'off';
  return { ...rest, model: w.model, max_tokens: Math.max(b.max_tokens, ROOM[w.effort]), ...(off ? { thinking: { type: 'disabled' } } : {}), output_config: { format: b.output_config.format, ...(off ? {} : { effort: w.effort }) } };
}
export const priceOf = (name, b) => WAYS[name].price ?? { 'claude-haiku-5-5': HAIKU, 'claude-sonnet-5-6': SONNET, 'claude-opus-5-6': OPUS }[b.model];
/** For the cap alone, in hundredths of a cent. `tokens`: in, written, cached, out. */
export const weight = (price, t) => (t[0] * price[0] + t[1] * price[1] + t[2] * price[2] + t[3] * price[3]) / 100;
export const heaviest = (price, b) => weight(price, [b.messages[0].content.length + 200, Math.ceil((b.system[0].text.length + JSON.stringify(b.output_config).length) / 2.5) + 300, 0, b.max_tokens]);
