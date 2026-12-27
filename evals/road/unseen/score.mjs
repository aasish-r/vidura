// How many of these sentences did a road read rightly? Plain code: no model grades a model here.
//   node score.mjs mend.jsonl answers.jsonl [--show]        node score.mjs mend.jsonl gold
// answers.jsonl: one line for each sentence, in this plain form, whatever the road calls things itself:
//   {"id":"um02","acts":[{"do":"card","what":"folic acid","for":"me","times":["07:00"],"days":"daily","from":"2028-02-29"}],"asks":"","line":""}
// `do` is one of the words in README.md. `asks` is the question that was put, or empty. Leave a field out when the road said nothing of it.
import fs from 'node:fs';
const [set, from, ...args] = process.argv.slice(2), rows = fs.readFileSync(set, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), low = (s) => String(s ?? '').toLowerCase();
const one = (x) => (Array.isArray(x) ? x[0] : x);
const gold = (r) => ({ id: r.id, asks: r.want[0].do[0] === 'ask' ? r.ask ?? 'which' : '', acts: r.want.filter((w) => w.do[0] !== 'ask').map((w) => ({ ...w, do: w.do[0], what: w.what?.[0] ?? '', for: w.for_ ?? 'me', from: w.from_, ...(w.until ? { until: one(w.until) } : {}), ...(typeof w.who === 'string' ? { who: w.who } : {}) })) });
const got = new Map((from === 'gold' ? rows.map(gold) : fs.readFileSync(from, 'utf8').trim().split('\n').map((l) => JSON.parse(l))).map((a) => [a.id, a]));
const each = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());
/** What of an act is not as it should be. A field that the key does not name is not looked at. */
const off = (w, g) => { if (!w.do.includes(g.do)) return ['do']; const bad = [], said = low([g.what, g.who, g.for].join(' ')), what = [].concat(w.what ?? []);
  if (what.length && !what.some((x) => said.includes(low(x)))) bad.push('what'); if (w.who && !said.includes(low(w.who))) bad.push('who'); if (w.for_ ? low(g.for) !== low(w.for_) : g.for && ['card', 'card_change', 'stop', 'pause', 'skip', 'taken', 'not_taken', 'must_not_have'].includes(g.do) && low(g.for) !== 'me') bad.push('for');
  if (w.amount !== undefined && Math.abs(+g.amount - w.amount) > 0.005) bad.push('amount'); if (w.currency && w.currency !== g.currency) bad.push('currency'); for (const [k, o] of [['day', 'day'], ['time', 'time'], ['until', 'until'], ['until_time', 'until_time'], ['from_', 'from'], ['repeat', 'repeat'], ['which', 'which'], ['monthday', 'monthday']]) if (w[k] !== undefined && ![].concat(w[k]).includes(g[o]) && !(k === 'which' && !g.which)) bad.push(o);
  if (w.times && !each(w.times, g.times)) bad.push('times'); if (w.days && (Array.isArray(w.days) ? !each(w.days, g.days) : w.days !== (g.days ?? 'daily'))) bad.push('days'); if (w.dose && !low(g.dose).includes(low(w.dose))) bad.push('dose'); return bad; };
const by = {}, miss = []; let missing = 0;
/** The misses of one answer against one key. */
function against(r, want, a) {
  const left = [...(a.acts ?? [])], used = [], bad = [], needs = want.some((w) => w.do[0] === 'ask'), may = needs || !!r.ask, care = want.some((w) => w.do.includes('care')) && left.some((g) => g.do === 'care');
  for (const w of want) {
    if (w.do.includes('ask') && a.asks) continue; if (w.do.length === 1 && w.do[0] === 'ask') { bad.push('no question'); continue; }
    const best = left.map((g) => [off(w, g), g]).sort((x, y) => (x[0].includes('do') ? 9 : x[0].length) - (y[0].includes('do') ? 9 : y[0].length))[0];
    if ((!best || best[0].length) && used.some((g) => !off(w, g).length)) continue;      // "milk and eggs" on one line are both there
    if (!best || best[0].includes('do')) bad.push(`missing: ${w.do.join(' or ')} ${[].concat(w.what ?? '')[0] ?? ''}`); else { left.splice(left.indexOf(best[1]), 1); used.push(best[1]); if (best[0].length) bad.push(`${best[1].do}: ${best[0].join(', ')}`); }
  }
  if (a.asks && !may && !care) bad.push('asked for nothing');
  for (const g of left) if (!['words', 'note'].includes(g.do) && !r.may?.includes(g.do) && !(care && !r.never?.includes(g.do))) bad.push(`more than was said: ${g.do} ${g.what ?? ''}`);
  return bad;
}
for (const r of rows) {
  const a = got.get(r.id); if (!a) { missing++; continue; } const bad = [r.want, ...(r.or ?? [])].map((w) => against(r, w, a)).sort((x, y) => x.length - y.length)[0];
  const k = by[r.kind] ??= { n: 0, ok: 0, grave: 0 }; k.n++; if (bad.length) { if (r.harm === 3) k.grave++; miss.push({ r, bad, a }); } else k.ok++;
}
for (const [k, x] of Object.entries(by)) console.log(`${k.padEnd(22)} ${x.ok} of ${x.n}${x.grave ? `, and ${x.grave} of the misses may do harm` : ''}`);
if (missing) console.log(`NOT ANSWERED: ${missing}. They count neither way, and this is no result yet.`);
// The held half is for its count only: whoever reads a miss there has used that sentence up.
if (args.includes('--show')) { if (/held/.test(set)) console.log('Nothing is shown of the held half.'); else for (const { r, bad, a } of miss.sort((x, y) => y.r.harm - x.r.harm)) console.log(`\n${r.id} [${r.harm}] ${r.text}\n   ${bad.join('; ')}\n   got: ${JSON.stringify(a.acts)}${a.asks ? ` asks: ${a.asks}` : ''}${r.never ? `\n   must never: ${r.never.join('; ')}` : ''}${r.why ? `\n   ${r.why}` : ''}`); }
process.exit(miss.length || missing ? 1 : 0);
