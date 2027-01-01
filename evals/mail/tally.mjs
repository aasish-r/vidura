// What becomes of the payments in a set: node evals/mail/tally.mjs <set or file> [sure-wrong|likely-wrong|likely-right|missed|invented] [from]
// A payment goes in for certain, goes in with a question, or is missed. One that the mail does not tell is wrong, whichever way it goes in, and so is a wrong sum, side, currency or day.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readMail } from '../../packages/money/src/mail.ts';

/** `old`: without what is only likely. */
export function tally(set, show = '') {
  const here = new URL(`./${set}.json`, import.meta.url), all = JSON.parse(readFileSync(existsSync(here) ? here : set, 'utf8')), out = { mails: all.length, payments: 0, sure: 0, likely: 0, missed: 0, 'sure-wrong': 0, 'likely-wrong': 0, others: 0, 'others-right': 0, 'others-unread': 0 }, by = {}, why = {};
  for (const m of all) {
    const f = readMail({ id: `mail:${m.id}`, headers: m.headers, ...(m.html ? { html: m.html } : {}), ...(m.text ? { text: m.text } : {}) }), w = m.want, pays = w.is === 'entry', b = by[m.bank] ??= { payments: 0, in: 0 };
    const same = (n, unit) => (f.app ? Math.abs(n) === Math.abs(w.n) : n === w.n) && unit === w.unit, fits = f.is === 'entry' && pays && (same(f.line.n, f.unit) || (f.line.foreign && same(f.line.foreign.n, f.line.foreign.unit))) && (!w.day || w.day === f.line.day);
    const is = f.is === 'entry' ? (fits ? (f.doubt ? 'likely-right' : 'sure-right') : f.doubt ? 'likely-wrong' : 'sure-wrong') : pays ? 'missed' : f.is === w.is || (w.is === 'unread' && f.is === 'nothing') || (w.why === 'reminder' && f.is === 'bill' /* what is due, and when, is true of a reminder too */) ? 'others-right' : f.is === 'coming' || f.is === 'bill' ? 'sure-wrong' : 'others-unread';
    if (pays) { out.payments++; b.payments++; } else out.others++; if (is === 'sure-right') { out.sure++; b.in++; } else if (is === 'likely-right') { out.likely++; b.in++; } else out[is]++;
    if (is === 'missed') { const k = f.is === 'unread' ? f.why : `nothing:${f.why ?? f.is}`; why[k] = (why[k] ?? 0) + 1; }
    if (show && (is === show)) console.log(is.toUpperCase(), m.id, '|', m.trap ?? m.layout ?? '', '| want', JSON.stringify(w), '| got', JSON.stringify({ is: f.is, why: f.why, doubt: f.doubt, n: f.line?.n ?? f.money?.n, day: f.line?.day ?? f.day }), '\n   ', JSON.stringify(m.headers.find(([k]) => k === 'Subject')?.[1]), (m.text && !m.html ? m.text : (m.html ?? '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').slice(0, 700));
  }
  return { ...out, why, by };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) for (const set of (process.argv[2] ?? 'practice').split(',')) { const { by, ...r } = tally(set, process.argv[3]); console.log(set, JSON.stringify(r)); if (process.argv[3] === 'banks') console.log(Object.entries(by).map(([k, x]) => `${k} ${x.in}/${x.payments}`).join(', ')); }
