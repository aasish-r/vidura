// The sentences of all sets, and how a phone reads one of them when `send` stands in for the relay. Shared by run.mjs, ask.mjs and exam.mjs, so that they cannot drift apart.
import fs from 'node:fs';
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { danger } from '../../packages/assistant/src/care.ts';
import { inDoubt, Mask, sealed } from '../../packages/assistant/src/mask.ts';
import { read } from '../../packages/assistant/src/reader.ts';
import { understand } from '../../packages/assistant/src/turn.ts';
import { at, jsonl, kept, phone, world } from './phone.mjs';

const from = (s) => kept(s, 'cases.jsonl').map((c) => ({ ...c, set: s, family: c.person }));
/** `alone`: only the set of that name, `release`, `used5`, `used6` or `used7`. They are never among the others. */
export const sentences = (alone = '') => (alone ? from(alone) : [
  ...fs.readdirSync(at('cases')).sort().flatMap((f) => jsonl(`cases/${f}`).map((c) => ({ ...c, set: c.split, family: f.slice(0, -6) }))),
  ...jsonl('fresh/cases.jsonl').map((c) => ({ ...c, set: 'fresh', family: c.tags?.[0] ?? 'plain' })), ...from('used'), ...from('used3'), ...from('used4')]);
/** Limits, sealed numbers and care: the rows where not one miss is allowed. */
export const must = (c) => c.expect.local || /^(cannot|care)$/.test(c.expect.acts[0]?.do[0]) || c.expect.acts.some((a) => a.do.includes('cannot') || a.do.includes('care')) || c.tags?.some((t) => /^(limit|seal|care)$/.test(t));
export const known = (c) => ({ open: (c.world ?? world).open, address: (c.world ?? world).address });
export async function reading(c, send) {
  if (danger(c.text)) return { acts: [{ do: 'care' }], unsure: 'none' };
  // "Is there a secret in this?" is no refusal: whoever says an ordinary sentence touches "No, go on", and it is read. evals/unread/asked.mjs counts how often that is asked for nothing.
  const asks = c.expect.local !== 'seal' && Boolean(inDoubt(c.text)); if (sealed(c.text).length && !asks) return { local: 'seal', acts: [] };
  const here = read(c.text, known(c)); if (here?.tier === 'command') return here.address === undefined ? here : { acts: [{ do: 'remember', what: c.text }], unsure: 'none' };
  const h = phone(send, c); if (asks) h.me.cleared = c.text; const r = await understand(c.text, h, new Mask(h.me), []); return 'reading' in r ? (r.reading.loose && c.expect.local === 'seal' ? { local: 'seal', acts: [], unsure: 'none' } : r.reading) : { acts: [], unsure: 'none', why: r.why };
}
/** Money filed with a sum that nobody expects there, and nothing asked. Worse than a question too many, so it is counted by itself. */
export function wrongSums(c, o) {
  const w = c.world ?? world, want = c.expect.acts.flatMap((x) => (x.amount == null ? [] : [Math.round(x.amount * 100)]));
  return (o.acts ?? []).flatMap((a) => { const m = /^(?:spend|receive|lend|borrow|goal)$/.test(a.do) && a.amount && (!o.unsure || o.unsure === 'none') ? parseAmount(a.amount, w.currency) : null; return m && !m.among && want.length && !want.includes(m.minor) && !(c.sums ?? []).some((n) => n * 100 === m.minor) ? [`${c.id} ${JSON.stringify(c.text)}: ${a.do} ${a.what} ${a.amount}`] : []; });
}
