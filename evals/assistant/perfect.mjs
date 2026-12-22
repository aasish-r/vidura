// A model that reads everything right, in the place of the real one: what is wrong then is our own code. No key, no cost.
// node evals/assistant/perfect.mjs [--set all]
import { danger } from '../../packages/assistant/src/care.ts'; import { Mask, sealed } from '../../packages/assistant/src/mask.ts'; import { understand } from '../../packages/assistant/src/turn.ts';
import { jsonl, kept, phone, world } from './phone.mjs'; import { score } from './score.mjs';
import fs from 'node:fs'; const set = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : 'all';
const all = [...fs.readdirSync(new URL('cases', import.meta.url)).flatMap((f) => jsonl(`cases/${f}`)), ...jsonl('fresh/cases.jsonl'), ...['used', 'used3', 'used4'].flatMap((s) => kept(s, 'cases.jsonl').map((c) => ({ ...c, set: s })))].filter((c) => set === 'all' || c.set === set);
let right = 0, n = 0;
for (const c of all) {
  if (c.expect.local || danger(c.text) || sealed(c.text).length || c.expect.acts.some((a) => a.do.includes('care'))) continue; n++;
  const mask = {}, h = phone(async () => ({ ok: true, out: { acts: c.expect.acts.map((w) => ({ do: w.do[0], what: c.expect.unsure === 'what' ? '' : mask.m.hide(w.what?.[0] || 'x'), gloss: '', who: w.who ? mask.m.hide(w.who) : '', amount: w.amount == null ? '' : mask.m.hide(`${w.amount} ${w.currency ?? ''}`.trim()), day: w.day || '', time: w.time || '', until: w.until || '', repeat: w.repeat || '' })), unsure: c.expect.unsure || 'none' } }), c); mask.m = new Mask(h.me);
  const r = await understand(c.text, h, mask.m, []), out = 'reading' in r ? r.reading : { acts: [], unsure: 'none' }, s = score(c, out, c.world ?? world); if (s.ok) right++; else console.log(`  ${c.id} ${JSON.stringify(c.text)}: ${s.bad.join('; ')} ${r.why ?? JSON.stringify(out.acts.map((a) => [a.do, a.what, a.amount, a.day]))}`);
}
console.log(`a perfect model, our code: ${right} of ${n} right`);
