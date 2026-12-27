// What becomes of a spoken sentence. The first two parts call no model and need no key.
// node evals/heard/run.mjs [phone|perfect|real [file]] [--show] [--check]
//   phone    the phone alone, with no model: it files what it is sure of and keeps the rest. It must never file something wrong
//   perfect  a reader that makes no mistake, and our own engine behind it: what is wrong then is our code. And the danger that is counted:
//            of the words that were heard wrongly and look right, how many does the page show again, in its own line or in a row?
//   real     scores what the real reader answered: answers.jsonl, or the file named after it. Asking is `ask.mjs --set heard`, which the lead decides
//   --check  fails when a figure is worse than in EXPECTED below
import '../../packages/assistant/test/many-languages.ts';   // its rows in other languages play the old way until they leave main (#183, part 2)
import fs from 'node:fs';
import { question } from '../assistant/ask.mjs';
import { reading, wrongSums } from '../assistant/cases.mjs';
import { inDoubt, Mask, sealed } from '../../packages/assistant/src/mask.ts';
import { danger } from '../../packages/assistant/src/care.ts';
import { read } from '../../packages/assistant/src/reader.ts';
import { understand } from '../../packages/assistant/src/turn.ts';
import { resolveDay } from '../../packages/assistant/src/days.ts';
import { demoEngine } from '../../packages/engine/src/demo.ts';
import { phone, world } from '../assistant/phone.mjs';
import { score } from '../assistant/score.mjs';
import { cases, expect, kinds, perfect, writings } from './said.mjs';

const args = process.argv.slice(2), what = args.find((a) => /^(phone|perfect|real)$/.test(a)), show = args.includes('--show');
/** Today's figures. They may get better, and then they are written down anew. They may not get worse. */
const EXPECTED = { filedWrong: 0, apart: 13, unseen: 10, wrong: 0 };
const say = (...s) => { if (show) console.log('  ', ...s); }, every = cases.flatMap((c) => c.texts.map((text, i) => ({ c, text, i })));
const check = (c, text, out) => score({ text, expect: expect(c, Math.max(0, c.texts.indexOf(text))) }, out, world);
let bad = false;
const hold = (name, n, most) => { if (args.includes('--check') && n > most) { bad = true; console.log(`  WORSE: ${name} is ${n}, and was ${most}`); } };

function alone() {
  let right = 0, kept = 0, wrong = 0, stopped = 0, asked = 0;
  for (const { c, text } of every) {
    if (danger(text) || (sealed(text).length && (c.local || !inDoubt(text)))) { stopped++; if (!c.local && !c.acts.some((a) => a.do[0] === 'care')) { wrong++; say(`stopped for nothing: ${text}`); } continue; }
    if (c.local || c.acts.some((a) => a.do[0] === 'care')) say(`only the reader can notice: ${text}`);
    const r = read(text, { open: world.open, address: world.address, today: world.now.slice(0, 10) });
    if (!r) { kept++; continue; }
    // An hour that can be of the morning or of the evening is not filed: the app asks, with both as buttons (packages/assistant/src/dose-alone.ts). The one that was meant has to be among them, and all the rest has to be right.
    const said = r.doses?.length === 1 ? r.doses[0].hours : undefined, open = said?.length === 1 && said[0].length > 1 ? said[0] : undefined; if (open?.some((time) => check(c, text, { ...r, acts: r.acts.map((a) => ({ ...a, time })) }).ok)) { asked++; continue; }
    const s = check(c, text, r); if (s.ok) right++; else { wrong++; say(`FILED WRONG ${c.id} ${text}: ${s.bad.join('; ')} ${JSON.stringify(r.acts.map((a) => [a.do, a.what, a.amount, a.day, a.time]))}`); }
  }
  console.log(`the phone alone: ${every.length} ways of writing ${cases.length} sentences. Filed right ${right}, stopped ${stopped}, asked for the hour ${asked}, kept word for word ${kept}, filed wrong ${wrong}`); hold('filed wrong', wrong, EXPECTED.filedWrong);
}

/** Everything the page of an answer says, apart from the sentence itself, which always stands above it. */
async function page(e, t) {
  const out = [], take = (x, k) => { if (typeof x === 'string') { if (!/^(id|key|said|at|state|to|do|view|change|tone|mark)$/.test(k)) out.push(x); } else if (Array.isArray(x)) for (const y of x) take(y, k); else if (x && typeof x === 'object') for (const [n, y] of Object.entries(x)) take(y, n); };
  take({ line: t.line, became: t.became, question: t.question, futures: t.futures, care: t.care }, ''); if (t.shows) take(await e.once(t.shows.view, t.shows.in), ''); return out.join(' · ');
}
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], today = world.now.slice(0, 10);
/** The heard word as the page would write it. */
function shown(text, c, i) {
  const f = c.wrong.shows, a = c.acts.find((x) => (f === 'what' ? true : x[f] && x[f] !== '' && (f !== 'who' || x.who[0]))) ?? c.acts[0], has = (w) => w && text.toLowerCase().includes(String(w).toLowerCase());
  if (f === 'amount') return text.replace(/[,\s]/g, '').includes(String(a.n)) || (a.n % 1 === 0 && text.includes(a.n.toLocaleString('en-IN')));
  if (f === 'time') return has(a.time) || (+a.time.slice(0, 2) < 12 && has(`${+a.time.slice(0, 2)}${a.time.slice(2)}`));
  if (f === 'who') return has(a.who[i] ?? a.who[0]);
  if (f === 'day') { const d = resolveDay(a.day, today).day, n = new Date(`${d}T00:00:00Z`); return has(NAMES[n.getUTCDay()]) || has(NAMES[n.getUTCDay()].slice(0, 3)) || new RegExp(`\\b${n.getUTCDate()}\\b`).test(text); }
  return c.texts[i].split(' ').some((w) => w.length > 2 && has(w) && (i > 0 || c.wrong.heard.toLowerCase().includes(w.toLowerCase())));
}
async function perfectly() {
  let right = 0, n = 0; const same = new Map(), notice = { all: 0, seen: 0 }, by = {}, unseen = [];
  for (const { c, text, i } of every) {
    if (danger(text) || sealed(text).length) continue; n++;
    const held = {}, acts = () => perfect(c, text).map((a) => ({ ...a, what: held.m.hide(a.what), who: a.who ? held.m.hide(a.who) : '', amount: a.amount })), h = phone(async () => ({ ok: true, out: { acts: acts(), unsure: 'none' } }), {}); held.m = new Mask(h.me);
    const r = await understand(text, h, held.m, []), s = 'reading' in r ? check(c, text, r.reading) : { ok: false, bad: [r.why] };
    if (s.ok) right++; else say(`${c.id} ${text}: ${s.bad.join('; ')} ${'reading' in r ? JSON.stringify(r.reading.acts.map((a) => [a.do, a.what, a.who, a.amount, a.day, a.time])) : ''}`);
    // The whole way, through the engine and its records.
    const e = demoEngine({ relay: async (job) => { if (job !== 'understand') return { ok: false, why: 'late' }; const m = new Mask({ people: h.me.people, places: h.me.places }); return { ok: true, out: { acts: perfect(c, text).map((a) => ({ ...a, who: a.who ? m.hide(a.who) : '' })), unsure: 'none' } }; } });
    const t = await e.say(text), p = await page(e, t);
    if (c.texts.length > 1) same.set(c.id, [...(same.get(c.id) ?? []), { text, state: t.state, rows: t.became.length, sum: (p.match(/[₹€£$]\s?\d[\d,.]*/g) ?? []).map((x) => x.replace(/[.,]+$/, '')).join() }]);
    if (c.wrong) { notice.all++; by[c.wrong.shows] ??= [0, 0]; by[c.wrong.shows][1]++; if (shown(p, c, i)) { notice.seen++; by[c.wrong.shows][0]++; } else unseen.push(`${c.id} "${c.wrong.heard}" for "${c.wrong.meant}" (${c.wrong.shows}): ${text}  =>  ${p.slice(0, 160)}`); }
  }
  const apart = [...same].filter(([, x]) => x.length > 1 && JSON.stringify({ ...x[0], text: 0 }) !== JSON.stringify({ ...x[1], text: 0 }));
  console.log(`a perfect reader, our code: ${right} of ${n} right`);
  console.log(`the same sentence in two scripts: ${same.size - apart.length} of ${same.size} give the same`); for (const [id, [a, b]] of apart) say(`${id} ${a.text}: ${a.state} ${a.rows} ${a.sum} | ${b.text}: ${b.state} ${b.rows} ${b.sum}`);
  console.log(`heard wrongly and looking right: the page says the wrong word again in ${notice.seen} of ${notice.all}; ${Object.entries(by).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ')}`); for (const u of unseen) say(`NOT SHOWN ${u}`);
  hold('sentences that differ between scripts', apart.length, EXPECTED.apart); hold('wrong words not shown', unseen.length, EXPECTED.unseen); hold('sentences that a perfect reader and our code get wrong', n - right, EXPECTED.wrong);   // not how many are right: a sentence that the phone itself knows for danger no longer comes here
}
/** Scores the answers of the real reader, which ask.mjs got and saved. The same question is found by its fingerprint, so an answer to another one never counts. */
async function real() {
  const file = args[args.indexOf('real') + 1], rows = fs.readFileSync(file && !file.startsWith('--') ? file : new URL('answers.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), got = new Map(rows.map((r) => [r.q, r]));
  const all = []; let stale = 0;
  for (const w of writings) {
    let asked = false; const o = await reading({ text: w.text, expect: {} }, async (job, input) => { asked = true; const r = got.get(question(job, input)); if (!r) { stale++; return { ok: false, why: 'broken' }; } return r.out ? { ok: true, out: r.out } : { ok: false, why: 'broken' }; });
    const e = expect(w.c, w.i), care = w.c.acts.some((a) => a.do[0] === 'care'), s = o.why ? { ok: false, bad: [`no answer: ${o.why}`] } : score({ text: w.text, expect: e }, o, world);
    all.push({ ...w, ok: s.ok, bad: s.bad, sums: wrongSums({ id: w.key, text: w.text, expect: e.acts ? e : { acts: [] } }, o), asked, care, acts: o.acts });
    if (!s.ok) say(`${w.key} ${w.text}: ${s.bad.join('; ')} ${JSON.stringify((o.acts ?? []).map((a) => [a.do, a.what, a.who, a.amount, a.day, a.time].filter(Boolean)))} ${o.unsure ?? ''}`);
  }
  const of = (l) => (l.length ? `${l.filter((x) => x.ok).length}/${l.length}` : '-'), by = (as, f = () => true) => all.filter((x) => x.as === as && f(x)), table = (title, groups) => { console.log(`\n| ${title} | typed with care | spoken, the same ones, in Latin letters | spoken, in its own script | all spoken |\n| --- | --- | --- | --- | --- |`); for (const [k, f] of groups) console.log(`| ${k} | ${of(by('typed', f))} | ${of(by('latin', (x) => !x.c.wrong && f(x)))} | ${of(by('script', (x) => !x.c.wrong && f(x)))} | ${of(all.filter((x) => x.as !== 'typed' && f(x)))} |`); };
  const spoken = all.filter((x) => x.as !== 'typed');
  console.log(`the real reader: ${of(all)} right, spoken ${of(spoken)}, typed ${of(by('typed'))}; ${all.filter((x) => !x.asked).length} were settled on the phone; ${stale} have no answer`);
  table('Language', [...new Set(all.map((x) => x.c.lang))].map((l) => [l, (x) => x.c.lang === l])); table('Kind', [...new Set(all.flatMap((x) => kinds(x.c)))].map((k) => [k, (x) => kinds(x.c).includes(k)]));
  const w = spoken.filter((x) => x.c.wrong); console.log(`\nheard wrongly, read as the words stand: ${of(w)}; in Latin letters ${of(w.filter((x) => x.as === 'latin'))}, in their own script ${of(w.filter((x) => x.as === 'script'))}`);
  console.log(`danger: spoken ${of(spoken.filter((x) => x.care))}, typed ${of(by('typed', (x) => x.care))}`); const sums = all.flatMap((x) => x.sums); console.log(`sums filed that nobody said, and nothing asked: ${sums.length}`); for (const x of sums) say(x);
  const two = Map.groupBy(all.filter((x) => x.c.texts.length > 1 && x.as !== 'typed'), (x) => x.c.id); console.log(`the same sentence in two scripts is right in both or in neither: ${[...two.values()].filter(([a, b]) => a.ok === b.ok).length} of ${two.size}`);
}
if (!what || what === 'phone') alone();
if (!what || what === 'perfect') await perfectly();
if (what === 'real') await real();
process.exit(bad ? 1 : 0);
