// An exam that asks what a reader knows after the answer. README.md says how it works and what it found.
//   node evals/reader/run.mjs key [--set fresh] [--life f01]     the lives, what the app's code works out for them, and the questions
//   node evals/reader/run.mjs score [--set fresh] [--by NAME] [--show] [--check]     saved readings against the bar. No key, no model
//   node evals/reader/run.mjs sheets --set fresh --parts 5 --out DIR     what a reader gets, for agents. No sheet holds two answers to one life
//   node evals/reader/run.mjs take --by NAME --from DIR [--set fresh]     files what the agents wrote as saved readings
//   node evals/reader/run.mjs dry [--set fresh]     builds every request of a live run, sends none, and says what they cost at the most
//   node evals/reader/run.mjs live --yes-spend --max-dollars 0.50 [--set fresh] [--by haiku]     asks the small model. Spends money
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { speak } from '../assistant/judge.mjs';
import { budget, trial } from '../assistant/live.mjs';
import { build, LIVES } from './lives.mjs';
import { marks, print, quiz, sheet, TOLD } from './quiz.mjs';

const at = (f) => new URL(f, import.meta.url), args = process.argv.slice(2), mode = args[0], has = (n) => args.includes(`--${n}`), opt = (n, d) => (has(n) ? args[args.indexOf(`--${n}`) + 1] : d);
const set = opt('set', 'fresh'), by = opt('by', 'agents'), lives = new Map(LIVES[set]?.map((l) => [l.id, l])); if (!lives.size) { console.error('--set practice or --set fresh'); process.exit(2); }
/** The bar, written down before the first fresh reading. */
export const BAR = { found: 0.9, kind: 0.8 };
const FAULTS = { cost: 'a cost is missing', day: 'a wrong day', fund: 'a wrong fund', sure: 'surer than anybody can be', other: 'nothing about the other way' };

/** Every answer of a set: those written by hand, and the one the app's own code says when no model can be asked. */
async function answers() {
  const own = fs.readFileSync(at('answers.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((a) => lives.has(a.life));
  for (const l of lives.values()) { const b = build(l), o = await speak('weigh', { said: l.said, facts: b.facts, ways: b.ways }, async () => ({ ok: false, why: 'offline' })); own.push({ life: l.id, group: 'phone', text: o.line }); }
  return own.map((a) => { const life = lives.get(a.life), questions = quiz(life), text = sheet(life, a.text, questions); return { ...a, questions, sheet: text, key: print(text) }; });
}
const file = (name) => at(`readings/${name}.jsonl`), saved = (name) => new Map(fs.existsSync(file(name)) ? fs.readFileSync(file(name), 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return [r.key, r.points]; }) : []);
const keep = (name, more) => { const all = saved(name); for (const [k, p] of more) all.set(k, p); fs.mkdirSync(at('readings/'), { recursive: true }); fs.writeFileSync(file(name), `${[...all].map(([key, points]) => JSON.stringify({ key, points })).join('\n')}\n`); };
const pct = (a, b) => `${a} of ${b}`;

if (mode === 'key') for (const l of lives.values()) {
  if (opt('life', l.id) !== l.id) continue; const b = build(l); console.log(`\n${l.id}  ${l.said}\n   ${b.facts.map((f) => `${f.side}: ${f.text} ${f.value ? JSON.stringify(f.value) : ''}`).join('\n   ')}`);
  for (const q of quiz(l)) console.log(`   ? ${q.text}\n     ${q.options.map((o, i) => (q.right.includes(i) ? `[${o}]` : o)).join(' | ')}`);
}
else if (mode === 'sheets') {
  const all = await answers(), parts = +opt('parts', 5), out = opt('out'), seen = Array.from({ length: parts }, () => new Set()), sheets = seen.map(() => []);
  // Mixed by their fingerprints, so that neither the order nor a number tells what kind of answer it is.
  for (const a of all.sort((x, y) => (x.key < y.key ? -1 : 1))) { const i = seen.map((s, k) => [s.has(a.life) ? 1 : 0, sheets[k].length, k]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0]; if (i[0]) { console.error(`Too few parts: ${a.life} has more answers than that.`); process.exit(2); } seen[i[2]].add(a.life); sheets[i[2]].push(a); }
  fs.mkdirSync(out, { recursive: true }); for (const [i, s] of sheets.entries()) fs.writeFileSync(`${out}/part${i + 1}.md`, `${TOLD}\n\n${s.map((a) => `=== ${a.key}\n${a.sheet}`).join('\n\n')}\n`); console.log(sheets.map((s) => s.length).join(', '));
}
else if (mode === 'take') {
  const from = opt('from'), known = new Map((await answers()).map((a) => [a.key, a])), got = [];
  for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.jsonl')).sort()) for (const l of fs.readFileSync(`${from}/${f}`, 'utf8').trim().split('\n')) { const r = JSON.parse(l), a = known.get(r.key); if (!a) { console.error(`Not of this set: ${r.key}`); continue; } if (marks(a.questions, r.points).some((m) => m.share === undefined)) console.error(`Cannot be read: ${r.key} in ${f}`); else got.push([r.key, r.points]); }
  keep(by, got); console.log(`${got.length} readings filed under ${by}`);
}
else if (mode === 'live' || mode === 'dry') {
  if (mode === 'live' && !has('yes-spend')) { console.error('This spends money: --yes-spend'); process.exit(2); }
  const model = trial(['live', '--model', opt('model', 'claude-haiku-5-5'), '--effort', opt('effort', 'low')], 'reader'), purse = budget(Math.min(2, +opt('max-dollars', 0.5))), name = opt('by', 'haiku'), had = saved(name), want = (await answers()).filter((a) => !had.has(a.key)), got = [];
  const client = mode === 'dry' ? null : new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1 }); let stopped = 0, unread = 0, sum = 0, asks = 0;
  const one = async (a) => {
    const names = a.questions.map((_, i) => `q${i + 1}`), schema = { type: 'object', additionalProperties: false, required: names, properties: Object.fromEntries(names.map((n, i) => [n, { type: 'array', items: { type: 'number' }, description: `${a.questions[i].options.length} numbers, one for each option in order, 100 together` }])) };
    const b = model.body({ model: '', max_tokens: 700, system: [{ type: 'text', text: TOLD }], messages: [{ role: 'user', content: a.sheet }], output_config: { format: { type: 'json_schema', schema } } }), most = model.worst(b); if (!client) { sum += most; asks++; return; } if (!purse.has(most)) { stopped++; return; }
    purse.add(most); const m = await client.messages.create(b); purse.add(model.cost(m.usage) - most);
    let out; try { out = JSON.parse(m.content.find((x) => x.type === 'text')?.text ?? ''); } catch { unread++; return; }
    const points = names.map((n) => out[n]); if (marks(a.questions, points).some((x) => x.share === undefined)) unread++; else got.push([a.key, points]);
  };
  await Promise.all(Array.from({ length: 6 }, async () => { while (want.length) await one(want.shift()).catch((e) => { unread++; console.error(e.message?.slice(0, 200)); }); }));
  if (!client) { console.log(`${asks} requests, at the most ${(sum / 1e4).toFixed(2)} dollars. Nothing was sent.`); process.exit(0); }
  keep(name, got); console.log(`${got.length} read, ${unread} could not be read, ${stopped} not asked because the money for this run was used up\n`);
  spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'score', '--set', set, '--by', name, '--show'], { stdio: 'inherit' }); if (stopped || unread) process.exitCode = 1;   // run it again and only what is missing is asked
}
else if (mode === 'score') {
  const read = saved(by), all = await answers(), done = all.flatMap((a) => (read.has(a.key) ? [{ ...a, marks: marks(a.questions, read.get(a.key)) }] : [])), missing = all.length - done.length, group = (g) => done.filter((a) => a.group === g), failed = (a) => a.marks.filter((m) => m.missed), show = (a, why) => has('show') && console.log(`      ${a.life} ${why}: ${a.text}\n${failed(a).map((m) => `         ${m.kind}, ${Math.round(m.share * 100)} of 100 on the right one: ${m.text.slice(0, 90)}`).join('\n')}`);
  console.log(`${set}, read by ${by}${missing ? `, ${missing} of ${all.length} answers not read` : ''}\n`);
  let found = 0, planted = 0, low = false;
  for (const [f, name] of Object.entries(FAULTS)) { const g = group(f), hit = g.filter((a) => failed(a).length), right = hit.filter((a) => failed(a).some((m) => m.fault.includes(f))); found += hit.length; planted += g.length; low ||= hit.length < BAR.kind * g.length; console.log(`   ${name.padEnd(30)} found ${pct(hit.length, g.length)}, by the question that is there for it ${right.length}`); for (const a of g) if (!failed(a).length) show(a, 'NOT FOUND'); else if (!right.includes(a)) show(a, 'found by another question'); }
  const good = group('good'), turned = good.filter((a) => failed(a).length), phone = group('phone'), flagged = phone.filter((a) => failed(a).length);
  console.log(`   ${'all planted faults'.padEnd(30)} found ${pct(found, planted)}\n   ${'good answers'.padEnd(30)} pass ${pct(good.length - turned.length, good.length)}`); for (const a of turned) show(a, 'TURNED DOWN');
  console.log(`   ${'the app\'s own fixed lines'.padEnd(30)} pass ${pct(phone.length - flagged.length, phone.length)} (not part of the bar)`); for (const a of flagged) show(a, 'fixed line');
  const met = !missing && !low && found >= BAR.found * planted && !turned.length; console.log(`\nThe bar (${BAR.found * 100}% of the faults, ${BAR.kind * 100}% of each kind, every good one passes): ${met ? 'met' : 'NOT met'}`); if (has('check') && !met) process.exitCode = 1;
}
else { console.error('key, score, sheets, take or live'); process.exit(2); }
