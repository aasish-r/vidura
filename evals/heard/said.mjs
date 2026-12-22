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
/** The same sentence typed with care, where it was heard rightly. */
const typed = new Map(fs.readFileSync(new URL('typed.txt', import.meta.url), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('|').map((x) => x.trim())));
for (const c of cases) if (!c.wrong !== typed.has(c.id)) throw new Error(`${c.id}: typed.txt holds those that were heard rightly, each once`);
if (typed.size !== cases.filter((c) => !c.wrong).length) throw new Error('typed.txt has a line for nobody');
/** What said.txt is about, by the way it was said. Several can be true of one. */
export const kinds = (c) => [...(c.wrong ? ['a word heard wrongly'] : []), ...(/\b(no|nahi|kaadu|illa|nein|anzi|wait)\b.*\S/i.test(c.texts[0]) && /\bno (wait|sunday|tuesday|a las)|nahi sunday|kaadu|illa |nein um|anzi/i.test(c.texts[0]) ? ['put right in the middle'] : []), ...(c.acts.length > 1 ? ['several things in one breath'] : []), ...(/^[a-z]{2}-en$/.test(c.lang) ? ['two languages mixed'] : []), ...(c.acts.some((a) => a.said?.some((w) => w && !/\d/.test(w))) ? ['a sum in words'] : []), ...(/^(um|uh|so|okay|eh|äh|euh)\b/i.test(c.texts[0]) ? ['begins with um'] : [])];
/** Every way of writing them. `as`: spoken in Latin letters, spoken in its own script, or typed with care. */
export const writings = cases.flatMap((c) => [...c.texts.map((text, i) => ({ c, text, i, as: i ? 'script' : 'latin', key: `${c.id}:${i ? 'script' : 'latin'}` })), ...(typed.has(c.id) ? [{ c, text: typed.get(c.id), i: 0, as: 'typed', key: `${c.id}:typed` }] : [])]);
/** As score.mjs wants it. */
export const expect = (c, i = 0) => (c.local ? { local: 'seal' } : { acts: c.acts.map((a) => ({ do: a.do, ...(a.what.length && !['lend', 'borrow'].includes(a.do[0]) ? { what: a.what } : {}), ...(a.who[0] && ['lend', 'borrow'].includes(a.do[0]) ? { who: a.who[i] ?? a.who[0] } : {}), ...(a.n !== undefined && !['log', 'track'].includes(a.do[0]) ? { amount: a.n, ...(a.currency ? { currency: a.currency } : {}) } : {}), ...(a.day ? { day: a.day } : {}), ...(a.time ? { time: a.time } : {}) })), extra: 1 });
/** What a reader that makes no mistake writes: words copied from this sentence, the rest in the small forms. */
export const perfect = (c, text) => c.acts.map((a) => {
  const at = c.texts.indexOf(text), has = (w) => text.toLowerCase().includes(w.toLowerCase()), one = (l) => l[at] ?? l[0] ?? '';
  return { do: a.do[0], what: a.what.find(has) ?? a.what[0] ?? '', gloss: '', who: one(a.who), amount: one(a.said), day: a.day ?? '', time: a.time ?? '', until: '', repeat: '' };
});
