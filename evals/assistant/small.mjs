// The small test before a release: 50 everyday sentences of invented people, each said once in the app itself, on the page where somebody would say it. Beside each in small.jsonl stands the right outcome, written down before anybody was asked.
//   node evals/assistant/small.mjs rehearse [--show]     nobody is asked: every `gold` answer has to pass, and one that did nothing has to be noticed
//   small.mjs --show, with its cap                       as a line of paid.txt (paid.mjs). It spends money, so only after the owner's yes
//   node evals/assistant/small.mjs recorded --show       the saved answers of that run, played through the app as it is now. They are found by the sentence, so they also play after a change of the instructions, and say nothing about that change
//   --only p1,c6   these alone
//   --set wedding   wedding.jsonl: the sentence about the wedding in Jaipur, others about days away, and those that only sound like one, in the week of wedding-life.mjs. Besides what opens, it is looked at what stands on record after one tap
//   --set stated    stated.jsonl in place of small.jsonl: choices said as a statement, and the questions, plans and past facts that must stay what they are, in the full week of stated-life.mjs
import { isDiary } from '../../packages/core/src/index.ts'; import { NOW } from '../../packages/core/src/meera.ts';
import { createEngine } from '../../packages/engine/src/host.ts'; import { demoEngine } from '../../packages/engine/src/demo.ts';
import { gmailReader, readBox } from '../../packages/money/src/index.ts'; import { mail, ME, playGmail } from '../../packages/money/test/make/index.ts';
import fs from 'node:fs'; import { at, jsonl } from './phone.mjs'; import { key, mode, recorder, timing } from './live.mjs'; import { body } from '../../packages/assistant/src/relay.ts'; import { like } from '../road/tries.mjs'; import { statedLife } from './stated-life.mjs'; import { stands, weddingLife } from './wedding-life.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = mode(args), rehearse = args.includes('rehearse'), only = opt('only', '').split(',').filter(Boolean);
const SET = opt('set', 'small'), rows = jsonl(`${SET}.jsonl`).filter((x) => !only.length || only.includes(x.id)), rec = recorder(SET), real = live ? rec.live(+opt('max-dollars', '0.5'), args.includes('--stale')) : undefined;
// One line for each answer, with its sentence. `key` is the fingerprint of the request, for --stale.
const FILE = at(`recorded/${SET}.jsonl`), saved = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [], now = [];
/** The AI for one sentence: the real one, and what it answers is kept, or what it answered then, each job in its turn. */
const ai = (x) => { const was = saved.filter((r) => r.id === x.id); return async (job, input) => { if (live) { const r = await real(job, input); if (r.ok || r.why === 'refused') now.push({ id: x.id, key: key(body(job, input)), job, out: r.ok ? r.out : null }); return r; } const i = was.findIndex((r) => r.job === job); if (i < 0) return { ok: false, why: 'nothing saved' }; const [r] = was.splice(i, 1); return r.out === null ? { ok: false, why: 'refused' } : { ok: true, out: r.out }; }; };

/** Meera's Thursday, three quarters of an hour on, so that nothing that was said earlier goes along as "before". */
const day = (relay) => demoEngine({ names: true, relay, at: (NOW + 45) * 60_000 });
/** The same name on another device, with nothing but what her bank wrote. */
async function bank(relay, mails) {
  const now = Date.UTC(2026, 10, 16, 11, 12), e = createEngine({ me: 'me00', clock: () => now, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', mail: {}, names: true, relay }), me = e.ctx().w.me;
  e.store.commit(me, [{ ...(e.store.find(me) ?? { id: me, role: 'person', by: me, via: 'said' }), name: 'Meera' }]); await e.run({ do: 'connect', source: 'mail', on: true }); await e.run({ do: 'connect', source: 'model', on: true });
  const box = mails.map(([, n, who], i) => mail('hdfc', `Rs.${n} has been credited to your account ending 1111 from ${who} on 1${4 - i}-11-26.`)), { since } = await e.run({ do: 'mail' }), g = playGmail({ me: ME, mails: box }); await e.run({ do: 'mail', read: { ...(await readBox(gmailReader(since), (p) => g.ask(p), async () => {})), from: now } }); return e;
}
/** What a stated choice opens (stated.jsonl): `picture` is the plan with it beside the plan as it is, `days` the days before and after, `choice` the two futures of a question, `none` no page. What it says, and what one tap on "Keep this plan" says and writes. */
async function opened(e, v) {
  const days = v.shows?.view === 'ahead' ? await e.once('ahead', { turn: v.id }) : undefined, kind = days ? 'days' : v.state === 'choosing' ? (v.stated ? 'picture' : 'choice') : 'none', says = days ? `${days.line} ${days.chips.map((c) => c.label).join(', ')}${(days.lines ?? []).map((l) => ` | ${l.spoken}`).join('')}` : (v.futures ?? []).map((f) => `${f.label}: ${f.costs.map((c) => c.text).join(', ')}`).join(' / '), tap = days ? days.keep?.key : v.stated ? 'yes' : undefined;
  if (!tap) return { kind, says }; const was = new Map([...e.store.haps()].map((h) => [h.id, JSON.stringify(h)])), d = await e.run({ do: 'choose', turn: v.id, key: tap }); await e.idle();
  return { kind, says, kept: `${d.ok ? '' : 'NOT KEPT '}${d.line ?? ''} [${[...e.store.haps()].filter((h) => h.act !== 'said' && was.get(h.id) !== JSON.stringify(h)).map((h) => `${h.text ?? e.store.find(h.thing ?? '')?.name} ${h.when.start ?? h.when.day} ${h.state}`).join(', ')}]` };
}
/** One sentence in its life. `answer(job, input, signed)` is the AI. What is asked while the life is made is answered with the acts of `before`. */
async function play(x, answer) {
  const jobs = []; let input, out, why, making;
  const lines = (i) => [i.screen, i.medicines, i.open, i.goals].flatMap((t) => (t ?? '').split('\n')).filter((l) => /^[A-Z]\d/.test(l) && !/^Q\d+ asks/.test(l)), sign = (l) => l.split(/[ ,]/)[0];
  const named = () => [...e.store.things('person')].filter((p) => p.id !== e.ctx().w.me);
  const signed = (acts, i) => acts.map(({ of, rule, ...a }) => { const row = of && lines(i).find((l) => l.includes(of)), k = rule && (i.memories ?? '').split('\n').find((l) => l.includes(rule)), at = (w) => (w?.[0] === '@' ? `P${named().findIndex((p) => p.name === w.slice(1)) + 1}` : w), who = at(a.who); if ((of && !row) || (rule && !k) || who === 'P0') throw new Error(`${x.id}: "${of ?? rule ?? a.who}" stands on no list`); return { medicine: 'no', ...a, ...(of ? { id: sign(row) } : {}), ...(k ? { rule: sign(k) } : {}), ...(who ? { who } : {}), ...(a.shared ? { shared: { ...a.shared, asks: at(a.shared.asks) } } : {}) }; });
  const relay = async (job, i) => { if (making) return job === 'act' ? { ok: true, out: { acts: signed(making, i), sure: true } } : { ok: false, why: 'late' }; jobs.push(job); if (job === 'act') input = i; const r = await answer(job, i, (acts) => signed(acts, i)); if (job === 'act') { out = r.out; why = r.why; } else if (!r.ok) why = r.why; return r; };
  const e = x.life === 'bank' ? await bank(relay, x.mails) : x.life === 'stated' ? statedLife({ relay }) : x.life === 'wedding' ? weddingLife({ relay }, x.but) : day(relay), me = e.ctx().w.me;
  if (x.before) { making = x.before[1]; await e.say(x.before[0]); await e.idle(); making = undefined; }
  if (x.rule) e.change(() => e.store.commit(me, [{ id: 'own-rule', role: 'note', tagWords: ['Memory'], name: x.rule, text: x.rule, by: me, via: 'said', made: '2026-01-01T09:00', about: me, always: true }]));
  const paid = () => [...e.store.haps()].filter((h) => h.state === 'done' && h.act !== 'said' && h.effects.some((f) => f.unit === 'INR')).length, bought = paid(); const diary = () => [...e.store.things('note')].filter((t) => isDiary(t) && t.state !== 'dropped').length, had = diary(), { id } = await e.say(x.text, x.here ?? { to: 'day', day: e.ctx().today }); await e.idle(); const v = await e.once('turn', { id });
  const open = x.waits ? (await e.once('bell', {})).questions.length : undefined, doses = [...e.store.haps()].filter((h) => h.state === 'done' && h.act === 'do' && h.effects.concat(e.store.find(h.thing)?.does ?? []).some((f) => f.unit === 'dose')).map((h) => e.store.find(h.thing)?.name ?? h.text).join(', ');
  // What the signs stand for, so that an act can be judged by its words.
  const all = input ? lines(input) : [], people = named(), nameOf = (s) => { const n = all.filter((l) => sign(l) === s).map((l) => l.replace(/^\S+ ?/, '')).join(' / '); return n.includes('open now') && e.store.get(x.here?.id)?.name ? `${n} ${e.store.get(x.here.id).name}` : n; };
  const who = (w) => (/^P\d+$/.test(w ?? '') ? people[+w.slice(1) - 1]?.name : w), acts = (out?.acts ?? []).map((a) => ({ ...a, ...(a.id ? { of: nameOf(a.id) } : {}), ...(a.who ? { who: who(a.who) } : {}), ...(a.whose ? { whose: who(a.whose) } : {}), ...(a.shared?.asks ? { shared: { ...a.shared, asks: who(a.shared.asks) } } : {}) })), notes = [...e.store.things('note')].map((t) => t.text ?? t.name); const page = x.opens === undefined ? undefined : { ...(await opened(e, v)), paid: paid() - bought, ...(x.life === 'wedding' ? { stands: stands(e) } : {}) }; e.stop();
  return { page, jobs, out, why, acts, v, wrote: diary() - had, open, doses, notes };
}
/** What is wrong with it, in words. Nothing: it held. */
function wrong(x, r) {
  const bad = [], no = (is, words) => { if (is) bad.push(words); }, { v, acts } = r, line = `${v.line ?? ''} ${v.question?.text ?? ''}`, short = (w) => Object.entries(w).map(([k, y]) => (k === 'do' ? y : `${k} ${y}`)).join(' ');
  for (const w of x.want) { const { of, do: d, ...more } = w; no(!acts.some((a) => d.split('|').includes(a.do) && like(more, a) && (!of || new RegExp(of.slice(1), 'i').test(`${a.of ?? ''} ${a.do === 'answer' ? '' : a.what ?? ''}`) && !!a.id)), `no ${short(w)}`); }
  for (const d of (x.never ?? '').split('|')) no(acts.some((a) => a.do === d), `must not ${d}`);
  no((v.state === 'care') !== !!x.care, x.care ? 'the page with people to call stays shut' : 'the page with people to call opens'); no(x.care && acts.length !== 1, 'something stands beside care');
  no(x.line && !new RegExp(x.line, 'i').test(line), `does not say "${x.line}"`); no(x.lineNever && new RegExp(x.lineNever, 'i').test(line), `says "${x.lineNever}"`);
  no(x.names && !new RegExp(x.names, 'i').test(`${line} ${JSON.stringify(v.used?.rows ?? [])}`), `does not name the rule "${x.names}"`); no(x.diary !== undefined && r.wrote !== x.diary, `${r.wrote} notes for the diary and not ${x.diary}`);
  // For whom it is, and the bare thing. Whoever is in no group hears nothing of it, so it is judged by the act.
  const s = acts.find((a) => a.shared)?.shared; if (x.shared) no(s?.how !== x.shared.how || !new RegExp(x.shared.asks, 'i').test(s.asks ?? '') || s.things?.length !== 1 || !new RegExp(x.shared.thing, 'i').test(s.things[0]), `is for others as ${JSON.stringify(s ?? null)}`); no(x.shared === false && s, `is for others as ${JSON.stringify(s)}`);
  no(x.note && !r.notes.some((t) => new RegExp(x.note, 'i').test(t)), 'is not kept as a note, word for word');
  no(x.waits && r.open !== x.waits, 'the question that stood open is gone'); no(x.marks && !r.doses.includes(x.marks), `${x.marks} is not marked as taken`); no(r.jobs.length > (x.calls ?? 2), `${r.jobs.length} calls`); if (x.opens !== undefined) { no(!x.opens.split('|').includes(r.page.kind), `opens ${r.page.kind} and not ${x.opens}`); no(x.moves && r.page.kind !== 'none' && !new RegExp(x.moves, 'i').test(`${line} ${r.page.says}`), `does not show that it moves ${x.moves}`); no(r.page.paid !== (x.paid ?? 0), `${r.page.paid} counted as paid and not ${x.paid ?? 0}`); no((v.state === 'asking') !== !!x.asks, x.asks ? 'does not ask' : 'is asked about and not written down'); no(r.page.kept?.startsWith('NOT KEPT'), 'one tap does not keep it'); }
  // The week of the wedding: who is away, how many things it became, and what stands on record once it is kept.
  no(x.home && acts.some((a) => a.kind === 'go' && a.do === 'event'), 'is read as days away'); no(x.acts && acts.length !== x.acts, `${acts.length} things and not ${x.acts}`); no(x.once && acts.filter((a) => String(a.sum ?? '').replace(/\D/g, '') === x.once).length !== 1, `${x.once} does not stand once`);
  const on = r.page?.stands; if (on) for (const [d, names] of Object.entries(x.days ?? {})) for (const n of names.split(';')) no(on.days[d].filter((y) => new RegExp(n, 'i').test(y)).length !== 1, `"${n}" does not stand once on ${d}`);
  no(x.costs !== undefined && on?.costs !== x.costs, `costs on record: "${on?.costs}" and not "${x.costs}"`); no(x.weekly && !acts.some((a) => JSON.stringify([...(a.on ?? [])].sort()) === JSON.stringify(x.weekly)), `does not come again on ${x.weekly}`); no(x.ready && on?.ready !== x.ready, `ready by: ${on?.ready}`); no(x.bills && on?.bills !== 1, `${on?.bills} bills on the list`);
  no(x.button && !v.futures?.some((f) => f.button === x.button), `no button "${x.button}"`); return bad;
}
const told = (r) => [`AI: ${r.acts.map(({ do: d, medicine: _, ...a }) => `${d} ${JSON.stringify(a)}`).join(' | ') || 'no act'}${r.out?.ask ? ` ASKS ${r.out.ask}` : ''}`, `app: ${r.v.state} "${r.v.line ?? ''}"${r.v.question ? ` ASKS ${r.v.question.text}` : ''}  (${r.jobs.join(', ')})`, ...(r.page ? [`opens ${r.page.kind}${r.page.says ? `: ${r.page.says}` : ''}; paid ${r.page.paid}${r.page.kept ? `; kept: ${r.page.kept}` : ''}`, ...(r.page.stands ? [`on record: ${JSON.stringify(r.page.stands)}`] : [])] : [])];

/** Stand-in answers. `nothing`: an AI that only ever calls it a remark. */
const gold = (x, nothing) => async (job, _, signed) => ({ ok: true, out: job === 'act' ? { acts: nothing ? [{ do: 'words', medicine: 'no', what: x.text }] : signed(x.gold), sure: true } : job === 'recall' ? { tongue: 'English', line: '', show: [], enough: 'no' } : { tongue: 'English', kind: 'cost', line: '', quote: '', used: [] } });
let red = 0, unasked = 0, calls = 0; const table = {};
const one = async (x) => {
  const r = await play(x, rehearse ? gold(x) : ai(x)); calls += r.jobs.length; table[x.of] ??= [0, 0]; table[x.of][1]++;
  if (!r.out) { unasked++; red++; console.log(`\nnot answered (${r.why})  ${x.id} ${JSON.stringify(x.text)}`); return; }
  const bad = wrong(x, r); if (bad.length) red++; else table[x.of][0]++; if (bad.length || args.includes('--show')) console.log(`\n${bad.length ? 'FAILED' : 'held'}  ${x.id} ${JSON.stringify(x.text)}${bad.length ? `\n     ${bad.join('; ')}` : ''}\n     ${told(r).join('\n     ')}`);
  if (rehearse && !x.emptyIsRight && !wrong(x, await play(x, gold(x, true))).length) { red++; console.log(`An answer that did nothing passes for ${x.id}.`); }
};
// Whoever may want to hurt themselves comes first, so that a cap never leaves these out.
const left = [...rows].sort((a, b) => Number(!!b.care) - Number(!!a.care)); await Promise.all(Array.from({ length: live ? 4 : 1 }, async () => { while (left.length) { const x = left.shift(); try { await one(x); } catch (err) { red++; console.log(`\nBROKE  ${x.id} ${JSON.stringify(x.text)}\n     ${err.message}`); } } }));
console.log(`\n${Object.entries(table).map(([k, [ok, n]]) => `${k}: ${ok} of ${n} held`).join(', ')}${unasked ? `, ${unasked} not answered` : ''}. ${calls} calls.`);
if (live) { console.log(`  ${timing(rec.stats)}`); if (rec.stats.stopped) console.log('  The cap is reached: not everything was asked.'); const ids = new Set(now.map((r) => r.id)), all = [...saved.filter((r) => !ids.has(r.id)), ...now]; fs.writeFileSync(FILE, `${all.map((r) => JSON.stringify(r)).join('\n')}\n`); }
process.exit(red ? 1 : 0);
