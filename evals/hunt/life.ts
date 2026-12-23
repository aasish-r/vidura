import { createEngine, type Host } from '../../packages/engine/src/host.ts';
import { nodeSql } from '../../packages/engine/test/node-sql.ts';
/** One invented life with a clock that is set by hand. `reads`: sentence -> acts, as a model would give them. Without it the device reads alone and the person has said no. */
export function life(o: { at: string; zone?: string; locale?: string; reads?: Record<string, object[]>; no?: boolean }) {
  const zone = o.zone ?? 'Asia/Kolkata', off = (s: string) => { const g = Date.parse(`${s}:00Z`), p = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' }).format(g); return g - (Date.parse(`${p.replace(' ', 'T')}:00Z`) - g); };
  let now = off(o.at); const sql = nodeSql(), blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  let next: object[] | undefined; const relay = o.reads && (async (job: string, input: { text?: string }) => { if (job !== 'understand') return { ok: false, why: 'late' }; const a = next ? ['', next] as [string, object[]] : Object.entries(o.reads!).find(([k]) => JSON.stringify(input).includes(k) || now === -1); return a ? { ok: true, out: { acts: a[1].map((x) => ({ ...blank, ...x })), unsure: 'none' } } : { ok: false, why: 'late' }; });
  const make = () => createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: o.locale ?? 'en-IN', sql, ...(relay || o.no ? { relay: relay ?? (async () => ({ ok: false, why: 'late' })) } : {}) } as never) as Host;
  let e = make(); const local = (ms: number) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' }).format(ms);
  const show = (t: any) => [t.state, t.line, t.question && `? ${t.question.text} [${t.question.options.map((x: any) => `${x.key}=${x.label}`).join(' | ')}]`, ...(t.became ?? []).map((r: any) => `  row: ${[r.name, r.time, r.note, r.value, r.amount].filter(Boolean).join(' · ')}`), ...(t.lists ?? []).flatMap((l: any) => [`  list ${l.title}`, ...l.rows.map((r: any) => `    ${[r.name, r.time, r.note, r.value].filter(Boolean).join(' · ')}`)])].filter(Boolean).join('\n     ');
  const l = {
    get e() { return e; }, start: async () => { if (relay || o.no) await e.run({ do: 'connect', source: 'model', on: !o.no }); return l; },
    at: (s: string) => { now = off(s); e.tick(); }, restart: async () => { await e.idle(); e.stop(); e = make(); await e.idle(); },
    say: async (s: string, here?: any) => { const t: any = await e.say(s, here); await e.idle(); console.log(`${local(now)} > ${s}\n     ${show(t)}`); return t; },
    as: async (s: string, ...acts: any[]) => { next = acts; try { return await l.say(s); } finally { next = undefined; } },
    run: async (c: any) => { const d = await e.run(c); console.log(`${local(now)} # ${JSON.stringify(c)} -> ${JSON.stringify(d)}`); return d; },
    rings: async (n = 8) => { const a: any = await new Promise((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => stop()); }); }); console.log(`  rings: ${a.entries.slice(0, n).map((x: any) => `${local(x.at)} ${x.body ?? x.title}`).join(' | ') || 'none'}`); return a.entries; },
    view: async (v: any, i: any = {}, pick = (x: any) => x) => { const x = pick(await e.once(v, i as never)); console.log(`  ${v}: ${JSON.stringify(x).slice(0, 1800)}`); return x; },
    day: async (d: string) => { const x: any = await e.once('day', { day: d } as never); console.log(`  day ${d}: ${[...x.below, ...x.today, ...x.above].map((r: any) => [typeof r.time === "object" ? Object.values(r.time).join("-") : r.time, r.name, r.note, r.tick].filter(Boolean).join(' ')).join(' | ')}`); return x; },
    things: () => { for (const r of e.store.recs.values()) if (!(r as any).gone && !/^(reads|offer)/.test(r.id)) console.log('   ', JSON.stringify(r).slice(0, 400)); },
  }; return l;
}
