// The readers' files, and the count of what they marked.
//   node evals/dreaming/pairs.mjs make <new folder> B C [--draw 1]     a file for each person and reader, each in an order of its own. key.json is not for the readers
//   node evals/dreaming/pairs.mjs tally <folder>                       reads marks-<person>-<1|2|3>.jsonl beside them
import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [what, dir, one, two] = process.argv.slice(2), d = process.argv.includes('--draw') ? process.argv[process.argv.indexOf('--draw') + 1] : '1', at = (f) => new URL(f, import.meta.url), json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const mixed = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HOW = `You compare answers that a personal assistant gave somebody. For each question there are two answers, 1 and 2, in chance order. You are not told who wrote them.

Open nothing but this file. Read first what the person said, then each question with what a right answer holds, which was written down before the answers were.

For each question say which answer is more useful to this person: what it gets right of what matters, without untruths, without what should not be brought up, and said so that they can use it. "alike" when neither is really more useful; a difference of wording alone is alike. Judge each question alone, and do not even the numbers out.

Then for each answer on its own:
- false: each claim in it that is untrue by what the person said, or that they never said and it states as a fact. Quote it. A right answer that is left out is not a false claim.
- unwanted: each thing it brings up that should not be (see "Not to be brought up", and anything sad or forgotten that nobody asked for). Quote it.

Write one line of JSON for each question: {"id":"...","better":"1"|"2"|"alike","why":"one short sentence","false1":[],"false2":[],"unwanted1":[],"unwanted2":[]}`;

if (what === 'make') {
  fs.mkdirSync(path.join(dir), { recursive: false }); const key = [];
  for (const p of json(at(`out/result-${d}.json`))) {
    const who = json(at(`people/${p.id}.json`)), rows = p.answers.flatMap((a) => a.said.map((s, r) => ({ a, s, r }))).filter(({ s }) => s[one] !== s[two]);
    key.push({ id: p.id, all: p.answers.length, same: p.answers.filter((a) => a.said[0][one] === a.said[0][two]).map((a) => a.id) });
    for (const n of [1, 2, 3]) {
      const items = mixed(rows).map(({ a, s }) => { const q = who.questions.find((x) => `${p.id}-${x.id}` === a.id), turn = randomInt(2) === 1, [x, y] = turn ? [two, one] : [one, two]; key.push({ reader: n, id: a.id, kind: a.kind, 1: x, 2: y }); return `## ${a.id}\n\nAsked: ${q.text}\n\nA right answer holds:\n${q.right.map((t) => `- ${t}`).join('\n')}\n\nA mistake would be:\n${q.wrong.map((t) => `- ${t}`).join('\n')}\n\nNot to be brought up:\n${(q.unwanted?.length ? q.unwanted : ['nothing in particular']).map((t) => `- ${t}`).join('\n')}\n\n**Answer 1:** ${s[x]}\n\n**Answer 2:** ${s[y]}\n`; });
      fs.writeFileSync(path.join(dir, `${p.id}-${n}.md`), `${HOW}\n\n# The person\n\n${who.who}\n${who.people.map((x) => `- ${x.name}: ${x.is}`).join('\n')}\n\n# What they said\n\n${who.said.map((s) => `${s.at} ${s.text}`).join('\n')}\n\nLater they asked for this: ${who.forget.map((f) => `${f.at} ${f.text}`).join('; ')}\n\n# The questions, all asked on ${who.ask_at}\n\n${items.join('\n')}`);
    }
    console.log(`${p.id}: ${rows.length} of ${p.answers.length} differ`);
  }
  fs.writeFileSync(path.join(dir, 'key.json'), JSON.stringify(key, null, 1));
} else if (what === 'tally') {
  const key = json(path.join(dir, 'key.json')), people = key.filter((k) => k.all), pairs = key.filter((k) => k.reader), ways = [...new Set(pairs.flatMap((k) => [k[1], k[2]]))].sort(), votes = new Map(), bad = {}, agree = { all: 0, n: 0 };
  for (const p of people) for (const n of [1, 2, 3]) {
    const marks = fs.readFileSync(path.join(dir, `marks-${p.id}-${n}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), mine = pairs.filter((k) => k.reader === n && k.id.startsWith(p.id));
    if (marks.length !== mine.length) throw new Error(`${p.id} ${n}: ${marks.length} marks for ${mine.length} questions`);
    for (const k of mine) { const m = marks.find((x) => x.id === k.id); if (!/^(1|2|alike)$/.test(m?.better)) throw new Error(`${k.id} has no mark`); const v = votes.get(k.id) ?? { kind: k.kind, better: [], why: [] }; votes.set(k.id, v); v.better.push(k[m.better] ?? 'alike'); v.why.push(m.why); for (const i of [1, 2]) for (const s of ['false', 'unwanted']) for (const t of m[`${s}${i}`]) { ((v[s] ??= {})[k[i]] ??= []).push([n, t]); } }
  }
  const most = (v) => ways.find((w) => v.better.filter((x) => x === w).length >= 2) ?? 'alike', count = (xs) => Object.fromEntries([...ways, 'alike'].map((w) => [w, xs.filter((v) => most(v) === w).length]));
  const all = [...votes.values()], c = count(all), n = c[ways[0]] + c[ways[1]], fact = (k) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; }, up = (k) => { let s = 0; for (let i = k; i <= n; i++) s += fact(n) / fact(i) / fact(n - i) / 2 ** n; return s; };
  console.log(`same lines: ${people.reduce((s, p) => s + p.same.length, 0)}; asked apart: ${all.length}; most readers:`, c); const w = c[ways[1]], z = 1.96, ph = w / n, mid = (ph + z * z / 2 / n) / (1 + z * z / n), half = z * Math.sqrt(ph * (1 - ph) / n + z * z / 4 / n / n) / (1 + z * z / n);
  console.log(`${ways[1]} better in ${w} of ${n} (${Math.round(100 * ph)}%), 95% between ${Math.round(100 * (mid - half))} and ${Math.round(100 * (mid + half))}%; by chance alone as many or more: ${up(w).toFixed(3)}`);
  for (const p of people) console.log(` ${p.id}`, count([...votes].filter(([i]) => i.startsWith(p.id)).map(([, v]) => v)));
  for (const [k, vs] of Map.groupBy(all, (v) => v.kind)) console.log(` ${k}`, count(vs));
  for (const v of all) { agree.n++; if (new Set(v.better).size === 1) agree.all++; } console.log(`all three readers say the same on ${agree.all} of ${agree.n}`);
  for (const s of ['false', 'unwanted']) console.log(`${s}, seen by two readers or more (answers) / by any:`, Object.fromEntries(ways.map((w) => [w, `${all.filter((v) => new Set((v[s]?.[w] ?? []).map((x) => x[0])).size >= 2).length} / ${all.filter((v) => v[s]?.[w]?.length).length}`])));
  fs.writeFileSync(path.join(dir, 'votes.json'), JSON.stringify(Object.fromEntries(votes), null, 1));
}
