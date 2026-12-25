// Sixty used sentences for the models that Cloudflare runs itself, asked from somebody's own machine within the free allowance. No key passes through here: `cf` is signed in by whoever runs it.
// node evals/assistant/cloudflare.mjs make                                   writes cloudflare.json: the instructions and the form once, in the whole form, then the sentences. Nothing is asked
// node evals/assistant/cloudflare.mjs body h40                               one whole request, to paste somewhere
// node evals/assistant/cloudflare.mjs ask [--model gemma-off] [--first 5]     asks with `cf ai run`, one after the other, and saves recorded/ways-<model>.jsonl
// node evals/assistant/exam.mjs --than saved --ways gemma-off --show          scores it
// Read on developers.cloudflare.com on 22 December 2026: the fields of the request, that a form can be asked for and is not guaranteed (so our own code checks it), and 10,000 neurons a day without charge. Sixty sentences without thinking need about a quarter of that.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
import { formOf, questions, spread } from './ask.mjs';
import { body } from '../../packages/assistant/src/relay.ts';
import { must, sentences } from './cases.mjs';
import { MAKERS, nameless } from './makers.mjs';
import { at, json } from './phone.mjs';
import { request, WAYS } from './ways.mjs';

/** Neurons for a million tokens in and out, only to stop in time. */
const NEURONS = { 'gemma-off': [9091, 27273], 'gemma-on': [9091, 27273], 'gptoss-20b': [18182, 27273], 'qwen-27b': [40909, 290909] }, STOP = 8000, HOW_MANY = 60, STRICT = 20;
/** Twenty strict ones and forty others, one language after the other, the same ones every time. */
async function chosen() {
  const used = sentences().filter((c) => /^used/.test(c.set)), can = new Set((await questions(['understand'])).map((q) => q.id)), of = (v, n) => spread(v.filter((c) => can.has(c.id)).map((c) => ({ ...c, expect: { ...c.expect, local: undefined, acts: [{ do: ['words'] }] }, tags: [] })), n).map((c) => c.id);
  return [...of(used.filter(must), STRICT), ...of(used.filter((c) => !must(c)), HOW_MANY - STRICT)];
}
/** The request of a sentence, from the file alone. */
export const bodyOf = (file, said, thinking = false) => ({ messages: [{ role: 'system', content: file.instructions }, { role: 'user', content: said }], response_format: { type: 'json_schema', json_schema: { name: 'reading', strict: true, schema: file.schema } }, max_completion_tokens: thinking ? 3200 : 800, temperature: 0, chat_template_kwargs: { enable_thinking: thinking } });
/** What came back, whether or not it is wrapped in `result`, as rows of the exam. */
export function rowOf(way, q, got, ms, form, schema) {
  const m = got?.result ?? got, plain = m?.choices ? m : { choices: [{ finish_reason: 'stop', message: { content: typeof m?.response === 'string' ? m.response : JSON.stringify(m?.response ?? '') } }], usage: m?.usage }, r = MAKERS.deepseek.read(plain, schema);
  return { way, job: 'understand', id: q.id, q: q.q, form, round: 0, ...('out' in r ? { out: r.out } : { no: r.no }), tokens: r.tokens, ms: Math.round(ms), tries: 1 };
}

if (process.argv[1]?.endsWith('cloudflare.mjs')) {
  const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
  if (args[0] === 'make') {
    const ids = await chosen(), all = new Map((await questions(['understand'])).map((q) => [q.id, q])), b = body('understand', {}, 'whole'), langs = new Map(sentences().map((c) => [c.id, c.lang ?? 'en']));
    fs.writeFileSync(at('cloudflare.json'), `${JSON.stringify({ about: 'Invented people. Made by cloudflare.mjs from the used sets; `said` is what the phone would send, already masked.', form: formOf('today', { job: 'understand', input: {} }), instructions: nameless(b.system[0].text), schema: b.output_config.format.schema, questions: ids.map((id) => ({ id, q: all.get(id).q, lang: langs.get(id), said: nameless(request('today', 'understand', all.get(id).input).messages[0].content) })) }, null, 1)}\n`); console.log(`${ids.length} sentences, ${new Set(ids.map((i) => langs.get(i))).size} languages`);
  } else {
    const file = json('cloudflare.json'); if (file.form !== formOf('today', { job: 'understand', input: {} })) console.log('The instructions have changed since this file was made: run `make` again.');
    if (args[0] === 'body') { const q = file.questions.find((x) => x.id === args[1]); console.log(q ? JSON.stringify(bodyOf(file, q.said), null, 1) : 'No such sentence in the file.'); process.exit(q ? 0 : 2); }
    const way = opt('model', 'gemma-off'); if (args[0] !== 'ask' || !NEURONS[way]) { console.error(`make, body <id>, or ask with --model ${Object.keys(NEURONS).join('|')}`); process.exit(2); }
    const rows = []; let neurons = 0;
    for (const q of file.questions.slice(0, +opt('first', '60'))) {
      if (neurons > STOP) { console.log('Close to the free allowance of a day: stopped.'); break; }
      const t = performance.now(), p = spawnSync('cf', ['ai', 'run', WAYS[way].model, '--body', JSON.stringify(bodyOf(file, q.said, WAYS[way].effort === 'on'))], { encoding: 'utf8', timeout: 90_000 }), ms = performance.now() - t; if (p.error || p.status) { console.log(`${q.id}: cf did not answer (${p.error?.code ?? p.status})`); if (!rows.length) process.exit(1); rows.push({ way, job: 'understand', id: q.id, q: q.q, form: file.form, round: 0, no: 'busy', tokens: [0, 0, 0, 0, 0], ms: Math.round(ms), tries: 1 }); continue; }
      let got = null; try { got = JSON.parse(p.stdout.slice(p.stdout.indexOf('{'))); } catch { /* counted as broken */ } const r = rowOf(way, q, got, ms, file.form, file.schema); rows.push(r); neurons += ((r.tokens[0] + r.tokens[2]) * NEURONS[way][0] + r.tokens[3] * NEURONS[way][1]) / 1e6;
    }
    fs.writeFileSync(at(`recorded/ways-${way}.jsonl`), `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`); console.log(`${rows.length} answers, ${rows.filter((r) => r.no).length} of them broken or none, about ${Math.round(neurons)} neurons. The waits hold the start of \`cf\` as well.`);
  }
}
