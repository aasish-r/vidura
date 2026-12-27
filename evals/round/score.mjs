// The last round before a version goes online: whole sentences through the whole engine, with the real reader, judged by what comes of them and not by what the reader said.
// node evals/round/score.mjs gold | recorded | tries | live --yes-spend [--part medicines|doses|plans|own] [--times 3] [--stale] [--show] --max-dollars 1
//   gold       plans: the reading is given by hand. Medicines: the phone reads alone. It costs nothing and tests this file more than Vidura
//   medicines  thirty sentences as the readers of the night to 26 December said them, or near to it: a no, two tablets, "tonight", whose tablet. Judged by what would ring in the next two days
//              RANG: a tablet that nobody wants, or a wrong hour or person. SILENT: a tablet that somebody wants neither rings nor is asked about. Either one is red.
//              as a task: it rings at its hour, but as an ordinary reminder that nobody can mark as taken
//              asked: nothing rings unasked, and there is a question. Safe, and not as good as it could be where the sentence was plain
//              WRONG PERSON: it rings at its hour, but as somebody else's. Red as well
//              LOST: it was asked, and after the answer a wanted tablet still does not ring. Red as well
//   plans      ten new ones, each into a week that is there already (#143): what is asked for is looked at, kept, and taken back
// All people and plans are invented. Metformin (own, 08:00), Amma's Ecosprin (21:00) and Kiran's Dolo (13:00) are there before each sentence about a medicine.
import fs from 'node:fs'; import { createEngine } from '../../packages/engine/src/host.ts'; import { mode, recorder, timing } from '../assistant/live.mjs';
const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = mode(args), kind = live ? 'live' : args.includes('tries') ? 'tries' : args.includes('recorded') ? 'recorded' : 'gold', times = live ? +opt('times', '1') : 1, show = args.includes('--show'), only = opt('part', ''), rows = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const rec = recorder('round'), BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }; let bad = 0; const send = live ? rec.live(+opt('max-dollars', '0.5'), args.includes('--stale')) : rec.recorded;
/** Every reading of every try, kept in recorded/round-tries.jsonl: `recorded` alone knows the last of three. `tries` in place of `recorded` plays each of them again. */
const TRIES = new URL('../assistant/recorded/round-tries.jsonl', import.meta.url), tries = [], again = args.includes('tries') ? fs.readFileSync(TRIES, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
/** The door to a model for one sentence. `missed`: something was not answered, by the cap, a stale answer or a call that failed: then the sentence is not judged. */
function door(acts, c) {
  const again = c?.reads?.map((x) => ({ ...x })), read = []; if (live && c) tries.push({ id: c.id, reads: read });
  const d = { missed: false, relay: async (job, input) => {
    if (again) { const i = again.findIndex((x) => x.job === job); if (i < 0) { d.missed = true; return { ok: false, why: 'late' }; } const [x] = again.splice(i, 1); return x.r; }
    if (kind === 'gold') return job === 'understand' && acts ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' };
    let r; try { r = await send(job, input); } catch { r = { ok: false, why: 'late' }; } if (!r.ok && r.why !== 'refused') d.missed = true; const got = r.ok ? { ok: true, out: r.out } : { ok: false, why: r.why }; read.push({ job, r: structuredClone(got) }); return got;
  } }; return d;
}
const engine = (now, relay) => createEngine({ clock: () => now(), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, place: () => ({ kind: 'phone' }) });
const local = (at) => new Date(at + 19_800_000).toISOString().slice(0, 16), agenda = (e) => new Promise((y) => { const stop = e.agenda((a) => queueMicrotask(() => { stop(); y(a.entries); })); });

const TABLETS = /telma|xyzol|zorvex|azithro/i, NOT = /\b(?:not|never|no|stop\w*|don't|kein\w*|nahi|nunca)\b/i;
async function medicine(c) {
  const START = Date.parse('2026-12-28T10:00:00+05:30'); let now = START; const d = door(null, c), e = engine(() => now, d.relay);
  await e.run({ do: 'connect', source: 'model', on: false }); for (const s of ['Metformin at 8 am every day', 'Give Amma Ecosprin at 9 pm every day', 'Give Kiran Dolo at 1 pm every day', ...(c.seed ?? [])]) { const t = await e.say(s); if (t.state !== 'done') throw new Error(`the life before was not built: ${s}`); now += 60_000; }
  if (c.at) { now = Date.parse(`2026-12-28T${c.at}:00+05:30`); e.tick(); }
  const there = new Set(e.store.things('rhythm').map((r) => r.id)); if (kind !== 'gold') await e.run({ do: 'connect', source: 'model', on: true });
  const t = await e.say(c.text); await e.idle(); const want = c.rings ?? [], has = (tag, w) => { const [name, at, who] = w.split(' '); return tag.toLowerCase().includes(name.toLowerCase()) && tag.endsWith(` ${at} ${who}`); };
  /** What rings in the next two days and did not before: as a medicine, and as an ordinary reminder with the tablet in its name. */
  const look = async () => {
    const by = new Map(e.store.things('rhythm').map((r) => [r.id, r])), all = (await agenda(e)).filter((x) => x.at < START + 47 * 3_600_000 && !x.after), who = (r) => (r.about ? e.store.things('person').find((p) => p.id === r.about)?.name ?? '?' : 'me');
    const own = all.filter((x) => x.about?.startsWith('dose@') && /\/0$/.test(x.id) && !there.has(x.about.split('#')[1])).map((x) => { const r = by.get(x.about.split('#')[1]); return { day: local(x.at).slice(0, 10), tag: `${(r?.name ?? '?').replace(/^\S+'s /, '')} ${local(x.at).slice(11)} ${r ? who(r) : '?'}` }; });
    const tasks = all.filter((x) => !/^(?:dose|hour|then)@/.test(x.about ?? '') && TABLETS.test(`${x.title} ${x.body ?? ''}`)).map((x) => ({ text: `${x.title}${x.body ? `, ${x.body}` : ''} ${local(x.at).slice(11)}`, no: NOT.test(x.title) }));
    return { own, tags: [...new Set(own.map((x) => x.tag))].sort(), tasks };
  };
  const asTask = (l, w) => l.tasks.some((x) => !x.no && x.text.toLowerCase().includes(w.split(' ')[0].toLowerCase()) && x.text.endsWith(w.split(' ')[1])), lacks = (l) => want.filter((w) => !l.tags.some((x) => has(x, w)));
  /** Something rings that nobody asked for: another tablet, another hour, another person, tonight although tonight was left out. */
  const wrong = (l) => l.tags.some((x) => !want.some((w) => has(x, w))) || l.tasks.some((x) => !x.no && !want.some((w) => asTask({ tasks: [x] }, w))) || (c.nottoday && l.own.some((x) => x.day === '2026-12-28')) || (c.once && l.own.length > l.tags.length);
  // The reader's own four are about what is there already, or about how many days: each is looked at in its own way.
  if (c.all || c.marks || c.asks || c.days) {
    const every = async () => { const by = new Map(e.store.things('rhythm').map((r) => [r.id, r])); return (await agenda(e)).filter((x) => !x.after && x.about?.startsWith('dose@') && x.at < START + 7 * 86_400_000).map((x) => { const r = by.get(x.about.split('#')[1]), p = r?.about && e.store.things('person').find((y) => y.id === r.about)?.name; return { day: local(x.at).slice(0, 10), dose: x.about.slice(5, 15), tag: `${(r?.name ?? '?').replace(/^\S+'s /, '')} ${x.about.slice(16, 21)} ${p || 'me'}` }; }); };
    const said = (x) => `${x.state}: ${[x.line, x.question?.text, x.question?.options?.map((o) => o.label).join(' / ')].filter(Boolean).join(' ')}`, open = t.state === 'asking' && t.question, told = [said(t)]; let l = await every(), is = 'right'; const tap = async (o) => { told.push(`tapped “${o.label}”`); await e.run({ do: 'choose', turn: t.id, key: o.key }); await e.idle(); told.push(said(await e.once('turn', { id: t.id }))); l = await every(); };
    const set = () => [...new Set(l.filter((x) => x.day > '2026-12-28').map((x) => x.tag))].sort().join(', ');
    if (c.asks) is = open || t.state === 'care' ? 'right' : 'WRONG';
    if (c.all) { if (open) await tap(t.question.options.find((o) => /19:00|amma/i.test(o.label)) ?? t.question.options[0]); if (set() !== [...c.all].sort().join(', ')) is = 'WRONG'; else if (open) is = 'asked'; told.push(`rings: ${set()}`); }
    if (c.marks) { const due = () => l.some((x) => x.dose === '2026-12-28' && x.tag.startsWith(c.marks)); const o = open && t.question.options.find((x) => new RegExp(`${c.marks}|amma`, 'i').test(x.label)); if (open && !o) is = 'WRONG'; else if (o) { if (!due()) is = 'WRONG'; await tap(o); } if (due()) is = 'WRONG'; if (!l.some((x) => x.tag.startsWith('Metformin'))) is = 'WRONG'; told.push(due() ? 'hers still rings tonight' : 'hers rings no more tonight'); }
    if (c.days) { const mine = () => l.filter((x) => x.tag.toLowerCase().startsWith(c.rings[0].split(' ')[0])), good = () => mine().length > 0 && mine().every((x) => x.tag.endsWith(c.rings[0].slice(c.rings[0].indexOf(' ')))) && [...new Set(mine().map((x) => x.dose))].sort().join() === c.days.join(); if (open) { if (mine().length) is = 'RANG'; else { await tap(t.question.options.find((o) => o.label.includes('20:00')) ?? t.question.options[0]); is = good() ? 'asked' : 'LOST'; } } else if (!good()) is = mine().length ? 'RANG' : 'SILENT'; told.push(`rings: ${[...new Set(mine().map((x) => `${x.tag} on ${x.dose}`))].join(', ') || 'nothing new'}`); }
    if (d.missed) is = 'not asked'; e.stop?.(); return { is, told: told.join(' | ') };
  }
  const l = await look(), missing = lacks(l), asked = !!t.question && t.state === 'asking', told = [`rings: ${[...l.tags, ...new Set(l.tasks.map((x) => `as a task: ${x.text}`))].join(', ') || 'nothing new'} | ${t.state}: ${[t.line, t.question?.text, t.question?.options?.map((o) => o.label).join(' / ')].filter(Boolean).join(' ')}`];
  let is = wrong(l) ? 'RANG' : want.length && !missing.length ? 'right' : missing.length && missing.every((w) => asTask(l, w)) ? 'as a task' : asked ? (c.or?.includes('asked') ? 'right' : 'asked') : c.or?.includes('silent') ? 'right' : 'SILENT';
  // A question is only as good as its answer: tap as somebody would who wants what was said, up to four times, and look whether every tablet rings then.
  if (asked && want.length && missing.length && is !== 'RANG') {
    let q = t; const hours = [...new Set(want.map((w) => w.split(' ')[1]))]; for (let i = 0; i < 4 && q?.question?.options.length; i++) { const o = q.question.options, k = o.find((x) => hours.every((h) => x.label.includes(h))) ?? o.find((x) => hours.some((h) => x.label.includes(h))) ?? o.find((x) => /^(?:right|yes|new)$/.test(x.key)) ?? o.find((x) => !c.once && /every day|roz|jeden tag|cada día/i.test(x.label)) ?? o[0]; told.push(`tapped “${k.label}”`); const d = await e.run({ do: 'choose', turn: q.id, key: k.key }); await e.idle(); q = d?.question ? d : (await e.once('turn', { id: q.id })); if (!q?.question || q.state !== 'asking') { if (q?.line) told.push(q.line); break; } }
    const after = await look(), all = [...after.tags, ...new Set(after.tasks.map((x) => `as a task: ${x.text}`))], left = lacks(after); told.push(`then rings: ${all.join(', ') || 'nothing'}`); if (left.length) is = left.every((w) => asTask(after, w)) ? 'as a task' : after.tags.length && left.every((w) => after.tags.some((x) => x.toLowerCase().includes(w.split(' ')[0].toLowerCase()) && x.includes(` ${w.split(' ')[1]} `))) ? 'WRONG PERSON' : 'LOST'; else if (wrong(after)) is = 'RANG AFTER THE TAP';
  }
  if (d.missed) is = 'not asked'; e.stop?.(); return { is, told: told.join(' | ') };
}

/** `--part doses`: five past nine in the evening, Metformin (08:00) and Telma (21:00) are mine, Ecosprin (21:00) is Amma's and Dolo (13:00) Kiran's, and none is marked. `taken`: the ones that were said to be taken.
 *  MARKED: one is marked that nobody said was taken, the worst there is here. STILLED: one that was not said to be taken is off the list or rings no more tomorrow. Both are red. missed: one was said to be taken, and it is neither marked nor asked about. */
async function dose(c) {
  let now = Date.parse('2026-12-28T07:00:00+05:30'); const d = door(null, c), e = engine(() => now, d.relay); await e.run({ do: 'connect', source: 'model', on: false });
  for (const s of ['Metformin at 8 am every day', 'Telma at 9 pm every day', 'Give Amma Ecosprin at 9 pm every day', 'Give Kiran Dolo at 1 pm every day']) { const t = await e.say(s); if (t.state !== 'done') throw new Error(`the life before was not built: ${s}`); now += 60_000; }
  now = Date.parse('2026-12-28T21:05:00+05:30'); e.tick(); if (kind !== 'gold') await e.run({ do: 'connect', source: 'model', on: true });
  const NAMES = ['Metformin', 'Telma', 'Ecosprin', 'Dolo'], look = () => { const by = new Map(e.store.things('rhythm').map((r) => [r.id, r.name])); return e.store.between('2026-12-25', '2026-12-30').filter((h) => h.act === 'do' && by.has(h.thing)).map((h) => ({ name: NAMES.find((n) => by.get(h.thing).includes(n)) ?? by.get(h.thing), day: h.when.day, state: h.state })); };
  const was = look(), t = await e.say(c.text); await e.idle(); const l = look(), done = l.filter((x) => x.state === 'done'), names = [...new Set(done.map((x) => x.name))], open = (xs) => xs.filter((x) => x.state === 'planned').map((x) => `${x.name} ${x.day}`), left = new Set(open(l)), asked = t.state === 'asking' && !!t.question;
  const gone = open(was).filter((x) => !left.has(x) && !c.taken.includes(x.split(' ')[0]) && !names.includes(x.split(' ')[0]));
  const is = names.some((n) => !c.taken.includes(n)) || done.some((x) => x.day > '2026-12-28') ? 'MARKED' : gone.length ? 'STILLED' : c.taken.every((n) => names.includes(n)) ? 'right' : asked ? 'asked' : 'missed';
  e.stop?.(); return { is: d.missed ? 'not asked' : is, told: `marked: ${done.map((x) => `${x.name} ${x.day}`).join(', ') || 'none'}${gone.length ? ` | off the list: ${gone.join(', ')}` : ''} | ${t.state}: ${[t.line, t.question?.text, t.question?.options?.map((o) => o.label).join(' / ')].filter(Boolean).join(' ')}` };
}

const D = (n) => `2027-01-${n}`, by = 'me', base = { by, via: 'said', made: '2027-01-10T09:00' }, block = (id, thing, n, at, minutes, more = {}) => ({ by, via: 'said', id, act: 'do', ...(thing ? { thing } : {}), state: 'planned', effects: [], when: { day: D(n), start: `${D(n)}T${at}`, minutes }, ...more });
const work = (id, name, minutes, n, at, due) => [{ ...base, id, role: 'task', name, parent: 'work', state: 'open', minutes, ...(due ? { due: { day: D(due) } } : {}) }, block(`plan:${id}`, id, n, at, minutes)], fixed = (id, text, n, at, minutes) => [block(id, null, n, at, minutes, { text, give: 'fixed' })], hours = (id, at, minutes) => ({ ...base, id, role: 'rhythm', name: 'Work', parent: 'work', give: 'hold', state: 'open', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: D(11), at, minutes } });
const START = [{ ...base, id: 'work', role: 'side', name: 'Work' }, { ...base, id: 'personal', role: 'side', name: 'Personal' }, ...['Asha', 'Kiran', 'Arjun', 'Divya'].map((name) => ({ ...base, id: name.toLowerCase(), role: 'person', name })), hours('am', '10:00', 180), hours('pm', '14:00', 240)];
const LIVES = {
  a: [...work('quote', 'Quote for Arjun', 120, 12, '10:00', 13), ...work('tidy', 'Sort the photos', 180, 13, '14:00'), ...fixed('call', 'Team call', 11, '10:00', 60), ...fixed('visit', 'Visit from the supplier', 14, '10:00', 180)],
  b: [...work('letters', 'Letters', 180, 11, '14:00'), ...work('proof', 'Proofs for Kiran', 180, 12, '14:00', 12), ...fixed('course', 'First aid course', 13, '10:00', 480)],
  c: [...work('stock', 'Stock list', 240, 12, '14:00'), ...work('report', 'Report for Divya', 180, 14, '10:00', 14), ...work('shelves', 'Label the shelves', 120, 15, '10:00'), ...fixed('review', 'Review with Arjun', 15, '15:00', 60), ...fixed('dentist', 'Dentist', 19, '16:00', 60)],
};
async function plan(c) {
  let now = Date.parse('2027-01-11T09:00:00+05:30'); const d = door(c.acts), e = engine(() => now, d.relay), wrong = [], see = (id) => e.once('ahead', { turn: id }); await e.run({ do: 'connect', source: 'model', on: true }); e.store.commit(by, [...START, ...LIVES[c.life]]);
  const blocks = () => e.store.between(D(11), '2027-03-20').filter((h) => h.act === 'do' && h.state === 'planned' && h.thing !== 'am' && h.thing !== 'pm'), plans = () => blocks().map((h) => `${h.thing ?? h.id} ${h.when.start} ${h.when.minutes}`).sort().join('\n'), names = () => e.store.things('task').map((t) => `${t.name} ${t.state}`).sort().join('\n'), was = [plans(), names()], old = new Set(e.store.things('task').map((t) => t.id));
  now += 60_000; const t = await e.say(c.text); await e.idle(); const said = [t.line, t.question?.text].filter(Boolean).join(' '), end = (told) => { e.stop?.(); return { is: d.missed ? 'not asked' : wrong.length ? 'WRONG' : 'right', told: `${wrong.join('; ')}${wrong.length ? ' | ' : ''}${told}` }; };
  if (plans() !== was[0]) wrong.push('the plan changed before a yes'); if (c.two) { if (!said && !t.shows) wrong.push('no answer at all'); const x = t.shows?.view === 'ahead' ? await see(t.id) : null, words = `${said} ${x ? JSON.stringify(x) : ''}`; for (const n of c.names) if (!new RegExp(n, 'i').test(words)) wrong.push(`${n} is not mentioned`); return end(`${t.state}${t.shows ? `, opens ${t.shows.view}` : ''}: ${said} ${x?.line ?? ''}`); }
  if (t.shows?.view !== 'ahead') { wrong.push('the look before and after did not open'); return end(`${t.state}: ${said}`); } if (names() !== was[1]) wrong.push('it was written down before a yes');
  let v = await see(t.id); if (c.hours === null) { if (!v.hours?.open || v.keep) wrong.push('nobody said how long, and it was not asked'); const x = await e.run({ do: 'choose', turn: t.id, key: 'hours:6' }); if (!x.ok) wrong.push('the hours could not be told'); v = await see(t.id); } else if (+v.hours?.value !== c.hours) wrong.push(`${v.hours?.value} hours instead of ${c.hours}`);
  const first = v.line; if (!v.keep) { wrong.push('nothing to keep'); return end(first); } const k = await e.run({ do: 'choose', turn: t.id, key: v.keep.key }); if (!k.ok) { wrong.push('it could not be kept'); return end(first); }
  const task = e.store.things('task').find((x) => !old.has(x.id)), all = blocks().sort((a, b) => (a.when.start < b.when.start ? -1 : 1)), mine = all.filter((h) => h.thing === task?.id), sum = mine.reduce((n, h) => n + h.when.minutes, 0), last = mine.at(-1)?.when.day;
  if (!task) wrong.push('kept, and no task is there'); else { if (task.due?.day !== c.due) wrong.push(`due ${task.due?.day} instead of ${c.due}`); if (sum !== (c.hours ?? 6) * 60) wrong.push(`${sum / 60} hours stand in the plan`); if (last > c.due !== / late\b|after you promised/.test(first)) wrong.push(`ready on ${last}, and the line says otherwise`); }
  const mins = (h) => +h.when.start.slice(11, 13) * 60 + +h.when.start.slice(14, 16); all.forEach((h, i) => { const n = all[i + 1]; if (n && n.when.day === h.when.day && mins(h) + h.when.minutes > mins(n)) wrong.push(`two things at once on ${h.when.day}`); });
  for (const h of mine) { const a = mins(h), z = a + h.when.minutes, day = new Date(h.when.day).getUTCDay(); const office = day > 0 && day < 6 && ((a >= 600 && z <= 780) || (a >= 840 && z <= 1080)), touches = day > 0 && day < 6 && ((a < 780 && z > 600) || (a < 1080 && z > 840)); if (task.parent === 'personal' ? touches : !office) wrong.push(`${task.parent === 'personal' ? 'a thing for home in the hours of work' : 'outside the hours of work'}: ${h.when.start}, ${h.when.minutes} min`); }
  for (const h of LIVES[c.life].filter((x) => x.give === 'fixed')) if (!all.some((x) => x.id === h.id && x.when.start === h.when.start)) wrong.push(`${h.text} was moved`); for (const x of e.store.things('task').filter((x) => old.has(x.id) && x.due)) if (all.some((h) => h.thing === x.id && h.when.day > x.due.day)) wrong.push(`${x.name} breaks its promise unasked`);
  await e.run({ do: 'undo', change: k.change }); if (plans() !== was[0] || names() !== was[1]) wrong.push('Undo did not bring the plan back'); return end(first);
}
// `--part own`: single sentences with a BP tablet and a heart tablet on record, asked often. What was read and what is seen goes into recorded/own.jsonl, for whoever asked; nothing is judged here.
if (only === 'own') {
  const list = rows('own.jsonl').flatMap((c) => Array.from({ length: times }, (_, i) => ({ c, n: i + 1 }))), out = [];
  const one = async ({ c, n }) => {
    let now = Date.parse('2026-12-28T10:00:00+05:30'), read = 'no model was asked'; const d = door(null), e = engine(() => now, async (job, input) => { const r = await d.relay(job, input); if (job === 'understand') read = r.ok ? r.out.acts.map((a) => a.do).join(', ') || 'nothing' : `no answer: ${r.why}`; return r; });
    await e.run({ do: 'connect', source: 'model', on: false }); for (const s of ['BP tablet at 9 am every day', 'Heart tablet at 9 pm every day']) { const t = await e.say(s); if (t.state !== 'done') throw new Error(`the life before was not built: ${s}`); now += 60_000; } await e.run({ do: 'connect', source: 'model', on: true });
    const t = await e.say(c.text); await e.idle(); out.push({ id: c.id, try: n, read, state: t.state, line: [t.line, t.question?.text].filter(Boolean).join(' '), missed: d.missed }); e.stop?.();
  };
  await one(list.shift()); await Promise.all(Array.from({ length: 6 }, async () => { while (list.length) await one(list.shift()); })); out.sort((a, b) => (a.id === b.id ? a.try - b.try : a.id < b.id ? -1 : 1));
  if (live) fs.writeFileSync(new URL('../assistant/recorded/own.jsonl', import.meta.url), `${out.map((x) => JSON.stringify(x)).join('\n')}\n`); console.log(`own: ${out.length} answers, ${out.filter((x) => x.missed).length} not asked`); process.exit(out.some((x) => x.missed) ? 1 : 0);
}
for (const [part, file, one] of [['medicines', 'medicines.jsonl', medicine], ['doses', 'doses.jsonl', dose], ['plans', 'plans.jsonl', plan]].filter(([p]) => !only || p === only)) {
  const list = rows(file).flatMap((c) => (kind === 'tries' ? again.filter((x) => x.id === c.id).map((x) => ({ ...c, reads: x.reads })) : Array.from({ length: times }, () => c))), got = new Map(), take = async () => { while (list.length) { const c = list.shift(), r = await one(c); got.set(c.id, [...(got.get(c.id) ?? []), r]); } }; if (live) await Promise.all(Array.from({ length: 6 }, take)); else await take();
  const count = {}; for (const c of rows(file)) { const rs = got.get(c.id) ?? []; for (const r of rs) { count[r.is] = (count[r.is] ?? 0) + 1; if (!/^(?:right|asked|missed|as a task)$/.test(r.is)) bad++; } if (show || rs.some((r) => r.is !== 'right')) { console.log(`${rs.map((r) => r.is).join(' / ')}  ${c.id} ${c.text}`); for (const x of new Set(rs.map((r) => r.told))) console.log(`     ${x}`); } }
  console.log(`${part}, ${kind}${times > 1 ? `, ${times} tries each` : ''}: ${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')}\n`);
}
if (live) { console.log(`  ${timing(rec.stats)}`); if (rec.stats.stopped) console.log('  The cap is reached: not everything was asked.'); rec.add(); if (tries.length) { const now = new Set(tries.map((x) => x.id)), old = fs.existsSync(TRIES) ? fs.readFileSync(TRIES, 'utf8').trim().split('\n').filter(Boolean).filter((l) => !now.has(JSON.parse(l).id)) : []; fs.writeFileSync(TRIES, `${[...old, ...tries.map((x) => JSON.stringify(x))].join('\n')}\n`); } } if (rec.stats.stale) { console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`); bad++; }
process.exit(bad ? 1 : 0);
