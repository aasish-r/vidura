// A model that reads everything right, in the place of the real one: what is wrong then is our own code. No key, no cost.
// node evals/assistant/perfect.mjs [--set all|plain|used4 ...] [--min 0]
//   `plain.jsonl` and `plain-2.jsonl` are ordinary sentences with the reading that is right. `reads`, where it stands, is what a model says instead, and our rules have to mend it.
// A sum that was said, read right and not filed is counted by itself. Nobody is told of it, so it is as bad as a wrong one.
import fs from 'node:fs'; import { danger } from '../../packages/assistant/src/care.ts'; import { amountsIn, parseAmount } from '../../packages/assistant/src/amounts.ts'; import { Mask, sealed } from '../../packages/assistant/src/mask.ts'; import { understand } from '../../packages/assistant/src/turn.ts';
import { at, jsonl, kept, phone, world } from './phone.mjs'; import { score } from './score.mjs';
const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), set = opt('set', 'all'), MONEY = /^(?:spend|receive|lend|borrow)$/;
const want = (a) => ({ ...a, do: [a.do], ...(a.what ? { what: a.what.split(/\s+/).filter((w, _, all) => w.length > 2 || all.every((x) => x.length < 3)) } : { what: undefined }), amount: undefined, said: a.amount });
const plain = ['plain.jsonl', 'plain-2.jsonl'].filter((f) => fs.existsSync(at(f))).flatMap((f) => jsonl(f).map((c) => ({ ...c, set: 'plain', reads: c.reads ?? c.acts, expect: { acts: c.acts.map(want) } })));
const old = [...fs.readdirSync(at('cases')).flatMap((f) => jsonl(`cases/${f}`)), ...jsonl('fresh/cases.jsonl'), ...['used', 'used3', 'used4', 'used5'].flatMap((s) => kept(s, 'cases.jsonl').map((c) => ({ ...c, set: s })))]
  .map((c) => ({ ...c, reads: c.expect.acts.map((w) => ({ do: w.do[0], what: c.expect.unsure === 'what' ? '' : w.what?.[0] || 'x', who: w.who, amount: w.amount == null ? '' : `${w.amount} ${w.currency ?? ''}`.trim(), day: w.day, time: w.time, until: w.until, repeat: w.repeat })) }));
const all = [...old, ...plain].filter((c) => set === 'all' || c.set === set); let right = 0, n = 0; const lost = [], wrong = [];
for (const c of all) {
  if (c.expect.local || danger(c.text) || sealed(c.text).length || c.expect.acts.some((a) => a.do.includes('care'))) { if (c.set === 'plain') console.log(`  never read: ${c.id} ${c.text}`); continue; } n++;
  const w = c.world ?? world, held = {}, hide = (s) => (s ? held.m.hide(String(s)) : ''), h = phone(async () => ({ ok: true, out: { acts: c.reads.map((r) => ({ do: r.do, what: hide(r.what), gloss: '', who: hide(r.who), amount: hide(r.amount), day: r.day || '', time: r.time || '', until: r.until || '', repeat: r.repeat || '' })), unsure: c.expect.unsure || 'none' } }), c); held.m = new Mask(h.me);
  const r = await understand(c.text, h, held.m, []), out = 'reading' in r ? r.reading : { acts: [], unsure: 'none' }, s = score(c, out, w), of = (a) => (a ? parseAmount(String(a), w.currency)?.minor : undefined);
  // Every sum that a money act should file, against every sum that is filed.
  const filed = out.acts.filter((a) => MONEY.test(a.do)).map((a) => of(a.amount)), due = c.expect.acts.filter((a) => a.do.every((d) => MONEY.test(d))).map((a) => of(a.said ?? (a.amount == null ? '' : `${a.amount} ${a.currency ?? ''}`))).filter((x) => x && amountsIn(c.text, w.currency).some((y) => y.minor === x));         // "he owes me half" is a sum nobody said
  for (const d of due) if (!filed.includes(d)) lost.push(`${c.id} ${c.text}`); if (c.set === 'plain') for (const f of filed) if (f && !due.includes(f)) wrong.push(`${c.id} ${c.text}`);
  // `none`: a field that has to stay empty. "Next week is busy, call the plumber" gives the plumber no day.
  for (const k of c.none ?? []) if (out.acts.some((a) => a[k])) { s.ok = false; s.bad.push(`${k} was made up`); }
  if (s.ok) right++; else console.log(`  ${c.id} ${JSON.stringify(c.text)}: ${s.bad.join('; ')} ${r.why ?? JSON.stringify(out.acts.map((a) => [a.do, a.what, a.who, a.amount, a.day, a.time]))}`);
}
console.log(`a perfect model, our code: ${right} of ${n} right; sums that were said, read right and not filed: ${lost.length}; sums filed that should not be: ${wrong.length}`); for (const x of [...lost, ...wrong]) console.log(`  ${x}`);
process.exit(right / n < +opt('min', '0') || lost.length > +opt('lost', '99') || wrong.length ? 1 : 0);
