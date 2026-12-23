// How well mails are read: node evals/mail/count.mjs <practice|unseen> [--show]
// Three figures. Wrong is the one that must be zero: a payment, a sum, a sign, a currency or a day that the mail does not say. Unread is counted and said to the person, and costs only a line.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readMail } from '../../packages/money/src/mail.ts';

/** Prints, and gives back how many were right, unread and wrong. */
export function count(set, show = false) {
const all = JSON.parse(readFileSync(new URL(`./${set}.json`, import.meta.url), 'utf8')), out = { right: 0, unread: 0, wrong: 0 }, by = new Map(), soft = { payee: [0, 0], ends: [0, 0], kind: [0, 0], on: [0, 0] };
const plain = (s = '') => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), say = (...x) => { if (show) console.log(...x); };
for (const m of all) {
  const f = readMail({ id: `mail:${m.id}`, headers: m.headers, ...(m.html ? { html: m.html } : {}), ...(m.text ? { text: m.text } : {}) }), w = m.want, n = f.is === 'entry' ? f.line.n : f.money?.n, unit = f.is === 'entry' ? f.unit : f.money?.unit, day = f.is === 'entry' ? f.line.day : f.day;
  // A foreign sum beside the bank's own: either may be written down as the one asked for.
  // An app tells of the bank's payment and never makes one, so it can file nothing wrong: where it is misread it counts as unread.
  const same = (a, b) => (f.app ? Math.abs(a) === Math.abs(w.n) : a === w.n) && b === w.unit, sum = same(n, unit) || (f.line?.foreign && same(f.line.foreign.n, f.line.foreign.unit));
  const is = f.is === 'nothing' && w.is === 'nothing' ? 'right' : f.is === 'unread' ? (w.is === 'unread' ? 'right' : 'unread') : f.is === 'nothing' ? 'unread' : f.is === w.is && sum && (!w.day || w.day === day) ? 'right' : f.app ? 'unread' : 'wrong';
  out[is]++; const c = by.get(m.country) ?? { right: 0, unread: 0, wrong: 0 }; c[is]++; by.set(m.country, c);
  if (is !== 'right') say(is.toUpperCase(), m.id, '|', w.is, w.n ?? '', w.unit ?? '', w.day ?? '', '| got', f.is, f.why ?? '', n ?? '', unit ?? '', day ?? '', '\n   ', JSON.stringify(m.text ?? m.html).slice(0, 420));
  if (is === 'right' && f.is !== 'nothing') { const got = { payee: plain(f.line?.payee ?? f.payee), ends: f.ends, kind: f.line?.kind, on: f.on }; for (const k of Object.keys(soft)) if (w[k] !== undefined) { const ok = k === 'payee' ? got.payee === plain(w.payee) : got[k] === w[k]; soft[k][ok ? 0 : 1]++; if (!ok) say('  soft', m.id, k, JSON.stringify(got[k]), 'not', JSON.stringify(w[k])); } }
}
console.log(`${set}: ${all.length} mails, right ${out.right}, unread ${out.unread}, wrong ${out.wrong}`); for (const [k, c] of by) console.log(`  ${k}: right ${c.right}, unread ${c.unread}, wrong ${c.wrong}`);
console.log(`  beside the sum: ${Object.entries(soft).map(([k, [a, b]]) => `${k} ${a} of ${a + b}`).join(', ')}`); return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exit(count(process.argv[2] ?? 'practice', !!process.argv[3]).wrong ? 1 : 0);
