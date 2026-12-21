// Builds the request for the `understand` job exactly as the phone would: masked, with nothing from her records.
import fs from 'node:fs';
import { mask, sealed, leaks } from '../../spikes/r4/mask.mjs';
const here = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const prompt = here('prompts/understand.md'), schema = JSON.parse(here('schemas/understand.json'));
const MODEL = { // thinking off for speed where it is allowed; the lowest effort where it is not
  'claude-haiku-5-5': { thinking: { type: 'disabled' } },
  'claude-sonnet-5-5': { thinking: { type: 'between_tools' }, output_config: { effort: 'low' } },
  'claude-sonnet-5-6': { output_config: { effort: 'low' } },
  'claude-opus-5-5': { output_config: { effort: 'low' } } };
export function build(c, world, model) {
  if (!MODEL[model]) throw new Error('not a model this product may use: ' + model);
  if (sealed(c.text).length) return { local: 'seal' };
  const now = new Date(c.now || world.now), ctx = c.context ? Object.values(c.context).join('. ') : '';
  const said = mask(c.text, world), last = ctx ? mask(ctx, world).text : 'nothing';
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(now);
  const user = [`now: ${day}`, `working hours: ${world.hours}`, `usual currency: ${world.currency}`, `stand-ins: ${said.legend.join('; ') || 'none'}`, `just before this: ${last}`, `said: ${said.text}`].join('\n');
  const found = leaks(user, world); if (found.length) return { local: 'blocked', found };
  const { output_config = {}, ...rest } = MODEL[model];
  return { map: said.map, masked: said.text, body: { model, max_tokens: 1500, ...rest,
    system: [{ type: 'text', text: prompt, cache_control: { type: 'ephemeral' } }],
    output_config: { ...output_config, format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: user }] } };
}
