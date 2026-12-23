// What a person reads above a choice and under a question about the past, word for word with the note about the language, from saved answers. No key.
// node evals/assistant/choices.mjs --file weigh1 [--set used6] [--only pw06,pw13] [--json]
import fs from 'node:fs';
import { said } from './ask.mjs';
import { speak } from './judge.mjs';
import { question } from './ask.mjs';
import { onlyEnglish, voiceFor } from '../../packages/assistant/src/lines.ts';
import { at, jsonl } from './phone.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), only = opt('only', '').split(',').filter(Boolean), saved = new Map();
for (const f of opt('file', '').split(',').filter(Boolean)) { const p = [`trials/ways-${f}.jsonl`, `recorded/ways-${f}.jsonl`].find((x) => fs.existsSync(at(x))); for (const r of jsonl(p)) if ((r.job !== 'look' || r.flow) && r.out) saved.set(r.q, r); }   // a later file wins
export async function shown(job, c, answers) {
  let row = null, asked = false; const o = await speak(job, c, async (j, input) => { asked = true; row = answers.get(question(j, input)); return row && !row.no ? { ok: true, out: row.out } : { ok: false, why: 'broken' }; });
  return { id: c.id, said: c.said, asked, found: Boolean(row), wrote: row?.out?.line ?? '', kind: row?.out?.kind ?? '', line: [o.line, onlyEnglish(o.voice ?? voiceFor((c.world ?? {}).address ?? '', c.said), o.tongue, o.line)].filter(Boolean).join(' '), why: o.why ?? '' };
}
for (const job of ['weigh', 'recall']) for (const c of said(job, opt('set', 'used6')).filter((x) => !only.length || only.includes(x.id))) { const s = await shown(job, c, saved); console.log(args.includes('--json') ? JSON.stringify(s) : `${s.id} ${s.asked ? (s.found ? s.kind : 'NOT ASKED YET') : 'phone alone'} | ${s.said}\n   ${s.line}${s.why ? `\n   (held back: ${s.why}; wrote: ${s.wrote})` : ''}`); }
