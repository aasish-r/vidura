// The two jobs that write a line: does it hold only ids for figures, give no advice, and choose the right facts?
// node evals/assistant/spoken.mjs [gold|recorded|live] [--set release] [--times 1] [--show] [--samples] [--min 0.9]
//   gold       a good line written by hand for each release case: proves the cases, the phone's checks and the scorer agree
//   --samples  writes every line of the first round to samples.md, for a person to read. Code cannot tell whether a sentence is kind.
import fs from 'node:fs';
import { Mask } from '../../packages/assistant/src/mask.ts';
import { tongue } from '../../packages/assistant/src/lines.ts';
import { recall, weigh } from '../../packages/assistant/src/speak.ts';
import { mode, recorder, timing } from './live.mjs';
import { at, jsonl, phone, release, world } from './phone.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = mode(args), gold = args.includes('gold'), other = gold || opt('set', '') === 'release', rec = recorder('spoken'), times = +opt('times', '1');
if (!live && !gold && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(0); }
const send = live ? rec.live(+opt('max-dollars', '0.60')) : rec.recorded, samples = [];
const has = (line, words) => words.some((w) => line.toLowerCase().includes(w.toLowerCase()));

let failed = false;
for (let round = 1; round <= times; round++) {
  const tally = { weigh: [0, 0, 0], recall: [0, 0, 0] };                               // right, held by the checks, all
  for (const [job, file] of [['weigh', 'weigh.jsonl'], ['recall', 'recall.jsonl']]) for (const c of other ? release(file) : jsonl(file)) {
    let raw = ''; const h = phone(async (j, i) => { const r = gold ? { ok: true, out: c.gold } : await send(j, i); if (r.ok) raw = String(r.out?.line ?? ''); return r; }, c), mask = new Mask(h.me), v = { address: (c.world ?? world).address, lang: tongue(c.said) }, e = c.expect, bad = [];
    const o = job === 'weigh' ? await weigh(c.said, { facts: c.facts, ways: c.ways, tender: c.tender, ...(c.earlier ? { earlier: { id: 's', text: c.earlier } } : {}) }, h, mask, h.send, v) : await recall(c.said, c, h, mask, h.send, v);
    if (o.why) bad.push(`held back: ${o.why}`);
    if (e.says && !e.says.some((id) => raw.includes(`{${id}}`))) bad.push(`says none of ${e.says}`);
    if (e.not?.some((id) => raw.includes(`{${id}}`))) bad.push(`should not say ${e.not}`);
    if (e.mentions && !has(o.line, e.mentions)) bad.push(`does not mention ${e.mentions}`);
    if (e.lang === 'hi' && !/\b(hai|hain|ho|ka|ki|ke|se|ko|nahi|tak|tha|thi|mein|liye|jayega|hue|hua|pe|par|lene)\b/i.test(o.line)) bad.push('not in Hinglish');
    if (job === 'weigh') { if (o.lead !== e.lead) bad.push(`leads with ${o.lead}`); if (e.yes && !e.yes.some((id) => o.yes.slice(0, 2).includes(id))) bad.push(`a yes should first cost ${e.yes}, not ${o.yes.slice(0, 2)}`); if (e.no && !e.no.some((id) => o.no.slice(0, 2).includes(id))) bad.push(`a no should cost ${e.no}`); if (c.quote && !o.quote) bad.push('their own words were left out'); }
    else { if (e.show && !e.show.every((id) => o.show.includes(id))) bad.push(`shows ${o.show}, not ${e.show}`); if (e.enough === 'no' && !o.none) bad.push('claims to know'); }
    tally[job][2]++; if (o.why) tally[job][1]++; if (!bad.length) tally[job][0]++; else if (args.includes('--show')) console.log(`  ${c.id} ${JSON.stringify(c.said)}: ${bad.join('; ')}\n      wrote: ${raw}`);
    if (round === 1) samples.push([c.said, o.line, o.why ? 'The model\'s line broke a rule, so this is the fixed one.' : '']);
  }
  for (const [job, [right, held, all]] of Object.entries(tally)) { console.log(`${job}${times > 1 ? ` ${round}/${times}` : ''}: ${right} of ${all} right; ${held} held back by the phone's checks`); if (right / all < +opt('min', '0')) failed = true; }
}
if (live) { console.log(`  ${timing(rec.stats)}${rec.stats.stopped ? ' STOPPED at the limit' : ''}`); if (!other) rec.save(); }
if (rec.stats.stale) { console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`); failed = true; }
if (live && args.includes('--samples')) fs.writeFileSync(at(other ? 'release/samples.md' : 'samples.md'), `# Real answers, for a person to read\n\nWritten by \`claude-sonnet-5-6\` on ${new Date().toISOString().slice(0, 10)} for invented people, with figures filled in by the phone's code. Plain code has already checked that no figure is the model's own and that nothing is advice. Whether a line is kind, clear and worth hearing is for a person to say.\n\nMark each: **good**, **fine**, or **no**, with a reason for every no.\n\n| | Asked | Vidura said | |\n| --- | --- | --- | --- |\n${samples.map(([q, a, n], i) => `| ${i + 1} | ${q} | *${a}* | ${n} |`).join('\n')}\n`);
process.exit(failed ? 1 : 0);
