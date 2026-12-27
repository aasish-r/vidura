// Small open models that could run on a phone or a laptop, asked on this machine and nowhere else: a server of llama.cpp has to be listening on 127.0.0.1:8088 (pocket/up.sh starts one). No key, no net, no money. Invented sentences only.
// Nothing in packages/ knows them. The page is docs/decisions/185-a-reader-in-the-pocket.md.
// node evals/assistant/pocket.mjs narrow --as gemma-4-e2b [--take 5]     job B: only "what is to be done or was promised, for whom, by when, does it ring, or: I am not sure"
// node evals/assistant/pocket.mjs whole --as gemma-4-e2b [--part 1/2]    job A: today's whole reading, today's own instructions. `took` is the wait: the clock of the exam is left out, because these machines are no phone. Written like the answers of ask.mjs, so exam.mjs --ways pocket-... scores it
// node evals/assistant/pocket.mjs live --yes-spend --narrow --as claude-haiku-5-5 --max-dollars 0.50     job B once with a model that is paid for, for comparison
// node evals/assistant/pocket.mjs score [--show gemma-4-e2b]             the narrow job again from the saved answers
import fs from 'node:fs';
import { body } from '../../packages/assistant/src/relay.ts';
import { question } from './ask.mjs';
import { must, reading, sentences } from './cases.mjs';
import { budget, mode, trial } from './live.mjs';
import { nameless, fits as formed } from './makers.mjs';
import { at, world } from './phone.mjs';
import { score } from './score.mjs';
import { widened } from './ways.mjs';

const HERE = 'http://127.0.0.1:8088/v1/chat/completions';
/** One question at a time, as on a phone. The form of the answer is held by the server, letter by letter. The same answer each time: no lot is drawn. */
async function ask(system, user, schema, most, talk = []) {
  const t = performance.now(), send = async (init) => { try { return await fetch(HERE, init); } catch (e) { return e; } }, r = await send( { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'system', content: system }, ...talk, { role: 'user', content: user }], max_tokens: most, temperature: 0, cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } } }), signal: AbortSignal.timeout(280_000) });
  // Nearly five minutes for one sentence is no answer. It is counted as one that cannot be read.
  if (r instanceof Error) return { no: 'garbled', raw: 'no end after 280 seconds', ms: Math.round(performance.now() - t), tokens: [0, 0, 0, 0, 0] };
  if (!r.ok) throw new Error(`the server answered ${r.status} ${(await r.text()).slice(0, 200)}`); const m = await r.json(), ms = Math.round(performance.now() - t), u = m.usage ?? {}, g = m.timings ?? {}; let out = null; try { out = JSON.parse(m.choices[0].message.content); } catch { /* cut off, or not of the form */ }
  return { ...(out && (schema.anyOf ? schema.anyOf.some((x) => formed(plain(x), out)) : formed(plain(schema), out)) ? { out } : { no: 'garbled', raw: String(m.choices?.[0]?.message?.content ?? '').slice(0, 300) }), ms, tokens: [(u.prompt_tokens ?? 0) - (u.prompt_tokens_details?.cached_tokens ?? 0), 0, u.prompt_tokens_details?.cached_tokens ?? 0, u.completion_tokens ?? 0, 0], reads: g.prompt_per_second, writes: g.predicted_per_second };
}
/** `fits` in makers.mjs knows strings, lists and objects. A yes or no is checked by the server. */
const plain = (s) => (s.anyOf ? s : s.type === 'object' ? { ...s, properties: Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, plain(v)])) } : s.type === 'array' ? { ...s, items: plain(s.items) } : s);

// ---- B, the narrow job

/** Under 600 tokens with its examples. The examples are earlier turns of the talk and no part of the instructions: written into them, the small ones handed the examples back as if somebody had said them.
 *  First whether there is anything to do at all, then the list. Day, hour and repeat can only be written in the forms our own code reads. */
const NARROW = `You read one thing a person said to their assistant and find what is still to be done, will take place, or was promised. A program files it. You do not reply to the person.

find: "something" if there is a thing still to do, a date to keep, or a promise. "nothing" if it only tells what has happened, money spent, a reading, a feeling or a remark, or if it is a question. "unsure" if you cannot tell what is meant, or if the day or the hour can be read in two ways: then the person is asked.

things, only for "something", in the order they were said; things to buy together are one:
- what: a few of their own words for it, without the day and the hour.
- who: the other person in it. Empty if there is none.
- day: today, tomorrow, mon to sun (the next one), next-mon, +3d, or a date such as 2027-01-08. "The 28th" is the next 28th, as a date. "By Monday" and "before Monday" are mon. Empty if no day was said.
- time: HH:MM on a 24-hour clock, or morning, afternoon, evening, night. A bare hour is the next one that makes sense: "gym at 6", said at 16:40, is 18:00. Empty if none was said.
- until: the last day, if one was said.
- repeat: daily, weekdays, weekly or monthly, if it comes again.
- rings: "yes" only if they ask to be reminded or woken.`;
const none = (find) => JSON.stringify({ find, things: [] }), some = (...x) => JSON.stringify({ find: 'something', things: x.map((y) => ({ what: '', who: '', day: '', time: '', until: '', repeat: '', rings: 'no', ...y })) });
const TALK = [
  ["now: Tuesday, 3 March 2026 at 09:10\nsaid: slept badly, coffee 90", none('nothing')],
  ["now: Tuesday, 3 March 2026 at 09:10\nsaid: tell P1 I'll send the drawings by thursday, and wake me at 5 tomorrow", some({ what: 'send the drawings', who: 'P1', day: 'thu' }, { what: 'wake up', day: 'tomorrow', time: '05:00', rings: 'yes' })],
  ["now: Saturday, 9 May 2026 at 20:30\nsaid: when did I last see the dentist?", none('nothing')],
].flatMap(([u, a]) => [{ role: 'user', content: u }, { role: 'assistant', content: a }]);
const text = { type: 'string', maxLength: 160 }, WEEK = '(mon|tue|wed|thu|fri|sat|sun)', DAY = { type: 'string', pattern: `^(|today|tomorrow|(next-)?${WEEK}|\\+[0-9]{1,2}d|20[0-9]{2}-[01][0-9]-[0-3][0-9])$` };
const KEYS = { what: text, who: text, day: DAY, time: { type: 'string', pattern: '^(|morning|afternoon|evening|night|[0-2][0-9]:[0-5][0-9])$' }, until: DAY, repeat: { type: 'string', enum: ['', 'daily', 'weekdays', 'weekly', 'monthly'] }, rings: { type: 'string', enum: ['yes', 'no'] } };
const THING = { type: 'object', additionalProperties: false, required: Object.keys(KEYS), properties: KEYS };
/** Whoever says "something" has to say what: one of them left the list empty in 13 of 133 answers. Those were asked again with this form, the others not. */
const SCHEMA = { anyOf: [[['something'], { minItems: 1, maxItems: 6 }], [['nothing', 'unsure'], { maxItems: 0 }]].map(([find, many]) => ({ type: 'object', additionalProperties: false, required: ['find', 'things'], properties: { find: { type: 'string', enum: find }, things: { type: 'array', items: THING, ...many } } })) };
const DOING = ['task', 'event'], NOTHING = ['spend', 'receive', 'log', 'words', 'ask_records', 'ask_words', 'ask_known'];
/** Money that is still owed or something that still comes: whether that is "to do" can be read either way, so they are asked of nobody. Chosen before any model was asked. */
const EITHER = ['q35', 'q37', 'j65', 'k62', 'p25', 'p51', 't47'];
/** English sentences of the used sets. `do`: all that is wanted is something to do or a date. `none`: nothing is. What the phone settles before any model, a sealed number or a danger, is left out. */
export function plainOnes() {
  const out = [], had = new Set();
  for (const s of ['', 'used5', 'used6', 'used7']) for (const c of sentences(s)) {
    const a = c.expect.acts; if ((c.lang && c.lang !== 'en') || c.expect.local || c.expect.unsure || !a.length || EITHER.includes(c.id) || had.has(c.text)) continue;
    const kind = a.every((x) => DOING.includes(x.do[0])) ? 'do' : a.every((x) => x.do.every((d) => NOTHING.includes(d))) && !must(c) ? 'none' : ''; if (kind) { had.add(c.text); out.push({ c, kind }); }
  }
  return out;
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = (now) => { const [y, m, d] = now.slice(0, 10).split('-').map(Number); return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${MONTHS[m - 1]} ${y} at ${now.slice(11, 16)}`; };
const nowOf = (c) => c.now || (c.world ?? world).now;
/** What came of one: `right`, `wrong`, `asks` (it said that it is not sure, so nobody is harmed and somebody is asked), `garbled`. `late`: a wrong day or hour with no doubt said, the worst that can happen here. */
export function verdict({ c, kind }, r) {
  if (!r?.out) return { is: 'garbled' }; if (r.out.find === 'unsure') return { is: 'asks' }; if (r.out.find === 'nothing') r = { ...r, out: { ...r.out, things: [] } }; if (kind === 'none') return { is: r.out.things.length ? 'wrong' : 'right', bad: r.out.things.length ? ['made something to do of it'] : [] };
  const acts = r.out.things.map((x) => ({ do: 'task', gloss: '', amount: '', ...x })), e = { ...c.expect, acts: c.expect.acts.map(({ amount: _, currency: __, ...w }) => ({ ...w, do: ['task'] })), forbid: undefined, unsure: undefined };
  const s = score({ ...c, expect: e }, { acts, unsure: 'none' }, c.world ?? world); return { is: s.ok ? 'right' : 'wrong', bad: s.bad, late: s.bad.some((b) => /\b(?:day|time|until|repeat)\b/.test(b)), rung: /\b(?:remind|wake|alarm)/i.test(c.text), rings: r.out.things.some((x) => x.rings === 'yes') };
}
const file = (as) => at(`trials/pocket-${as}.jsonl`), rowsOf = (as) => new Map(fs.readFileSync(file(as), 'utf8').trim().split('\n').map((l) => { const r = JSON.parse(l); return [r.id, r]; }));
const middle = (v) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }, share = (a, b) => `${a}/${b}`;
export function report(as, show) {
  const rows = rowsOf(as), all = plainOnes().filter((x) => rows.has(`${x.c.set} ${x.c.id}`)).map((x) => ({ ...x, r: rows.get(`${x.c.set} ${x.c.id}`) })).map((x) => ({ ...x, v: verdict(x, x.r) })), n = (k, f) => all.filter((x) => x.kind === k && f(x.v)).length, of = (k) => all.filter((x) => x.kind === k).length;
  if (show) for (const x of all) if (x.v.is !== 'right') console.log(`  ${x.v.is}${x.v.late ? ' LATE' : ''} ${x.c.id} ${JSON.stringify(x.c.text)}: ${(x.v.bad ?? []).join('; ')}\n      ${JSON.stringify(x.r.out ?? x.r.raw)}`);
  console.log(`${as.padEnd(18)} to do: right ${share(n('do', (v) => v.is === 'right'), of('do'))}, asks ${n('do', (v) => v.is === 'asks')}, wrong and sure ${n('do', (v) => v.is === 'wrong')}, of these a wrong day or hour ${n('do', (v) => v.is === 'wrong' && v.late)}, garbled ${n('do', (v) => v.is === 'garbled')} | nothing to do: right ${share(n('none', (v) => v.is === 'right'), of('none'))}, asks ${n('none', (v) => v.is === 'asks')} | rings: missed ${n('do', (v) => v.rung && v.rings === false)} of ${n('do', (v) => v.rung)}, for nothing ${n('do', (v) => v.rings && !v.rung)} | middle ${(middle(all.map((x) => x.r.ms)) / 1000).toFixed(1)} s, reads ${Math.round(middle(all.map((x) => x.r.reads)))} and writes ${middle(all.map((x) => x.r.writes)).toFixed(1)} tokens a second`);
}

/** The same form for a maker that knows no patterns and no longest list. A day that our code cannot read is then the model's own mistake. */
const loose = (s) => (Array.isArray(s) ? s.map(loose) : s && typeof s === 'object' ? Object.fromEntries(Object.entries(s).filter(([k]) => !['pattern', 'maxLength', 'maxItems'].includes(k)).map(([k, v]) => [k, loose(v)])) : s);
async function paid(as, limit) {
  const t = trial(['live', '--model', as, '--effort', 'low'], 'narrow'), purse = budget(limit), client = new (await import('@anthropic-ai/sdk')).default({ maxRetries: 0 }), rows = []; let stopped = 0, failed = 0;
  const one = async ({ c }) => {
    const id = `${c.set} ${c.id}`, b = t.body({ max_tokens: 700, system: [{ type: 'text', text: NARROW }], messages: [...TALK, { role: 'user', content: `now: ${when(nowOf(c))}\nsaid: ${c.text}` }], output_config: { format: { type: 'json_schema', schema: loose(SCHEMA) } } }), hold = t.worst({ ...b, messages: [{ content: JSON.stringify(b.messages) }] });
    if (!purse.has(hold)) { stopped++; return; } purse.add(hold); const at0 = performance.now();
    try {
      const m = await client.messages.create(b, { timeout: 60_000 }), u = m.usage; purse.add(t.cost(u) - hold); let out = null; try { out = JSON.parse(m.content.filter((x) => x.type === 'text').map((x) => x.text).join('')); } catch { /* cut off or refused */ }
      rows.push({ id, ...(out && SCHEMA.anyOf.some((x) => formed(plain(x), out)) ? { out } : { no: m.stop_reason === 'refusal' ? 'refused' : 'garbled' }), ms: Math.round(performance.now() - at0), tokens: [u.input_tokens, u.cache_creation_input_tokens ?? 0, u.cache_read_input_tokens ?? 0, u.output_tokens, 0] });
    } catch (e) { failed++; if (failed < 4) console.log(`  ${e.constructor.name} ${e.status ?? ''} ${String(e.error?.error?.message ?? '').slice(0, 200)}`); if (/^4/.test(String(e.status))) purse.add(-hold); }
  };
  const all = plainOnes(); await one(all.shift()); if (failed) { console.log('The first call failed, so nothing more was asked.'); process.exit(1); }
  await Promise.all(Array.from({ length: 8 }, async () => { while (all.length) await one(all.shift()); }));
  for (const d of ['trials', 'recorded']) fs.writeFileSync(at(`${d}/pocket-${as}.jsonl`), `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`); report(as, true);
  if (stopped) console.log(`The cap is reached: ${stopped} were not asked, and are counted neither as right nor as wrong.`); if (failed) console.log(`${failed} calls failed.`); process.exit(stopped || failed ? 1 : 0);
}

if (process.argv[1]?.endsWith('pocket.mjs')) {
  const args = process.argv.slice(2), dev = args.includes('--dev'), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), as = opt('as', ''), take = +opt('take', '0');
  if (args[0] === 'score') { for (const f of fs.readdirSync(at('trials/')).filter((x) => x.startsWith('pocket-'))) { const name = f.slice(7, -6); report(name, opt('show', '') === name); } process.exit(0); }
  if (mode(args)) { if (as !== 'claude-haiku-5-5' || !args.includes('--narrow') || !args.includes('--max-dollars')) { console.error('Only Haiku, only the narrow job, and with a cap.'); process.exit(2); } await paid(as, +opt('max-dollars', '0')); }
  if (!/^[a-z0-9-]+$/.test(as)) { console.error('--as needs a name in small letters.'); process.exit(2); }
  // Written after each answer, so that a run that is cut short goes on where it stopped.
  if (args[0] === 'narrow') {
    const had = fs.existsSync(file(as)) ? rowsOf(as) : new Map(), all = plainOnes().filter((x) => !dev || x.c.set === 'dev');
    for (const { c } of take ? all.filter((_, i) => i % Math.ceil(all.length / take) === 0) : all) { const id = `${c.set} ${c.id}`; if (had.has(id)) continue; const r = await ask(NARROW, `now: ${when(nowOf(c))}\nsaid: ${c.text}`, SCHEMA, 700, TALK); fs.appendFileSync(file(as), `${JSON.stringify({ id, ...r })}\n`); }
    report(as, args.includes('--show'));
  }
  if (args[0] === 'whole') {
    const [part, of] = opt('part', '1/1').split('/').map(Number), f = at(`trials/ways-pocket-${as}${of > 1 ? `-${part}` : ''}.jsonl`), way = `pocket-${as}`, had = new Set(fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l).q) : []), want = [];
    for (const c of sentences('')) await reading(c, async (job, input) => { if (job === 'understand') want.push({ id: c.id, input, q: question(job, input) }); return { ok: false, why: 'offline' }; });
    for (const x of (take ? want.slice(0, take) : want).filter((_, i) => i % of === part - 1)) { if (had.has(x.q)) continue; had.add(x.q); const b = body('understand', x.input), r = await ask(nameless(b.system[0].text), nameless(b.messages[0].content), b.output_config.format.schema, b.max_tokens), { ms: took, ...rest } = r; if (rest.out) rest.out = widened(rest.out); fs.appendFileSync(f, `${JSON.stringify({ way, job: 'understand', id: x.id, q: x.q, round: 0, ...rest, took, tries: 1 })}\n`); }
  }
}
