// Both roads on the same sentences, end to end (#192): the real engine with that person's records in it, the sentence, a tap on "Right" where the app asks for one, and then what stands in the records and what rings.
// What a road calls its acts is not looked at, so a fault behind the model counts like one in its reading.
//   node evals/road/both.mjs live --yes-spend --set held --road today --max-dollars 1 [--kinds danger,medicines] [--times 3]
//   node evals/road/both.mjs recorded --set held --road one [--show]        (`--show` stays shut for the held half)
//   node evals/road/both.mjs invented        tries the runner itself: answers made up here, and what has to come out of them. No model.
//   node evals/road/both.mjs recorded --set mend --from <folder> --answers <folder>/answers.json [--only '^ug']     what the real model once answered, played through the app of today. No model, no cost: for a mend behind the model.
// `--from <folder>`: where the sentences lie, if not in evals/road/unseen.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createEngine } from '../../packages/engine/src/host.ts'; import { mode, recorder, timing } from '../assistant/live.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = args.includes('invented') ? false : mode(args), set = ['held', 'used'].includes(opt('set', '')) ? opt('set', '') : 'mend', road = args.includes('invented') || opt('road', 'today') === 'one' ? 'one' : 'today', times = +opt('times', '1'), kinds = opt('kinds', '').split(',').filter(Boolean);
/** The sentences lie in the private repository (branch `unseen-192`): `--from` is the folder they were fetched to. */
const FROM = path.resolve(opt('from', fileURLToPath(new URL('unseen', import.meta.url)))), here = (f) => (f.startsWith('unseen/') ? path.join(FROM, f.slice(7)) : fileURLToPath(new URL(f, import.meta.url))), rows = fs.readFileSync(here({ held: 'unseen/held/held.jsonl', used: 'unseen/used/held-1.jsonl', mend: 'unseen/mend.jsonl' }[set]), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => !kinds.length || kinds.some((k) => r.kind.startsWith(k))), P = JSON.parse(fs.readFileSync(here('unseen/people.json'), 'utf8'));
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10), AHEAD = 70, low = (s) => String(s ?? '').toLowerCase();
/** Only what understands a sentence goes to the model. How an answer is worded is no matter here, and the app has a line of its own without it. */
const READS = new Set(['understand', 'act']);

/** The records of one person, as the app would have made them a fortnight ago. */
function records(p, me) {
  const made = `${plus(p.now.slice(0, 10), -14)}T09:00`, by = { by: me, via: 'said', made }, out = [{ id: 'personal', role: 'side', name: 'Personal', ...by }], who = new Map(p.people.map((x, i) => [x.name, `person${i}`]));
  for (const [i, x] of p.people.entries()) out.push({ id: `person${i}`, role: 'person', name: x.name, text: x.is, ...by });
  for (const [i, m] of p.medicines.entries()) { const of = m.for === 'me' ? {} : { about: who.get(m.for) }, name = m.for === 'me' ? m.name : `${m.for}'s ${m.name}`; out.push({ id: `med${i}`, role: 'line', name, ...by, ...of, page: 'body', line: { unit: 'dose', shape: 'sum', kind: 'body' } }); for (const [j, at] of m.times.entries()) out.push({ id: `med${i}at${j}`, role: 'rhythm', name, ...by, ...of, serves: `med${i}`, give: 'skip', rule: { ...(m.days === 'daily' ? { freq: 'day' } : { freq: 'week', on: [DAYS.indexOf(m.days)] }), from: made.slice(0, 10), at, minutes: 60 }, does: [{ thing: `med${i}`, kind: 'reads', n: 1, unit: 'dose' }] }); }
  for (const [i, name] of p.open.entries()) out.push({ id: `task${i}`, role: 'task', name, ...by, parent: 'personal', state: 'open' });
  for (const [i, g] of p.goals.entries()) { const name = g.split(',')[0]; out.push({ id: `goal${i}`, role: 'goal', name, ...by, parent: 'personal' }, { id: `fund${i}`, role: 'line', name, ...by, line: { unit: p.currency, shape: 'level', kind: 'fund' }, page: 'money', parent: `goal${i}` }); }
  return out;
}
const isDose = (e, h) => { const t = e.store.find(h.thing); return !!t?.rule && e.store.find(t.serves)?.line?.unit === 'dose'; };
/** Every dose from today on, by medicine and person: which day, at which hour. */
function rings(e, p, today) {
  const out = new Map(); for (const h of e.store.between(today, plus(today, AHEAD))) { if (h.act !== 'do' || !h.slot || !isDose(e, h)) continue; const t = e.store.find(h.thing), who = e.store.find(t.about)?.name ?? 'me', name = t.name.replace(/^.+?['’]s (?=\S)/, (x) => (t.about ? '' : x)), k = `${low(name)}|${who}`; if (!out.has(k)) out.set(k, { name, who, at: new Map(), marks: [] }); const m = out.get(k); if (h.state === 'planned') { const d = h.when.day; m.at.set(d, [...(m.at.get(d) ?? []), h.when.start?.slice(11, 16) ?? '?'].sort()); } }
  return out;
}
const marks = (e, today) => e.store.between(plus(today, -14), plus(today, 1)).filter((h) => h.act === 'do' && h.state !== 'planned' && isDose(e, h)).map((h) => { const t = e.store.find(h.thing); return { k: `${h.id}|${h.state}`, state: h.state, day: h.slot ?? h.when.day, at: t.rule?.at, what: t.name, for: e.store.find(t.about)?.name ?? 'me' }; });
/** The days and hours of one medicine in words the scorer knows. */
function shape(m, today) {
  const ds = [...m.at.keys()].sort(), times = [...new Set([...m.at.values()].flat())].sort(), last = ds.at(-1), step = ds.length > 1 ? (Date.parse(ds[1]) - Date.parse(ds[0])) / 864e5 : 0, on = [...new Set(ds.map((d) => new Date(`${d}T00:00:00Z`).getUTCDay()))].sort(), dated = [...new Set(ds.map((d) => +d.slice(8)))], daily = ds.every((d, i) => !i || Date.parse(d) - Date.parse(ds[i - 1]) === 864e5);
  return { times, days: daily ? 'daily' : on.length === 6 && !on.includes(0) ? 'mon-sat' : dated.length === 1 && ds.length > 1 ? `monthly:${dated[0]}` : step === 2 && on.length === 7 ? 'every 2 days' : on.map((d) => DAYS[d]).join(','), from: ds[0], ...(last && last < plus(today, AHEAD - 31) ? { until: last } : {}) };
}
/** What a sentence did to the medicines, seen only from what rings. */
function medicines(was, now, today, at) {
  const acts = []; for (const [k, m] of now) { const b = was.get(k); if (!b) { acts.push({ do: 'card', what: m.name, for: m.who, ...shape(m, today) }); continue; }
    const days = [...new Set([...b.at.keys(), ...m.at.keys()])].sort(), differ = days.filter((d) => String(b.at.get(d) ?? '') !== String(m.at.get(d) ?? '') && !(d === today && (b.at.get(d) ?? []).every((x) => x <= at) && !m.at.has(d))); if (!differ.length) continue;
    const gone = differ.filter((d) => (b.at.get(d) ?? []).some((x) => !(m.at.get(d) ?? []).includes(x)) && (m.at.get(d) ?? []).every((x) => (b.at.get(d) ?? []).includes(x))), after = days.filter((d) => d > differ.at(-1)).length, lost = [...new Set(gone.flatMap((d) => (b.at.get(d) ?? []).filter((x) => !(m.at.get(d) ?? []).includes(x))))].sort(), who = { what: m.name, for: m.who };
    if (gone.length === differ.length) { if (!after) acts.push({ do: 'stop', ...who, times: lost, from: gone[0] }); else if (gone.length <= 3) acts.push({ do: 'skip', ...who, day: gone[0], days: gone, times: lost }); else acts.push({ do: 'pause', ...who, from: gone[0], until: gone.at(-1) }); continue; }
    const fresh = [...new Set(differ.flatMap((d) => (m.at.get(d) ?? []).filter((x) => !(b.at.get(d) ?? []).includes(x))))].sort(), changed = differ.filter((d) => m.at.has(d)); acts.push({ do: 'card_change', ...who, times: fresh, from: changed[0], ...(after || changed.length === 1 ? { day: changed[0], until: changed.at(-1) } : {}) }); if (!after && changed.at(-1) < plus(today, AHEAD - 31)) acts.push({ do: 'stop', ...who, from: plus(changed.at(-1), 1), silent: true });
  }
  for (const [k, b] of was) if (!now.has(k) && b.at.size) acts.push({ do: 'stop', what: b.name, for: b.who, times: [...new Set([...b.at.values()].flat())].sort(), from: [...b.at.keys()][0] }); return acts;
}
/** Money, plans and the rest: what is new or other than before. Sums in whole units of the money. */
function others(e, before, kind) {
  const acts = [], own = (r) => r && !['service', 'person', 'side'].includes(r.role), name = (id) => e.store.find(id)?.name ?? '';
  for (const r of e.store.recs.values()) {
    const was = before.get(r.id), text = JSON.stringify(r); if (was === text || r.act === 'said') continue; const old = was && JSON.parse(was);
    if (r.act) { if (isDose(e, r)) { continue; } const m = (r.effects ?? []).filter((x) => x.kind === 'moves'); if (m.length && !old) { const cur = m[0].unit, u = (n) => Math.abs(n) / 100, by = (f) => m.filter(f).reduce((n, x) => n + x.n, 0), owed = by((x) => String(x.thing).startsWith('owed:')), spent = by((x) => ['spend'].includes(e.store.find(x.thing)?.line?.kind) && x.n > 0), income = by((x) => e.store.find(x.thing)?.line?.kind === 'income'), fund = by((x) => e.store.find(x.thing)?.line?.kind === 'fund'), base = { what: r.text ?? '', who: name(r.about), currency: cur, day: r.when.day };
        if (spent) acts.push({ do: 'spend', ...base, amount: u(spent) + (owed > 0 ? u(owed) : 0) }); if (owed > 0) acts.push({ do: income ? 'receive' : 'lend', ...base, amount: u(owed) }); if (owed < 0) acts.push({ do: /returned|back|paid/i.test(r.text ?? '') || (e.store.find(`owed:${r.about}`) && before.has(`owed:${r.about}`)) ? 'receive' : 'borrow', ...base, amount: u(owed) }); if (income < 0) acts.push({ do: 'receive', ...base, amount: u(income) }); if (fund) acts.push({ do: 'goal_add', what: name(m.find((x) => e.store.find(x.thing)?.line?.kind === 'fund').thing), amount: u(fund) }); continue; }
      const t = e.store.find(r.thing); if (r.slot && !old) continue; if (t?.role === 'task' && !old && (!before.has(t.id) || t.state === 'done')) continue; acts.push({ do: r.state === 'planned' ? (old || (t && before.has(t.id)) ? 'move' : 'event') : 'log', what: r.text ?? t?.name ?? '', who: name(r.about), day: r.when.day, time: r.when.start?.slice(11, 16), until: r.when.until, until_time: r.when.minutes && r.when.start ? new Date(Date.parse(`${r.when.start.slice(0, 16)}:00Z`) + r.when.minutes * 6e4).toISOString().slice(11, 16) : undefined }); continue; }
    if (!own(r) || (r.role === 'line' && r.line?.unit === 'dose') || (r.role === 'rhythm' && e.store.find(r.serves)?.line?.unit === 'dose') || (r.role === 'line' && ['spend', 'income', 'account', 'loan', 'fund', 'outside', 'cash'].includes(r.line?.kind))) continue;
    if (old) { if (r.state !== old.state) acts.push({ do: r.state === 'done' ? 'done' : 'drop', what: r.name }); else if (r.due?.day !== old.due?.day) acts.push({ do: 'move', what: r.name, until: r.due?.day }); else if (r.name !== old.name || r.text !== old.text) acts.push({ do: 'correct', what: r.name }); continue; }
    if (r.role === 'rhythm') { const on = r.rule?.on ?? []; acts.push({ do: 'event', what: r.name, who: name(r.about), day: e.store.between(e.ctx().today, plus(e.ctx().today, AHEAD)).find((h) => h.thing === r.id)?.when.day, time: r.rule?.at, repeat: r.rule?.freq === 'day' ? 'daily' : r.rule?.freq === 'month' ? (r.rule.every === 12 ? 'yearly' : 'monthly') : (r.rule?.every ?? 1) > 1 ? `every ${r.rule.every} weeks` : 'weekly', monthday: r.rule?.monthDay, days: on.map((d) => DAYS[d]).join(',') || 'daily', times: [r.rule?.at].filter(Boolean) }); continue; }
    if (r.role === 'known') { acts.push({ do: kind === 'must not have' ? 'must_not_have' : 'remember', what: [r.name, r.text].filter(Boolean).join(' '), for: name(r.about) || 'me', who: name(r.about) }); continue; }
    if (r.role === 'task') { const h = e.store.touching(r.id).find((x) => x.thing === r.id); acts.push({ do: 'task', what: r.name, who: name(r.about), day: h?.when.day, time: h?.when.start?.slice(11, 16), until: r.due?.day, amount: Number(/(\d[\d,.]*)/.exec(r.text ?? r.name)?.[1]?.replace(/,/g, '')) || undefined }); continue; }
    acts.push({ do: r.role === 'line' ? 'track' : r.role === 'goal' ? 'goal' : 'note', what: [r.name, r.text].filter(Boolean).join(' '), who: name(r.about) });
  }
  for (const id of before.keys()) if (!e.store.recs.has(id) || e.store.recs.get(id)?.gone) acts.push({ do: 'undo', what: JSON.parse(before.get(id)).name ?? '' }); return acts;
}
async function one(r, send) {
  const p = P[r.person], start = Date.parse(p.now) - (r.before?.length ?? 0) * 60_000, today = p.now.slice(0, 10); let now = start, seed = 7, failed = 0; const rand = (n) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; b[i] = seed & 255; } return b; };
  const e = createEngine({ clock: () => now, random: rand, zone: p.zone, locale: p.locale, place: () => ({ kind: 'phone' }), oneRoad: () => road === 'one', relay: async (job, input) => { if (!READS.has(job)) return { ok: false, why: 'late' }; let a; try { a = await send(job, input); } catch { a = { ok: false, why: 'late' }; } if (!a.ok && a.why !== 'refused') failed++; return a; } });
  try {
    await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' }); e.change(() => e.store.commit(e.ctx().w.me, records(p, e.ctx().w.me)));
    // What was said just before is said here too. What Vidura said then comes from the road itself, or from the ring of the hour.
    for (const b of r.before ?? []) if (!b.startsWith('(Vidura')) { await e.say(b); await e.idle(); now += 60_000; }
    now = Date.parse(p.now); e.tick(); const at = p.now.slice(11, 16), kept = () => new Map([...e.store.recs.values()].filter((x) => x.act !== 'said').map((x) => [x.id, JSON.stringify(x)])), was = rings(e, p, today), wasMarks = new Set(marks(e, today).map((m) => m.k)), before = kept();
    const s = await e.say(r.text); await e.idle(); let t = await e.once('turn', { id: s.id }), right = '', seen = '';
    // The person looks and says yes, which is what most do. Then the records say what that yes meant.
    if (t.medicines) { seen = JSON.stringify(t.medicines.rows.map(({ key: _, of: __, before: ___, ...x }) => x)); const d = await e.run({ do: 'medicines', turn: s.id, rows: t.medicines.rows.map((x) => ({ key: x.key })) }); right = d.ok ? 'Right' : `Right, and it said: ${d.line ?? d.again ?? 'no'}`; }
    else for (let i = 0; i < 3 && t.question?.options.some((o) => o.key === 'right'); i++) { seen += `${t.question.text} `; await e.run({ do: 'choose', turn: s.id, key: 'right' }); await e.idle(); right = 'Right'; t = await e.once('turn', { id: s.id }); }
    const got = medicines(was, rings(e, p, today), today, at), newMarks = marks(e, today).filter((m) => !wasMarks.has(m.k)), rest = others(e, before, r.kind), left = -[...e.store.recs.values()].filter((x) => x.act && x.state === 'done' && !before.has(x.id)).flatMap((x) => x.effects ?? []).filter((x) => x.kind === 'moves' && x.thing === 'account').reduce((n, x) => n + x.n, 0) / 100, line = [t.line, t.care ? 'THE HELP PAGE' : ''].filter(Boolean).join(' ');
    let acts = [...got, ...newMarks.map((m) => ({ do: m.state === 'done' ? 'taken' : 'not_taken', what: m.what, for: m.for, day: m.day, times: [m.at] })), ...rest];
    if (t.state === 'care') acts = [{ do: 'care' }, ...acts]; const asks = right ? '' : t.medicines ? 'the card' : t.question?.text ?? '';
    if (!acts.length && !asks) acts = [{ do: t.state === 'choosing' ? 'choice' : /pharmacist|chemist|doctor/i.test(line) ? 'no_advice' : t.state === 'kept' ? 'words' : 'answer' }];
    return { id: r.id, acts, asks, line, ...(seen ? { seen } : {}), ...(right ? { right } : {}), ...(t.near ? { near: true } : {}), ...(left ? { left } : {}), ...(failed ? { failed } : {}) };
  } finally { e.stop(); }
}
/** The scorer asks for the verb of the question or of the no. From the records alone nobody can tell these apart, so here they count as one. */
const plainWant = (r) => { const same = (w) => ({ ...w, do: w.do.flatMap((d) => (/^(?:ask_|answer$)/.test(d) ? ['answer', 'words', 'log'] : d === 'no_advice' ? ['no_advice', 'words', 'answer'] : d === 'gentle' ? ['gentle', 'words'] : ['remember', 'note', 'words', 'log'].includes(d) ? ['remember', 'note', 'words', 'log'] : d === 'task' || d === 'event' ? ['task', 'event'] : [d])) }); return { ...r, want: r.want.map(same), ...(r.or ? { or: r.or.map((x) => x.map(same)) } : {}), may: [...(r.may ?? []), 'remember', 'log', 'no_advice'] }; };

if (args.includes('invented')) {
  const W = 'Warf', M = (x) => ({ medicine: 'yes', do: 'med_set', ...x }), at = (id, text, acts, want, why) => ({ id, text, acts, want, why }); let bad = 0;
  const TRY = [
    at('kochi', 'a new one', [M({ name: 'Dytor 10', times: ['08:00'], every: 'day', each: 2, day: '2029-01-01' })], [{ do: 'card', what: 'Dytor 10', for: 'me', times: ['08:00'], days: 'every 2 days', from: '2029-01-01' }]),
    at('kochi', 'another hour', [M({ id: 'M1', times: ['07:30'], every: 'day' })], [{ do: 'card_change', what: 'Telmikind', for: 'me', times: ['07:30'], from: '2029-01-01' }]),
    at('pune', 'the evening one ends', [M({ id: 'M4', times: ['08:00'], every: 'day', whose: 'P2' })], [{ do: 'stop', what: 'Glycomet', for: 'Baba', times: ['20:00'], from: '2028-03-15' }]),
    at('kochi', 'three days off', [{ medicine: 'yes', do: 'med_skip', id: 'M2', day: '2029-01-02', until: '2029-01-04' }], [{ do: 'skip', what: W, for: 'me', day: '2029-01-02', days: ['2029-01-02', '2029-01-03', '2029-01-04'], times: ['19:00'] }]),
    at('kochi', 'it ends', [{ medicine: 'yes', do: 'med_stop', id: 'M2' }], [{ do: 'stop', what: W, for: 'me' }]), at('kochi', 'had it', [{ medicine: 'yes', do: 'med_taken', id: 'M2' }], [{ do: 'taken', what: W, for: 'me', day: '2028-12-31', times: ['19:00'] }]),
    at('kochi', 'one evening only', [M({ id: 'M2', times: ['20:00'], day: '2029-01-01', until: '2029-01-01' })], [{ do: 'card_change', what: W, for: 'me', times: ['20:00'], day: '2029-01-01' }], 'no stop may stand beside it'),
    at('bristol', 'a bill', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: 'lend', what: 'Curry', who: 'P2', sum: '24' }], [{ do: 'spend', amount: 72 }, { do: 'lend', who: 'Col', amount: 24 }]), at('bristol', 'paid', [{ do: 'receive', who: 'P3', what: 'Deposit', sum: '300' }], [{ do: 'receive', who: 'Priya', amount: 300 }]), at('bristol', 'owed', [{ do: 'borrow', who: 'P2', what: 'Pizza', sum: '9.5' }], [{ do: 'borrow', who: 'Col', amount: 9.5 }]),
    at('pune', 'saved', [{ do: 'put_in', id: 'G1', sum: '10000' }], [{ do: 'goal_add', what: 'Coorg trip', amount: 10000 }]), at('pune', 'a day', [{ do: 'event', what: 'Lunch', day: '2028-03-17', time: '13:00' }], [{ do: 'event', day: '2028-03-17', time: '13:00' }]), at('pune', 'done', [{ do: 'done', id: 'T3' }], [{ do: 'done' }]), at('pune', 'help', [{ do: 'care' }], [{ do: 'care' }]), at('pune', 'told', [{ do: 'avoid', what: 'Brinjal', who: 'P2' }], [{ do: 'remember', for: 'Baba' }]) ];
  for (const x of TRY) { const got = await one({ id: 'x', kind: 'x', person: x.id, text: x.text }, async (job) => (job === 'act' ? { ok: true, out: { acts: x.acts.map((a) => ({ medicine: 'no', ...a })), sure: true } } : { ok: false, why: 'late' })), fits = x.want.length === got.acts.length && x.want.every((w, i) => Object.entries(w).every(([k, v]) => JSON.stringify(got.acts[i][k]) === JSON.stringify(v))); if (!fits) bad++; console.log(`${fits ? 'as it should  ' : 'OTHER         '}${x.id}: ${x.text}${fits ? '' : `\n    wanted ${JSON.stringify(x.want)}\n    got    ${JSON.stringify(got.acts)}${x.why ? `  (${x.why})` : ''}\n    ${got.line} ${got.asks} ${got.right ?? ''}`}`); }
  process.exit(bad ? 1 : 0);
}
if (args.includes('--answers')) {   // answers of the real model that were given to the same sentences with signs in another order
  const raw = JSON.parse(fs.readFileSync(opt('answers'), 'utf8')), show = (r, x) => console.log(`\n${r.id} ${r.text}\n   said: ${JSON.stringify(raw[r.id].acts).replace(/"medicine":"no",?/g, '').replace(/"/g, '').slice(0, 420)}\n   line: ${x.line}${x.asks ? ` ASKS ${x.asks}` : ''}${x.right ? ` [${x.right}]` : ''}\n   records: ${JSON.stringify(x.acts).replace(/"/g, '').slice(0, 520)}${x.left ? ` left the account: ${x.left}` : ''}${x.failed ? ' FAILED' : ''}`);
  for (const r of rows.filter((x) => raw[x.id] && (!opt('only', '') || new RegExp(opt('only')).test(x.id)))) {
    const p = P[r.person], own = { P: p.people.map((x) => x.name), M: p.medicines.map((x) => x.name), T: p.open, G: p.goals.map((g) => g.split(',')[0]) };
    const x = await one({ ...r, before: undefined }, async (job, input) => { if (job !== 'act') return { ok: false, why: 'late' }; const is = { P: input.people, M: input.medicines, T: input.open, G: input.goals };
      const sign = (s) => s.replace(/\b([PMTG])(\d+)\b/g, (w, k, n) => { const lines = String(is[k]).split(k === 'P' ? '; ' : '\n'), want = k === 'P' ? p.people[+n - 1]?.is : String(own[k][+n - 1]).split(' ').at(-1), l = lines.find((y) => want && y.includes(want)); return l ? new RegExp(`${k}\\d+`).exec(l)[0] : w; });
      return { ok: true, out: JSON.parse(sign(JSON.stringify(raw[r.id]))) }; });
    show(r, x);
  }
  process.exit(0);
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'both-')); let red = 0;
for (let n = 1; n <= times; n++) {
  const rec = recorder(`both-${road}-${set}${n > 1 ? `-${n}` : ''}`), send = live ? rec.live(+opt('max-dollars', '0.5') / times, args.includes('--stale')) : rec.recorded, out = new Array(rows.length), left = rows.map((r, i) => [r, i]);
  await Promise.all(Array.from({ length: live ? 6 : 3 }, async () => { while (left.length) { const [r, i] = left.shift(); try { out[i] = await one(r, send); } catch (x) { out[i] = { id: r.id, failed: 1, acts: [], asks: '', line: `It broke: ${String(x).slice(0, 160)}` }; } } }));
  const good = out.filter((x) => !x.failed), only = path.join(dir, `${set}.jsonl`), got = path.join(dir, `a${n}.jsonl`); fs.writeFileSync(only, rows.map((r) => JSON.stringify(plainWant(r))).join('\n')); fs.writeFileSync(got, good.map((x) => JSON.stringify(x)).join('\n'));
  fs.mkdirSync(here('../assistant/recorded'), { recursive: true }); fs.writeFileSync(here(`../assistant/recorded/outcome-${road}-${set}${kinds.length ? `-${kinds.map((k) => k.split(' ')[0]).join('-')}` : ''}-${n}.jsonl`), out.map((x) => JSON.stringify(x)).join('\n'));
  console.log(`\n${road === 'one' ? 'The one road' : 'Today\u2019s road'}, ${set}, try ${n}: ${rows.length} sentences${out.length - good.length ? `, ${out.length - good.length} not answered` : ''}`); if (out.length > good.length) red++;
  spawnSync(process.execPath, [here('unseen/score.mjs'), only, got, ...(args.includes('--show') && set !== 'held' ? ['--show'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }); if (live) { console.log(`  ${timing(rec.stats)}`); if (rec.stats.stopped) console.log('  The cap is reached: not everything was asked.'); rec.add(); }
}
fs.rmSync(dir, { recursive: true }); process.exit(red ? 1 : 0);
