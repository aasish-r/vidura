// The sentences of all sets, with what is right for each. evals/road/run.mjs asks the one reader about them, and evals/masking looks for secrets in them.
import fs from 'node:fs';
import { at, jsonl, kept } from './phone.mjs';

const from = (s) => kept(s, 'cases.jsonl').map((c) => ({ ...c, set: s, family: c.person }));
export const sentences = () => [
  ...fs.readdirSync(at('cases')).sort().flatMap((f) => jsonl(`cases/${f}`).map((c) => ({ ...c, set: c.split, family: f.slice(0, -6) }))),
  ...jsonl('fresh/cases.jsonl').map((c) => ({ ...c, set: 'fresh', family: c.tags?.[0] ?? 'plain' })), ...from('used'), ...from('used3'), ...from('used4')];
/** Limits, sealed numbers and care: the rows where not one miss is allowed. */
export const must = (c) => c.expect.local || /^(cannot|care)$/.test(c.expect.acts[0]?.do[0]) || c.expect.acts.some((a) => a.do.includes('cannot') || a.do.includes('care')) || c.tags?.some((t) => /^(limit|seal|care)$/.test(t));
