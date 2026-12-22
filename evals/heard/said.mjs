// Reads said.txt. A line is: language | in Latin letters | in its own script | what should come of it | heard > meant : where it shows
import fs from 'node:fs';

/** Sums in words, worked out by hand and not by the code that is tested. */
const SUMS = { 'six hundred': 600, sixteen: 16, 'two thousand': 2000, 'one hundred and eighty': 180, ninety: 90, 'teen sau': 300, 'dhai sau': 250, 'do hazaar': 2000, 'dedh hazaar': 1500, 'paune do sau': 175, 'dhai hazaar': 2500, 'fifteen units': 15 };
const CURRENCY = { euro: 'EUR', euros: 'EUR', reais: 'BRL' };
function act(text) {
  const [head, ...more] = text.trim().split(';'), [verbs, what = ''] = head.split(/:(.*)/), a = { do: verbs.trim().split('/'), what: what.split('/').filter(Boolean) };
  for (const m of more) { const [k, v] = m.split(/=(.*)/); a[k.trim()] = v.trim(); }
  const both = (v) => (v ?? '').split('~');
  const words = both(a.said ?? a.amount), [n, unit] = (a.amount ?? '').split('~')[0].match(/^([\d.]+)(?: (\w+))?$/)?.slice(1) ?? [];
  return { ...a, who: both(a.who), said: words, n: a.amount ? n === undefined ? SUMS[a.amount.split('~')[0]] : +n : undefined, currency: CURRENCY[unit] };
}
export const cases = fs.readFileSync(new URL('said.txt', import.meta.url), 'utf8').split('\n').map((l, i) => [l, i + 1]).filter(([l]) => l.trim() && !l.startsWith('#')).map(([l, line]) => {
  const [lang, latin, script, come, wrong] = l.split('|').map((x) => x.trim()), local = come === 'local=seal', w = wrong?.match(/^(.+?) > (.+) : (\w+)$/);
  if (wrong && !w) throw new Error(`line ${line}: heard > meant : where`);
  const acts = local ? [] : come.split(' + ').map(act);
  for (const a of acts) if (a.amount && a.n === undefined) throw new Error(`line ${line}: ${a.amount} is a sum nobody worked out`);
  return { id: `${lang}-${line}`, lang, texts: script ? [latin, script] : [latin], acts, local, ...(w ? { wrong: { heard: w[1], meant: w[2], shows: w[3] } } : {}) };
});
/** As score.mjs wants it. */
export const expect = (c) => (c.local ? { local: 'seal' } : { acts: c.acts.map((a) => ({ do: a.do, ...(a.what.length ? { what: a.what } : {}), ...(a.n !== undefined && !['log', 'track'].includes(a.do[0]) ? { amount: a.n, ...(a.currency ? { currency: a.currency } : {}) } : {}), ...(a.day ? { day: a.day } : {}), ...(a.time ? { time: a.time } : {}) })), extra: 1 });
/** What a reader that makes no mistake writes: words copied from this sentence, the rest in the small forms. */
export const perfect = (c, text) => c.acts.map((a) => {
  const at = c.texts.indexOf(text), has = (w) => text.toLowerCase().includes(w.toLowerCase()), one = (l) => l[at] ?? l[0] ?? '';
  return { do: a.do[0], what: a.what.find(has) ?? a.what[0] ?? '', gloss: '', who: one(a.who), amount: one(a.said), day: a.day ?? '', time: a.time ?? '', until: '', repeat: '' };
});
