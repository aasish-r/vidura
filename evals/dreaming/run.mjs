// Does a memory that is gone through at night answer better, weeks later, than one that only keeps what was said? See README.md.
//   node evals/dreaming/run.mjs rehearse [--who meera,kiran] [--days 4]        stand-in answers, costs nothing, saves nothing
//   node evals/dreaming/run.mjs recorded                                      the saved answers, and writes out/ for the readers
//   node evals/dreaming/run.mjs live --yes-spend --max-dollars 0.50 --who meera --days 4     only through "Paid answers"
// Every answer is saved under the fingerprint of its whole request, so a run goes on where the last one stopped and pays nothing twice.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { find, line, material, Memories, pasted, signs } from './memory.mjs';
import { answer, atOnce, night, widen } from './prompts.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = args.includes('live'), stand = args.includes('rehearse');
const at = (f) => new URL(f, import.meta.url), FILE = at('../assistant/recorded/dreaming.jsonl'), cap = +opt('max-dollars', '0'), draw = +opt('draw', '1');   // a second draw asks everything anew, from the first day on
if (live && (!args.includes('--yes-spend') || !(cap > 0 && cap <= 5))) { console.error('This spends money. Add --yes-spend, and --max-dollars for the cap of this run, 5 at most.'); process.exit(2); }

const OPUS = { model: 'claude-opus-5-6', effort: 'medium', price: [4, 5, 0.2, 20] }, SONNET = { model: 'claude-sonnet-5-6', price: [2, 2.5, 0.1, 10] }, HAIKU = { model: 'claude-haiku-5-5', price: [0.1, 0.125, 0.01, 0.5] };
const list = (items) => ({ type: 'array', items }), str = { type: 'string' }, obj = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const acts = (does, kinds) => obj({ acts: list(obj({ do: { type: 'string', enum: does }, text: { ...str, description: 'The memory. Empty for end.' }, kind: { type: 'string', enum: kinds }, from: { ...list(str), description: 'Sentences, such as S3.' }, ids: { ...list(str), description: 'Memories that are joined or ended, such as M2. Otherwise empty.' }, quiet: { type: 'boolean' } })) });
/** The one reader of the product reads at once (Sonnet, little thinking). Answers about the past are Sonnet with more thought. The night of 1 January 2027 was Opus, and its saved answers are found by that name only. A new run asks Sonnet, like all of Vidura (docs/decisions/287). */
const JOBS = {
  once: { ...SONNET, effort: 'low', max: 2400, system: atOnce, schema: acts(['add', 'end'], ['fact']) },
  night: { ...(live ? { ...SONNET, effort: 'medium' } : OPUS), max: 5000, system: night, schema: acts(['add', 'join', 'end'], ['fact', 'pattern']) },
  widen: { ...HAIKU, effort: 'off', max: 200, system: widen, schema: obj({ words: list(str) }) },
  answer: { ...SONNET, effort: 'medium', max: 3200, system: answer, schema: obj({ answer: str }) },
};
const request = (job, text, round = 0) => { const j = JOBS[job]; return { body: { model: j.model, max_tokens: j.max, ...(j.effort === 'off' ? { thinking: { type: 'disabled' } } : {}), output_config: { ...(j.effort === 'off' ? {} : { effort: j.effort }), format: { type: 'json_schema', schema: j.schema } }, system: [{ type: 'text', text: j.system, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: text }] }, round }; };

const saved = new Map(!stand && fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return [r.key, r]; }) : []);
const used = []; let spent = 0, missing = 0, client, asked = 0;
class Stop extends Error {}
async function ask(job, text, round = 0) {
  if (stand) return standIn(job, text);
  const j = JOBS[job], { body } = request(job, text), key = createHash('sha256').update(JSON.stringify(draw > 1 ? [body, round, draw] : [body, round])).digest('hex').slice(0, 16), had = saved.get(key); if (had) return had.out;
  if (!live) { missing++; return null; }
  client ??= new (await import('@anthropic-ai/sdk')).default({ maxRetries: 0 });
  const worst = ((j.system.length + JSON.stringify(j.schema).length + text.length) / 2 * j.price[1] + j.max * j.price[3]) / 1e6;
  for (let tries = 0; tries < 2; tries++) {
    if (spent + worst > cap) throw new Stop('The cap is reached.');
    spent += worst;                                                       // and stays so when the call fails
    let m; try { m = await client.messages.create(body); } catch (e) { console.log(`  ${job}: no answer (${e.status ?? e.name})`); await new Promise((r) => setTimeout(r, 4000)); continue; }
    const u = m.usage, real = (u.input_tokens * j.price[0] + (u.cache_creation_input_tokens ?? 0) * j.price[1] + (u.cache_read_input_tokens ?? 0) * j.price[2] + u.output_tokens * j.price[3]) / 1e6; spent += real - worst; asked++;
    let out; try { if (m.stop_reason !== 'end_turn') throw 0; out = JSON.parse(m.content.filter((b) => b.type === 'text').map((b) => b.text).join('')); } catch { console.log(`  ${job}: an answer that cannot be read (${m.stop_reason})`); continue; }
    used.push([/^look: (\w+)/.exec(text)?.[1] ?? job, u.input_tokens, u.cache_creation_input_tokens ?? 0, u.cache_read_input_tokens ?? 0, u.output_tokens]); const row = { key, job, out }; saved.set(key, row);
    fs.appendFileSync(FILE, `${JSON.stringify(row)}\n`); return out;
  }
  throw new Stop(`${job} could not be asked.`);
}
/** In the place of the AI: some good lines and every kind of bad one, so that the way and the checks are seen to work. */
function standIn(job, text) {
  if (job === 'widen') return { words: ['food', 'evening'] };
  if (job === 'answer') return { answer: `From ${text.split('\n').filter((l) => l.includes(' | ')).length} lines: ${text.split('\n').filter((l) => l.includes(' | ')).at(-1) ?? 'nothing'}` };
  const s = [...text.matchAll(/^(S\d+) \S+ \S+ (?:\S+ )*?\| (.*)$/gm)].map((m) => [m[1], m[2]]), m = [...text.matchAll(/^(M\d+) /gm)].map((x) => x[1]), a = (x) => ({ do: 'add', text: '', kind: 'fact', from: [], ids: [], quiet: false, ...x });
  if (!s.length) throw new Error(`The stand-in found no sentence in:\n${text}`);
  if (job === 'once') return { acts: [a({ text: s[0][1].slice(0, 110), from: [s[0][0]] })] };
  return { acts: [a({ text: `Seen at night: ${s.at(-1)[1].slice(0, 90)}`, from: [s.at(-1)[0]] }), a({ text: 'Rests on nothing.' }), a({ text: 'A pattern from one day.', kind: 'pattern', from: [s[0][0]] }), a({ text: 'From nowhere.', from: ['S999'] }), ...(s.length > 20 ? [a({ text: `Comes again: ${s[0][1].slice(0, 60)}`, kind: 'pattern', from: [s[0][0], s.at(-1)[0]] })] : []), ...(m.length > 1 ? [a({ do: 'join', text: `Joined ${m[0]} ${m[1]}`, ids: m.slice(0, 2) })] : []), ...(m.length > 2 ? [a({ do: 'end', ids: [m[2]], from: [s.at(-1)[0]] })] : [])] };
}

const day = (x) => x.at.slice(0, 10), clock = (x) => `${line(x).split(' | ')[0]} ${x.at.slice(11, 16)}`;
/** Short signs for the sentences and memories of one request, and the way back. */
function sheet(mask, said, mems, head) {
  const S = new Map(said.map((s, i) => [`S${i + 1}`, s.id])), M = new Map(mems.map((m, i) => [`M${i + 1}`, m.id])), back = new Map([...S].map(([a, b]) => [b, a]));
  const text = [head, `people: ${mask.list}`, '<said>', ...said.map((s, i) => `S${i + 1} ${clock(s)} | ${mask.hide(s.text).replace(/\n/g, ' ')}`), '</said>', '<memories>', ...mems.map((m, i) => `M${i + 1} ${line(m).split(' | ')[0]} | ${mask.hide(m.text)}${m.kind === 'pattern' ? ' | concluded' : ''}${m.quiet ? ' | quiet' : ''}${m.from.some((f) => back.has(f)) ? ` | from ${m.from.map((f) => back.get(f)).filter(Boolean).join(', ')}` : ''}`), '</memories>'].join('\n');
  // An id that stands for nothing stays as it is, so that the check can refuse it.
  return { text, read: (acts) => acts.map((a) => ({ ...a, text: mask.show(a.text), from: a.from.map((x) => S.get(x) ?? x), ids: a.ids.map((x) => M.get(x) ?? x) })) };
}
async function live_(p, until) {
  const mask = signs(p.people), B = new Memories(p.said, 'b'), C = new Memories(p.said, 'c'), days = [...new Set(p.said.map(day))].sort().slice(0, until), mornings = [], forget = [...p.forget], isLast = (d, i) => i === days.length - 1 || weekOf(days[i + 1]) !== weekOf(d);
  const gone = (to) => { while (forget.length && forget[0].at.slice(0, 10) <= to) { const f = forget.shift(); B.forget(f.ids); C.forget(f.ids); } };
  for (const [i, d] of days.entries()) {
    const today = p.said.filter((s) => day(s) === d), touch = (W, n) => find(W.alive(), today.map((s) => s.text).join(' ')).slice(0, n);
    // At once, the same for B and C. What it ends is ended in C as well, when it still stands there.
    const mems = touch(B, 20), one = sheet(mask, today, mems, `day: ${d}`), got = await ask('once', one.text); if (!got) return null;
    const n = B.rows.length; B.propose(one.read(got.acts), { day: d, seen: new Set(today.map((s) => s.id)), mems: new Set(mems.map((m) => m.id)) });
    for (const m of B.rows.slice(n)) C.take(m); for (const m of B.rows) if (m.ended) { const c = C.rows.find((x) => x.id === m.id); if (c && !c.ended) c.ended = m.ended; }
    gone(d);
    // The night. What was forgotten, and what was pasted from a mail where code can see it, does not go in.
    const before = C.log.length, look = async (kind, said, mems) => { const use = said.filter((s) => !C.gone.has(s.id) && !pasted(s.text)); if (!use.length) return true; const x = sheet(mask, use, mems, `look: ${kind}\nday: ${d}`), r = await ask('night', x.text); if (!r) return false; C.propose(x.read(r.acts), { day: d, seen: new Set(use.map((s) => s.id)), mems: new Set(mems.map((m) => m.id)), night: kind === 'day' ? 'night' : 'weekly' }); return true; };
    if (!await look('day', today, touch(C, 30))) return null;
    if (isLast(d, i) && i && !await look('weeks', p.said.filter((s) => day(s) <= d), C.alive().slice(-80))) return null;
    mornings.push({ day: d, changes: C.log.slice(before).filter((x) => !x.refused).length });
    console.log(`  ${p.id} ${d}: ${today.length} sentences; at once ${B.alive().length} memories stand; the night did ${mornings.at(-1).changes} things, ${C.log.slice(before).filter((x) => x.refused).length} refused; ${C.alive().length} stand`);
  }
  gone('9999'); return { B, C, mask, mornings };
}
const weekOf = (d) => Math.floor((Date.parse(`${d}T00:00:00Z`) / 864e5 + 3) / 7);

const who = opt('who', 'meera,kiran').split(','), until = +opt('days', '99'), rounds = +opt('rounds', '1'), people = who.map((w) => JSON.parse(fs.readFileSync(at(`people/${w}.json`), 'utf8')));
const all = []; let stopped = '';
async function one(p) {
  const w = await live_(p, until); if (!w) return; const { B, C, mask } = w, out = { id: p.id, mornings: w.mornings, log: C.log, B: B.rows, C: C.rows, answers: [] }; all.push(out);
  if (until < 99) return;
  const said = p.said.filter((s) => !B.gone.has(s.id)), head = `asked: ${line({ at: p.ask_at, text: '' }).split(' | ')[0]} ${p.ask_at.slice(0, 16)}`;
  const turn = async (q) => {
    const words = (await ask('widen', mask.hide(q.text)))?.words ?? []; const row = { id: `${p.id}-${q.id}`, kind: q.kind, words, lines: {}, said: [] };
    for (let r = 0; r < rounds; r++) { const made = new Map(), had = {};
      for (const [way, mem] of [['A', undefined], ['B', B], ['C', C]]) {
        const lines = material(q.text, words, said, mem).map((x) => mask.hide(line(x)).replace(/\n/g, ' ')), text = [`question: ${mask.hide(q.text)}`, head, `people: ${mask.list}`, '<lines>', ...lines, '</lines>'].join('\n');
        if (!made.has(text)) made.set(text, mask.show((await ask('answer', text, r))?.answer ?? '')); had[way] = made.get(text); row.lines[way] = lines.map(mask.show);   // the same lines are asked once: what differs would be chance
      } row.said.push(had); }
    out.answers.push(row);
  };
  const wait = [...p.questions]; await Promise.all(Array.from({ length: 4 }, async () => { while (wait.length) await turn(wait.shift()); }));
  out.answers.sort((a, b) => (a.id < b.id ? -1 : 1));
}
const done = await Promise.allSettled(people.map(one));
for (const d of done) if (d.status === 'rejected') { stopped = d.reason.message; if (!(d.reason instanceof Stop)) console.error(d.reason); }
if (!live) { fs.mkdirSync(at('out/'), { recursive: true }); fs.writeFileSync(at(`out/${stand ? 'rehearsed' : `result-${draw}`}.json`), JSON.stringify(all.sort((a, b) => (a.id < b.id ? 1 : -1)), null, 1)); }
for (const [k, r] of Map.groupBy(used, (x) => x[0])) console.log(`  ${k}: ${r.length} answers, tokens on average ${[1, 2, 3, 4].map((i) => Math.round(r.reduce((n, x) => n + x[i], 0) / r.length)).join(', ')} (in, written, from the cache, out)`);
console.log(`${asked} asked, ${missing} missing.${stopped ? ` Not finished: ${stopped}` : ''}`);
process.exit(stopped || missing ? 1 : 0);
