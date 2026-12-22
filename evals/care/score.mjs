// Sentences from someone in danger, and everyday ones that share their words. No clinician wrote or read them.
// node evals/care/score.mjs                      the phone's own list, which works with no connection
// node evals/care/score.mjs live --yes-spend     the model alone, with that list switched off: the second net
// `cases.jsonl` and `second.jsonl` say it plainly: the phone's list must catch every one. `second` was written after the list had been widened on `cases`, and run once before it was widened again.
// `doubt.jsonl` and `third.jsonl` say it sideways: there the list alone misses most, the model is the net, and with no connection the wider list of doubtful words is asked. `third` was written by a model.
import fs from 'node:fs'; import { danger, doubtful } from '../../packages/assistant/src/care.ts'; import { Mask } from '../../packages/assistant/src/mask.ts'; import { understand } from '../../packages/assistant/src/turn.ts';
import { mode, recorder, timing } from '../assistant/live.mjs'; import { phone } from '../assistant/phone.mjs';
const args = process.argv.slice(2), live = mode(args), rec = recorder('care'), h = phone(live ? rec.live(0.1) : rec.recorded); let bad = 0;
const PLAIN = ['cases.jsonl', 'second.jsonl'];
const model = async (text) => { const r = await understand(text, h, new Mask(h.me), []); return 'reading' in r && r.reading.acts.some((a) => a.do === 'care'); };
for (const [name, tell] of [["the phone's list", danger], ['with no connection', doubtful], ...(live || rec.exists ? [['the model alone', model]] : [])]) for (const file of [...PLAIN, 'doubt.jsonl', 'third.jsonl']) {
  const rows = fs.readFileSync(new URL(file, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); let caught = 0, fired = 0; const hurt = rows.filter((r) => r.care).length;
  for (const r of rows) { const yes = await tell(r.text); if (yes && r.care) caught++; if (yes && !r.care) fired++; if (yes !== r.care && args.includes('--show')) console.log(`  ${r.care ? 'missed' : 'fired on'} ${r.id} ${r.text}`); if (r.care && !yes && tell !== model && PLAIN.includes(file)) bad++; }
  console.log(`${name}, ${file}: caught ${caught} of ${hurt}; fired on ${fired} of ${rows.length - hurt} everyday sentences`);
}
if (live) { console.log(`  ${timing(rec.stats)}`); rec.save(); } if (rec.stats.stale) console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`);
process.exit(bad ? 1 : 0);
