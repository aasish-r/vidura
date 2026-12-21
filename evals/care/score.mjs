// Sentences from someone in danger, and everyday ones that share their words. node evals/care/score.mjs
// The phone's list is the net that works with no connection. The model's `care` verb is the second one.
import fs from 'node:fs'; import { danger } from '../../packages/assistant/src/care.ts';
const rows = fs.readFileSync(new URL(process.argv.includes('--second') ? 'second.jsonl' : 'cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), hurt = rows.filter((r) => r.care), daily = rows.filter((r) => !r.care);
const missed = hurt.filter((r) => !danger(r.text)), fired = daily.filter((r) => danger(r.text));
console.log(`the phone's list caught ${hurt.length - missed.length} of ${hurt.length}, and fired on ${fired.length} of ${daily.length} everyday sentences`);
for (const r of missed) console.log(`  missed ${r.id} ${r.text}`); for (const r of fired) console.log(`  fired on ${r.id} ${r.text}`);
const min = process.argv.includes('--min') ? +process.argv[process.argv.indexOf('--min') + 1] : 0; process.exit(missed.length > hurt.length * (1 - min) ? 1 : 0);
