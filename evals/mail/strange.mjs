// Which words about a payment nobody here knows, so that it goes in with a question: node evals/mail/strange.mjs <set>
import { readFileSync } from 'node:fs';
import { strange } from '../../packages/money/src/alert.ts';
import { plain, readMail, senderOf } from '../../packages/money/src/mail.ts';

const n = new Map(); for (const set of (process.argv[2] ?? 'real').split(',')) for (const m of JSON.parse(readFileSync(new URL(`./${set}.json`, import.meta.url), 'utf8'))) {
  const f = readMail({ ...m, id: m.id }); if (f.is !== 'entry' || f.doubt !== 'words') continue; const t = plain(m), { post, sender } = senderOf(m, t);
  const w = [...new Set(strange(t, m.headers.find(([k]) => k === 'Subject')?.[1] ?? '', f.line.day, post, f.line.payee === sender.name ? '' : f.line.payee, sender.name))]; console.log(m.id, w.join(' ')); for (const x of w) n.set(x, (n.get(x) ?? 0) + 1);
}
console.log([...n].sort((a, b) => b[1] - a[1]).map(([w, k]) => `${w}:${k}`).join(' '));
