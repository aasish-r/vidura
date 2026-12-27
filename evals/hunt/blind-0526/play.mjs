// node play.mjs <folder> <alone|model> <out.json> <plays.mjs> [part of]
import fs from 'node:fs';
const [folder, mode, out, playsAt, part = '0', of = '1', only] = process.argv.slice(2);
const { createEngine } = await import(`${folder}/packages/engine/src/host.ts`), { nodeSql } = await import(`${folder}/packages/engine/test/node-sql.ts`);
const { P } = await import(playsAt), { R: READS, hidden } = await import('./reads.mjs');
const IST = 19_800_000, at = (d, t) => Date.parse(`2026-12-${27 + d}T${t}:00+05:30`), clock = (ms) => new Date(ms + IST).toISOString().slice(0, 16);
const BASE = { A: ['Take Thyronorm every day at 7 am', 'Take Telma every day at 9 am', 'Take Metformin every day at 2 pm and 8 pm'], B: ['Give Amma Telma every day at 9 am', 'Give Amma Metformin every day at 8 pm', 'Take Thyronorm every day at 7 am', 'Take Metformin every day at 9 pm'] };
const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, results = [], missing = new Set();
for (const [i, p] of P.entries()) {
  if (i % +of !== +part || (only && !only.split(',').includes(String(p.n)))) continue;
  let now = at(0, '12:00'), acts, said = ''; const log = [], sent = [], inputs = [];
  const relay = mode === 'model' ? async (job, input) => { sent.push(job); if (job === 'understand') inputs.push(JSON.stringify(input).slice(0, 900)); return job === 'understand' && acts ? { ok: true, out: { acts: hidden(acts, said, input).map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' }; } : undefined;
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'phone' }), ...(relay ? { relay } : {}) });
  const nameOf = (about) => { for (const id of String(about ?? '').split(/[\s,+/]+/)) { const r = e.store.recs.get(id) ?? e.store.recs.get(id.split('@')[0]); if (r?.name) { const w = r.who && e.store.recs.get(r.who); return (w ? w.name + ': ' : '') + r.name; } } return ''; };
  const rings = async () => { const a = await new Promise((y) => { const stop = e.agenda((x) => queueMicrotask(() => { stop(); y(x); })); }); return a.entries.filter((x) => x.at >= now && x.at < now + 9 * 864e5).map((x) => ({ at: clock(x.at), title: x.title, body: x.body ?? '', after: x.after ? 1 : 0, id: x.id, about: x.about, name: nameOf(x.about), buttons: (x.buttons ?? []).map((b) => [b.key, b.label]) })); };
  const haps = () => [...e.store.haps()].filter((h) => h.act !== 'said').map((h) => ({ id: h.id, s: JSON.stringify(h) }));
  const show = (t) => ({ state: t.state, line: t.line ?? '', care: !!t.care, q: t.question ? { text: t.question.text, options: t.question.options.map((o) => [o.key, o.label]) } : null, rows: (t.became ?? []).map((r) => [r.name, r.time, r.note, r.value].map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : x)).filter(Boolean).join(' · ')), lists: (t.lists ?? []).map((l) => `${l.title}: ${l.rows.map((r) => [r.name, r.time, r.note, r.value].map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : x)).filter(Boolean).join(' · ')).join('; ')}`), foot: t.foot ?? '', first: t.first ? t.first.foot ?? '' : '', shows: t.shows ? JSON.stringify(t.shows) : '' });
  const drop = (h) => h.id;
  try {
    if (relay) await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' });
    for (const s of BASE[p.base]) { now += 60_000; const t = await e.say(s); await e.idle(); if (t.question) { const o = t.question.options.find((o) => /new one/i.test(o.label)); if (o) await e.run({ do: 'choose', turn: t.id, key: o.key }); else log.push({ base: s, ...show(t) }); await e.idle(); } }
    let day = 1; now = at(1, p.t); e.tick(); await e.idle(); const before = await rings(), was = new Map(haps().map((h) => [drop(h), h.s])); let last;
    for (const st of p.steps) {
      if (typeof st === 'string') { now += 60_000; acts = READS[st]; said = st; if (relay && !acts) missing.add(st); const n = sent.length, t = await e.say(st); await e.idle(); acts = undefined; let u = t; try { u = (await e.once('turn', { id: t.id })) ?? t; } catch { /* the first answer stands */ } last = u?.id ? u : t; log.push({ say: st, asked: sent.length > n, ...show(last) }); }
      else if (st.t) { day += st.d ?? 0; now = at(day, st.t); e.tick(); await e.idle(); log.push({ clock: clock(now) }); }
      else if (st.ring) { day += st.d ?? 0; const when = at(day, st.ring); now = when - 60_000; e.tick(); await e.idle(); const all = await new Promise((y) => { const stop = e.agenda((x) => queueMicrotask(() => { stop(); y(x); })); }), r = all.entries.find((x) => x.at === when && !x.after && x.title.endsWith(st.of ?? st.ring)), b = r?.buttons.find((b) => new RegExp(st.b, 'i').test(b.label)); now = when + 60_000; if (!b) { log.push({ press: `ring ${st.ring} ${st.b}`, none: all.entries.slice(0, 4).map((x) => `${clock(x.at)} ${x.title}`) }); continue; } await e.take([{ id: crypto.randomUUID(), at: now, source: 'reminder', kind: 'answered', body: { entry: r.id, about: r.about, button: b.key } }], async () => null); await e.idle(); e.tick(); log.push({ press: `on the ring "${r.title}": ${b.label}`, done: {} }); }
      else { const o = last?.question?.options.find((o) => new RegExp(st.b, 'i').test(o.label)); if (!o) { log.push({ press: st.b, none: last?.question?.options.map((o) => o.label) ?? [] }); continue; } const d = await e.run({ do: 'choose', turn: last.id, key: o.key, ...(st.when ? { when: st.when } : {}) }); await e.idle(); let u; try { const v = await e.once('turn', { id: last.id }); u = v?.id ? v : v?.turn; } catch (x) { u = undefined; if (!globalThis.told) { globalThis.told = 1; console.log('view turn:', String(x).slice(0, 200)); } } if (process.env.PEEK) console.log(JSON.stringify(u).slice(0, 700)); log.push({ press: o.label, done: { ok: d.ok, line: d.line }, ...(u?.id ? show(u) : {}) }); if (u?.id) last = u; }
    }
    const after = await rings(), changed = haps().filter((h) => was.get(h.id) !== h.s).map((h) => JSON.parse(h.s));
    let dayRows = []; try { const x = await e.once('day', { day: '2026-12-28' }); dayRows = [...x.below ?? [], ...x.today ?? [], ...x.above ?? []].map((r) => [typeof r.time === 'object' ? JSON.stringify(r.time) : r.time, r.name, r.note, r.tick, r.state].filter(Boolean).join(' ')); } catch { /* drawn otherwise */ }
    results.push({ ...p, now: clock(now), log, before, after, haps: changed, day: dayRows, sent, inputs });
  } catch (x) { results.push({ ...p, fails: String(x.stack ?? x).slice(0, 600), log }); }
  e.stop();
}
if (missing.size) console.log('no reading:', [...missing].join(' / ')); fs.writeFileSync(`${out}.${part}`, JSON.stringify(results)); process.exit(0);
