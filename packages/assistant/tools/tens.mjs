// Makes the lists of 10 to 99 in the languages of India for src/numbers.ts, from two sources that do not know of each other. A word goes in only when both give it the same worth.
// node packages/assistant/tools/tens.mjs <folder of cldr-rbnf> <folder of indic_numtowords> [--odd]
//   1. Unicode's own rules for spelling numbers: the npm package cldr-rbnf, rbnf/<language>-SpelloutRules.txt
//   2. AI4Bharat's lists: the Python package indic_numtowords, <language>/data/nums.py. Read as text; nothing of either package is run
//   --odd: what the two do not agree on, which stays out
import fs from 'node:fs';
import path from 'node:path';

const [cldr, lists] = process.argv.slice(2), odd = process.argv.includes('--odd');
const LANGS = { hi: 'hin', mr: 'mar', bn: 'ben', gu: 'guj', pa: 'pun', ur: 'urd', or: 'ori', as: 'asm', ne: 'nep', te: 'tel', ta: 'tam', kn: 'kan', ml: 'mal' };
const clean = (s) => s.normalize('NFC').replace(/[\u00ad\u200b-\u200f]/g, '').replace(/\s+/g, ' ').trim();

/** The rules for whole numbers, by the number from which each holds. */
function rules(lang) {
  const file = path.join(cldr, 'rbnf', `${lang}-SpelloutRules.txt`); if (!fs.existsSync(file)) return undefined;
  const sets = {}; let now;
  for (const l of fs.readFileSync(file, 'utf8').split('\n').map((x) => x.trim())) {
    if (l.startsWith('%')) { now = l.replace(/:$/, ''); sets[now] = {}; }
    else { const m = now && l.match(/^([\d,]+)(?:\/\d+)?:\s?(.*?);?$/); if (m) sets[now][+m[1].replaceAll(',', '')] = m[2].replace(/^'/, ''); }
  }
  return sets;
}
function spell(sets, name, n) {
  const from = Math.max(...Object.keys(sets[name]).map(Number).filter((x) => x <= n)), rule = sets[name][from], rest = from < 20 ? n - from : n % 10;
  // `[a|b]`: a when something is left over, else b. `=%name=`: the same number by another set of rules.
  return rule.replace(/\[([^|\]]*)\|?([^\]]*)\]/g, (_, x, y) => (rest ? x : y)).replace(/=(%[\w%-]+)=/g, (_, x) => spell(sets, x, n)).replace(/[→>](%[\w%-]*)?[→>]/g, (_, x) => spell(sets, x ?? name, rest)).replace(/[←<](%[\w%-]*)?[←<]/g, (_, x) => spell(sets, x ?? name, Math.floor(n / 10)));
}
/** `'21': ['एकवीस', ...]`, line by line. */
const listed = (lang) => new Map([...fs.readFileSync(path.join(lists, lang, 'data/nums.py'), 'utf8').matchAll(/^\s*['"](\d+)['"]\s*:\s*\[(.*?)\]/gms)].map((m) => [+m[1], [...m[2].matchAll(/'([^']*)'|"([^"]*)"/g)].map((x) => clean(x[1] ?? x[2]))]));

for (const [lang, theirs] of Object.entries(LANGS)) {
  const sets = rules(lang), b = listed(theirs), name = sets && Object.keys(sets).find((k) => k.startsWith('%spellout-cardinal')); if (!name) { console.log(`${lang}: no first source`); continue; }
  // In the order of the table: 10 to 99, `-` where the two do not agree. Of "twenty three", said in two words, the first is kept, and stands for twenty.
  const at = [], not = [], first = new Map();
  for (let n = 10; n < 100; n++) { const x = clean(spell(sets, name, n)), y = b.get(n) ?? [], ok = y.includes(x), two = x.split(' '); at.push(ok && two.length === 1 ? x : '-'); if (!ok) not.push(`${n} ${x} | ${y.join('/') || '-'}`); else if (two.length > 1) first.set(two[0], n - n % 10); }
  console.log(`${lang}: both ${90 - not.length} of 90${odd ? `; not: ${not.join(', ')}` : `\n  '${at.join(' ').replace(/(?: -)+$/, '')}'${first.size ? `\n  said in two words: ${[...first].filter(([w]) => !at.includes(w)).map(([w, n]) => `${w}=${n}`).join(' ')}` : ''}`}`);
}
