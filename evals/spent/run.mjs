// "Aaj 340 udaa diye canteen mein": what the phone alone makes of money that went, in everyday words. No model, no key, no cost.
// node evals/spent/run.mjs [--first | --second] [--show] [--check]      The sentences were written by a helper that had not seen the rules.
//   spent   it says plainly that the sum was spent: filed with this sum. Filed with another one is the worst that can happen
//   maybe   a number that could be a sum: asked about, and never filed by itself
//   no      no money that was spent: nothing filed and nothing asked
import fs from 'node:fs';
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { read } from '../../packages/assistant/src/reader.ts';
import { maybeSpent, spentOn } from '../../packages/assistant/src/spent.ts';
const EXPECTED = { wrong: 0, filedMaybe: 5, filedNo: 0, askedNo: 0, spent: 129, askedMaybe: 42 };
const show = process.argv.includes('--show'), rows = (process.argv.includes('--first') ? ['fresh'] : process.argv.includes('--second') ? ['second'] : ['fresh', 'second']).map((f) => fs.readFileSync(new URL(`${f}.jsonl`, import.meta.url), 'utf8').trim()).join('\n').trim().split('\n').map((l) => JSON.parse(l)), by = {}, n = { spent: 0, wrong: 0, asked: 0, silent: 0, filedMaybe: 0, askedMaybe: 0, filedNo: 0, askedNo: 0 };
for (const r of rows) {
  const old = read(r.text, { today: '2026-12-17' })?.acts, a = spentOn(r.text) ?? (old?.length === 1 && old[0].do === 'spend' ? old[0] : null), q = a ? undefined : maybeSpent(r.text), sum = a && parseAmount(a.amount)?.minor / 100, k = `${r.lang} ${r.kind}`; by[k] ??= [0, 0]; by[k][1]++;
  const say = (what) => { if (show) console.log(`  ${what.padEnd(16)} ${r.lang} ${r.text}${a ? ` => ${sum} ${a.what} ${a.day}` : q ? ` => ${q.minor / 100}?` : ''}${r.note ? `   (${r.note})` : ''}`); };
  if (r.kind === 'spent') { if (a && sum === r.amount) { n.spent++; by[k][0]++; } else if (a) { n.wrong++; say('WRONG SUM'); } else if (q) { n.asked++; say(q.minor === r.amount * 100 ? 'only asked' : 'ASKED WRONG'); } else { n.silent++; say('not read'); } }
  else if (r.kind === 'maybe') { if (a) { n.filedMaybe++; say('FILED'); } else if (q) { n.askedMaybe++; by[k][0]++; } else say('not asked'); }
  else if (a) { n.filedNo++; say('FILED, NO MONEY'); } else if (q) { n.askedNo++; say('ASKED FOR NOTHING'); } else by[k][0]++;
}
const all = (k) => rows.filter((r) => r.kind === k).length;
console.log(`spent: ${n.spent} of ${all('spent')} filed with the right sum, ${n.asked} asked about, ${n.silent} not read, ${n.wrong} with a wrong sum\nmaybe: ${n.askedMaybe} of ${all('maybe')} asked about, ${n.filedMaybe} filed by itself\nno: ${n.askedNo} of ${all('no')} asked for nothing, ${n.filedNo} filed\n  ${Object.entries(by).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ')}`);
if (process.argv.includes('--check')) { let bad = false; for (const k of ['wrong', 'filedMaybe', 'filedNo', 'askedNo']) if (n[k] > EXPECTED[k]) { bad = true; console.log(`  WORSE: ${k} is ${n[k]}, and was ${EXPECTED[k]}`); } for (const k of ['spent', 'askedMaybe']) if (n[k] < EXPECTED[k]) { bad = true; console.log(`  WORSE: ${k} is ${n[k]}, and was ${EXPECTED[k]}`); } process.exit(bad ? 1 : 0); }
